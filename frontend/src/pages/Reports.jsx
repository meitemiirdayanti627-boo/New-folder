import { useState } from "react";
import { motion } from "framer-motion";
import { FileBarChart2, CheckCircle2, Star, Download, Loader2, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "../components/Shared";
import { download, errMsg } from "../lib/api";

const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString("en-CA"); };
const today = () => new Date().toLocaleDateString("en-CA");

const REPORTS = [
  { key: "rekap", title: "Laporan Rekap", sub: "Data Perusahaan & Kendaraan", icon: FileBarChart2, color: "text-[#2F7BF5]", path: "/reports/rekap.pdf", file: "laporan-rekap.pdf", btn: "Download PDF", btnCls: "bg-red-50 text-red-700 hover:bg-red-100" },
  { key: "kelengkapan", title: "Laporan Kelengkapan", sub: "Dokumen Kendaraan", icon: CheckCircle2, color: "text-emerald-600", path: "/reports/kelengkapan.xlsx", file: "laporan-kelengkapan.xlsx", btn: "Download Excel", btnCls: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" },
  { key: "rekomendasi", title: "Laporan Rekomendasi", sub: "Toleransi Dishub", icon: Star, color: "text-amber-500", path: "/reports/rekomendasi.pdf", file: "laporan-rekomendasi.pdf", btn: "Download PDF", btnCls: "bg-red-50 text-red-700 hover:bg-red-100" },
];

export default function Reports() {
  const [start, setStart] = useState(monthStart());
  const [end, setEnd] = useState(today());
  const [busy, setBusy] = useState("");

  const get = async (r) => {
    setBusy(r.key);
    try { await download(r.path, { start, end }, r.file); toast.success(`${r.title} berhasil diunduh`); }
    catch (e) { toast.error(errMsg(e)); }
    setBusy("");
  };
  const all = async () => { for (const r of REPORTS) await get(r); };

  return (
    <div className="relative min-h-[70vh]">
      <PageHeader title="Laporan" sub="Unduh laporan sesuai kebutuhan">
        <div className="flex items-center gap-2 bg-white border rounded-lg px-3 h-10 text-sm" data-testid="date-range">
          <CalendarDays className="w-4 h-4 text-slate-500" />
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="outline-none bg-transparent" data-testid="report-start-date" />
          <span>–</span>
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="outline-none bg-transparent" data-testid="report-end-date" />
        </div>
        <button data-testid="generate-all-button" onClick={all} className="h-10 px-4 rounded-lg bg-[#1E3A8A] hover:bg-[#2F5BD3] text-white text-sm font-medium transition-colors">Generate Laporan</button>
      </PageHeader>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 relative z-10">
        {REPORTS.map((r, i) => (
          <motion.div key={r.key} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -6, rotateX: 3 }} style={{ transformPerspective: 800 }}
            className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-8 text-center shadow-[0_16px_40px_-24px_rgba(30,58,138,0.45)]" data-testid={`report-card-${r.key}`}>
            <r.icon className={`w-11 h-11 mx-auto ${r.color}`} />
            <h3 className="font-display font-semibold text-[#0F1E4A] mt-4">{r.title}</h3>
            <p className="text-sm text-slate-600">{r.sub}</p>
            <button onClick={() => get(r)} disabled={!!busy} data-testid={`download-${r.key}`} className={`mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${r.btnCls}`}>
              {busy === r.key ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}{r.btn}
            </button>
          </motion.div>
        ))}
      </div>
      <img src="/skyline.jpg" alt="" className="pointer-events-none select-none w-full h-40 sm:h-56 object-cover object-[center_55%] mt-10 opacity-60 mix-blend-multiply" />
    </div>
  );
}
