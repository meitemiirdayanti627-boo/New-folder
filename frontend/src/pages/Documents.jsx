import { useMemo, useState } from "react";
import { Download, Eye, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { PageHeader, Panel, SearchBox, Pager, PER_PAGE, DataTable, Th, Td, StatusBadge } from "../components/Shared";
import { useVehicles } from "./Vehicles";
import { download, errMsg } from "../lib/api";

const Doc = ({ ok }) => (ok ? <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" /> : <XCircle className="w-4 h-4 text-red-500 mx-auto" />);
const sel = "h-10 rounded-md border border-input bg-white px-3 text-sm w-full sm:w-48";

export default function Documents() {
  const { items, companies } = useVehicles();
  const [q, setQ] = useState("");
  const [cid, setCid] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => items.filter((v) => v.nomor_polisi.includes(q.toUpperCase()) && (!cid || v.company_id === cid) && (!status || v.status === status)), [items, q, cid, status]);
  const view = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const exportXlsx = async () => {
    setBusy(true);
    try { await download("/reports/kelengkapan.xlsx", { company_id: cid, status, q }, "kelengkapan-dokumen.xlsx"); toast.success("Excel berhasil diunduh"); }
    catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };

  return (
    <div>
      <PageHeader title="Kelengkapan Dokumen" sub="Pantau status kelengkapan dokumen kendaraan">
        <Button data-testid="export-excel-button" disabled={busy} onClick={exportXlsx} className="bg-[#1E3A8A] hover:bg-[#2F5BD3] gap-2"><Download className="w-4 h-4" />{busy ? "Mengunduh..." : "Export Excel"}</Button>
      </PageHeader>
      <Panel>
        <div className="flex flex-wrap gap-3 p-4">
          <select data-testid="doc-company-filter" value={cid} onChange={(e) => { setCid(e.target.value); setPage(1); }} className={sel}><option value="">Semua Perusahaan</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)}</select>
          <select data-testid="doc-status-filter" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={sel}><option value="">Semua Status</option><option>Lengkap</option><option>Belum Lengkap</option></select>
          <SearchBox testid="doc-search" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nomor polisi..." />
        </div>
        <DataTable empty={!rows.length && "Belum ada data kendaraan"} head={<><Th>No</Th><Th>Nomor Polisi</Th><Th>Nama Perusahaan</Th><Th className="text-center">STNK</Th><Th className="text-center">SIM</Th><Th className="text-center">Buku Uji/KIR</Th><Th>Status</Th><Th className="text-center">Aksi</Th></>}>
          {view.map((v, i) => (
            <tr key={v.id} className="hover:bg-blue-50/40 transition-colors" data-testid={`doc-row-${v.id}`}>
              <Td>{(page - 1) * PER_PAGE + i + 1}</Td><Td className="font-medium text-slate-800">{v.nomor_polisi}</Td><Td>{v.nama_perusahaan}</Td>
              <Td><Doc ok={v.stnk} /></Td><Td><Doc ok={v.sim} /></Td><Td><Doc ok={v.kir} /></Td><Td><StatusBadge status={v.status} /></Td>
              <Td className="text-center"><button data-testid={`view-doc-${v.id}`} onClick={() => setDetail(v)} className="p-1.5 text-[#2F5BD3] hover:scale-110 transition-transform"><Eye className="w-4 h-4" /></button></Td>
            </tr>
          ))}
        </DataTable>
        <Pager page={page} total={rows.length} onPage={setPage} />
      </Panel>
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent data-testid="doc-detail-dialog">
          <DialogHeader><DialogTitle className="font-display">{detail?.nomor_polisi}</DialogTitle></DialogHeader>
          <div className="space-y-3 text-sm">
            <p className="text-slate-600">{detail?.jenis} · {detail?.nama_perusahaan}</p>
            {[["STNK", detail?.stnk], ["SIM Pengemudi", detail?.sim], ["Buku Uji / KIR", detail?.kir]].map(([l, ok]) => (
              <div key={l} className="flex items-center justify-between border rounded-lg px-4 py-3"><span>{l}</span><StatusBadge status={ok ? "Lengkap" : "Belum Lengkap"} /></div>
            ))}
            <p className="text-xs text-slate-500">Ubah kelengkapan dokumen melalui menu Data Kendaraan → Edit.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
