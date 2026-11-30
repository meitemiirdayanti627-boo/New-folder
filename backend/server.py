from dotenv import load_dotenv
from pathlib import Path
load_dotenv(Path(__file__).parent / ".env")

import io
import os
import uuid
import bcrypt
import jwt
import httpx
from datetime import datetime, timezone, timedelta
from typing import Optional, Literal
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer

client = AsyncIOMotorClient(os.environ["MONGO_URL"])
db = client[os.environ["DB_NAME"]]
app = FastAPI()
api = APIRouter(prefix="/api")
JWT_ALG = "HS256"
COOKIE = dict(httponly=True, secure=True, samesite="none", path="/")


def now():
    return datetime.now(timezone.utc)


def new_id():
    return uuid.uuid4().hex


def hash_pw(p):
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()


def check_pw(p, h):
    return bcrypt.checkpw(p.encode(), h.encode())


def make_token(uid, kind, delta):
    return jwt.encode({"sub": uid, "type": kind, "exp": now() + delta}, os.environ["JWT_SECRET"], algorithm=JWT_ALG)


def set_jwt_cookies(resp, uid):
    resp.set_cookie("access_token", make_token(uid, "access", timedelta(minutes=15)), max_age=900, **COOKIE)
    resp.set_cookie("refresh_token", make_token(uid, "refresh", timedelta(days=7)), max_age=604800, **COOKIE)


def public_user(u):
    return {k: u.get(k) for k in ("user_id", "username", "name", "email", "role", "picture")}


async def user_from_session(token):
    s = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not s:
        return None
    exp = s["expires_at"]
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < now():
        return None
    return await db.users.find_one({"user_id": s["user_id"]}, {"_id": 0})


async def user_from_jwt(token):
    try:
        p = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALG])
    except jwt.InvalidTokenError:
        return None
    if p.get("type") != "access":
        return None
    return await db.users.find_one({"user_id": p["sub"]}, {"_id": 0})


async def current_user(request: Request):
    user = None
    if request.cookies.get("access_token"):
        user = await user_from_jwt(request.cookies["access_token"])
    if not user and request.cookies.get("session_token"):
        user = await user_from_session(request.cookies["session_token"])
    auth = request.headers.get("Authorization", "")
    if not user and auth.startswith("Bearer "):
        user = await user_from_jwt(auth[7:]) or await user_from_session(auth[7:])
    if not user:
        raise HTTPException(401, "Sesi berakhir, silakan login kembali")
    return user


async def admin_user(user=Depends(current_user)):
    if user.get("role") != "admin":
        raise HTTPException(403, "Hanya admin")
    return user


# ---------- Auth ----------
class LoginIn(BaseModel):
    username: str
    password: str


class GoogleIn(BaseModel):
    session_id: str


@api.post("/auth/login")
async def login(body: LoginIn, request: Request, response: Response):
    uname = body.username.strip().lower()
    ident = f"{request.client.host}:{uname}"
    att = await db.login_attempts.find_one({"identifier": ident})
    if att and att.get("count", 0) >= 5 and att["last"].replace(tzinfo=timezone.utc) > now() - timedelta(minutes=15):
        raise HTTPException(429, "Terlalu banyak percobaan. Coba lagi 15 menit lagi.")
    u = await db.users.find_one({"username": uname}, {"_id": 0})
    if not u or not u.get("password_hash") or not check_pw(body.password, u["password_hash"]):
        await db.login_attempts.update_one({"identifier": ident}, {"$inc": {"count": 1}, "$set": {"last": now()}}, upsert=True)
        raise HTTPException(401, "Username atau password salah")
    await db.login_attempts.delete_one({"identifier": ident})
    set_jwt_cookies(response, u["user_id"])
    return public_user(u)


@api.post("/auth/refresh")
async def refresh(request: Request, response: Response):
    try:
        p = jwt.decode(request.cookies.get("refresh_token", ""), os.environ["JWT_SECRET"], algorithms=[JWT_ALG])
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Refresh token tidak valid")
    if p.get("type") != "refresh":
        raise HTTPException(401, "Refresh token tidak valid")
    response.set_cookie("access_token", make_token(p["sub"], "access", timedelta(minutes=15)), max_age=900, **COOKIE)
    return {"ok": True}


@api.post("/auth/google/session")
async def google_session(body: GoogleIn, response: Response):
    async with httpx.AsyncClient(timeout=15) as c:
        r = await c.get("https://api.emergent.sh/auth/v1/env/oauth/session-data", headers={"X-Session-ID": body.session_id})
    if r.status_code != 200:
        raise HTTPException(401, "Login Google gagal")
    d = r.json()
    u = await db.users.find_one({"email": d["email"].lower()}, {"_id": 0})
    if not u:
        raise HTTPException(403, "Email Google ini belum terdaftar. Minta admin menambahkannya di Pengaturan.")
    await db.users.update_one({"user_id": u["user_id"]}, {"$set": {"picture": d.get("picture")}})
    await db.user_sessions.insert_one({"user_id": u["user_id"], "session_token": d["session_token"], "expires_at": now() + timedelta(days=7), "created_at": now()})
    response.set_cookie("session_token", d["session_token"], max_age=604800, **COOKIE)
    u["picture"] = d.get("picture")
    return public_user(u)


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return public_user(user)


@api.post("/auth/logout")
async def logout(request: Request, response: Response):
    if request.cookies.get("session_token"):
        await db.user_sessions.delete_one({"session_token": request.cookies["session_token"]})
    for k in ("access_token", "refresh_token", "session_token"):
        response.delete_cookie(k, path="/", secure=True, samesite="none")
    return {"ok": True}


# ---------- Users (Pengaturan) ----------

class UserIn(BaseModel):
    username: str
    name: str
    email: Optional[str] = None
    password: str = Field(min_length=8)
    role: Literal["admin", "petugas"] = "petugas"



@api.get("/users")
async def list_users(_=Depends(admin_user)):
    return [public_user(u) async for u in db.users.find({}, {"_id": 0}).sort("created_at", 1)]


@api.post("/users")
async def create_user(body: UserIn, _=Depends(admin_user)):
    uname = body.username.strip().lower()
    if await db.users.find_one({"username": uname}):
        raise HTTPException(400, "Username sudah dipakai")
    doc = {"user_id": new_id(), "username": uname, "name": body.name, "email": (body.email or "").lower() or None,
           "role": body.role, "password_hash": hash_pw(body.password) if body.password else None, "created_at": now()}
    await db.users.insert_one(doc)
    return public_user(doc)


@api.delete("/users/{uid}")
async def delete_user(uid: str, me_=Depends(admin_user)):
    if uid == me_["user_id"]:
        raise HTTPException(400, "Tidak bisa menghapus akun sendiri")
    await db.users.delete_one({"user_id": uid})
    return {"ok": True}


# ---------- Domain ----------
class CompanyIn(BaseModel):
    nama: str
    alamat: str = ""
    penanggung_jawab: str = ""
    jenis_layanan: str = "Angkutan Umum"


class VehicleIn(BaseModel):
    nomor_polisi: str
    jenis: str = "Truk"
    company_id: str
    stnk: bool = False
    sim: bool = False
    kir: bool = False


class RecIn(BaseModel):
    vehicle_id: str
    nomor_surat: str
    tanggal: str
    jenis: str = "Toleransi Muatan"
    status: Literal["Proses", "Disetujui", "Ditolak"] = "Proses"
    keterangan: str = ""


def vstatus(v):
    return "Lengkap" if v.get("stnk") and v.get("sim") and v.get("kir") else "Belum Lengkap"


async def company_map():
    return {c["id"]: c["nama"] async for c in db.companies.find({}, {"_id": 0, "id": 1, "nama": 1})}


async def vehicles_full():
    cm = await company_map()
    out = []
    async for v in db.vehicles.find({}, {"_id": 0}).sort("created_at", -1):
        v["nama_perusahaan"] = cm.get(v["company_id"], "-")
        v["status"] = vstatus(v)
        out.append(v)
    return out


def crud(path, coll, model, before=None):
    @api.get(f"/{path}", name=f"list_{path}")
    async def _list(_=Depends(current_user)):
        return await db[coll].find({}, {"_id": 0}).sort("created_at", -1).to_list(5000)

    @api.post(f"/{path}", name=f"create_{path}")
    async def _create(body: model, _=Depends(current_user)):
        data = body.model_dump()
        if before:
            await before(data)
        doc = {"id": new_id(), **data, "created_at": now().isoformat()}
        await db[coll].insert_one(doc)
        doc.pop("_id", None)
        return doc

    @api.put(f"/{path}/{{item_id}}", name=f"update_{path}")
    async def _update(item_id: str, body: model, _=Depends(current_user)):
        data = body.model_dump()
        if before:
            await before(data)
        r = await db[coll].update_one({"id": item_id}, {"$set": data})
        if not r.matched_count:
            raise HTTPException(404, "Data tidak ditemukan")
        return await db[coll].find_one({"id": item_id}, {"_id": 0})

    @api.delete(f"/{path}/{{item_id}}", name=f"delete_{path}")
    async def _delete(item_id: str, _=Depends(current_user)):
        if coll == "companies" and await db.vehicles.find_one({"company_id": item_id}):
            raise HTTPException(400, "Perusahaan masih memiliki kendaraan")
        await db[coll].delete_one({"id": item_id})
        return {"ok": True}


async def norm_vehicle(d):
    d["nomor_polisi"] = d["nomor_polisi"].strip().upper()
    if not await db.companies.find_one({"id": d["company_id"]}):
        raise HTTPException(400, "Perusahaan tidak valid")


async def check_rec(d):
    if not await db.vehicles.find_one({"id": d["vehicle_id"]}):
        raise HTTPException(400, "Kendaraan tidak valid")


crud("companies", "companies", CompanyIn)
crud("vehicles", "vehicles", VehicleIn, norm_vehicle)
crud("recommendations", "recommendations", RecIn, check_rec)


@api.get("/stats")
async def stats(_=Depends(current_user)):
    vs = await vehicles_full()
    month = now().strftime("%Y-%m")
    lengkap = sum(1 for v in vs if v["status"] == "Lengkap")
    return {
        "total_perusahaan": await db.companies.count_documents({}),
        "perusahaan_bulan_ini": await db.companies.count_documents({"created_at": {"$regex": f"^{month}"}}),
        "total_kendaraan": len(vs),
        "kendaraan_bulan_ini": sum(1 for v in vs if v["created_at"].startswith(month)),
        "lengkap": lengkap,
        "belum_lengkap": len(vs) - lengkap,
        "terbaru": vs[:5],
    }


# ---------- Reports ----------
def in_range(iso, start, end):
    d = iso[:10]
    return (not start or d >= start) and (not end or d <= end)


def pdf_response(title, period, sections, filename):
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    st = getSampleStyleSheet()
    story = [Paragraph("DINAS PERHUBUNGAN PROVINSI SUMATERA SELATAN", st["Title"]),
             Paragraph(title, st["Heading2"]), Paragraph(f"Periode: {period}", st["Normal"]), Spacer(1, 12)]
    for heading, header, rows in sections:
        story.append(Paragraph(heading, st["Heading3"]))
        t = Table([header] + (rows or [["Tidak ada data"] + [""] * (len(header) - 1)]), repeatRows=1)
        t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
                               ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("FONTSIZE", (0, 0), (-1, -1), 9),
                               ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                               ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F1F5F9")])]))
        story += [t, Spacer(1, 16)]
    doc.build(story)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{filename}"'})


def period_label(start, end):
    return f"{start or 'awal'} s/d {end or 'sekarang'}"


@api.get("/reports/rekap.pdf")
async def rekap_pdf(start: str = "", end: str = "", _=Depends(current_user)):
    cs = [c async for c in db.companies.find({}, {"_id": 0}).sort("nama", 1) if in_range(c["created_at"], start, end)]
    vs = [v for v in await vehicles_full() if in_range(v["created_at"], start, end)]
    return pdf_response("Laporan Rekap Data Perusahaan & Kendaraan", period_label(start, end), [
        (f"Data Perusahaan ({len(cs)})", ["No", "Nama Perusahaan", "Alamat", "Penanggung Jawab", "Jenis Layanan"],
         [[i + 1, c["nama"], c["alamat"], c["penanggung_jawab"], c["jenis_layanan"]] for i, c in enumerate(cs)]),
        (f"Data Kendaraan ({len(vs)})", ["No", "Nomor Polisi", "Jenis", "Perusahaan", "Status Dokumen"],
         [[i + 1, v["nomor_polisi"], v["jenis"], v["nama_perusahaan"], v["status"]] for i, v in enumerate(vs)]),
    ], "laporan-rekap.pdf")


@api.get("/reports/rekomendasi.pdf")
async def rekomendasi_pdf(start: str = "", end: str = "", _=Depends(current_user)):
    vm = {v["id"]: v for v in await vehicles_full()}
    rs = [r async for r in db.recommendations.find({}, {"_id": 0}).sort("tanggal", 1) if in_range(r["tanggal"], start, end)]
    rows = [[i + 1, r["nomor_surat"], r["tanggal"], vm.get(r["vehicle_id"], {}).get("nomor_polisi", "-"),
             vm.get(r["vehicle_id"], {}).get("nama_perusahaan", "-"), r["jenis"], r["status"]] for i, r in enumerate(rs)]
    return pdf_response("Laporan Rekomendasi Toleransi Dishub", period_label(start, end), [
        (f"Rekomendasi ({len(rs)})", ["No", "Nomor Surat", "Tanggal", "Nomor Polisi", "Perusahaan", "Jenis", "Status"], rows)
    ], "laporan-rekomendasi.pdf")


@api.get("/reports/kelengkapan.xlsx")
async def kelengkapan_xlsx(start: str = "", end: str = "", company_id: str = "", status: str = "", q: str = "", _=Depends(current_user)):
    vs = [v for v in await vehicles_full() if in_range(v["created_at"], start, end)
          and (not company_id or v["company_id"] == company_id) and (not status or v["status"] == status)
          and q.upper() in v["nomor_polisi"]]
    wb = Workbook()
    ws = wb.active
    ws.title = "Kelengkapan Dokumen"
    ws.append(["Laporan Kelengkapan Dokumen Kendaraan - Dishub Sumsel"])
    ws.append([f"Periode: {period_label(start, end)}"])
    ws.append([])
    ws.append(["No", "Nomor Polisi", "Jenis", "Perusahaan", "STNK", "SIM", "Buku Uji/KIR", "Status"])
    ws["A1"].font = Font(bold=True, size=13)
    for cell in ws[4]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="1E3A8A")
        cell.alignment = Alignment(horizontal="center")
    yn = lambda b: "Ada" if b else "Tidak Ada"
    for i, v in enumerate(vs):
        ws.append([i + 1, v["nomor_polisi"], v["jenis"], v["nama_perusahaan"], yn(v["stnk"]), yn(v["sim"]), yn(v["kir"]), v["status"]])
    for col, w in zip("ABCDEFGH", (5, 16, 12, 30, 11, 11, 14, 15)):
        ws.column_dimensions[col].width = w
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             headers={"Content-Disposition": 'attachment; filename="kelengkapan-dokumen.xlsx"'})


@app.on_event("startup")
async def startup():
    await db.users.create_index("username", unique=True)
    await db.login_attempts.create_index("identifier")
    if not await db.users.find_one({"username": os.environ["ADMIN_USERNAME"]}):
        await db.users.insert_one({"user_id": new_id(), "username": os.environ["ADMIN_USERNAME"], "name": "Administrator",
                                   "email": os.environ.get("ADMIN_EMAIL") or None, "role": "admin",
                                   "password_hash": hash_pw(os.environ["ADMIN_PASSWORD"]), "created_at": now()})


app.include_router(api)
app.add_middleware(CORSMiddleware, allow_origins=[os.environ["FRONTEND_URL"]], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


@app.on_event("shutdown")
async def shutdown():
    client.close()
