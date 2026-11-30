import { motion } from "framer-motion";
import { CheckCircle2, AlertCircle, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Input } from "./ui/input";

export const PageHeader = ({ title, sub, children }) => (
  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
    <div>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F1E4A] tracking-tight" data-testid="page-title">{title}</h1>
      <p className="text-slate-600 mt-1 text-sm sm:text-base">{sub}</p>
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </motion.div>
);

export const Panel = ({ children, className = "", delay = 0.1 }) => (
  <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    className={`bg-white rounded-2xl border border-slate-200/80 shadow-[0_10px_30px_-18px_rgba(30,58,138,0.35)] ${className}`}>
    {children}
  </motion.div>
);

export const StatusBadge = ({ status }) => {
  const ok = status === "Lengkap" || status === "Disetujui";
  const bad = status === "Ditolak";
  const cls = ok ? "bg-emerald-50 text-emerald-700" : bad ? "bg-red-50 text-red-700" : "bg-orange-50 text-orange-700";
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${cls}`}><Icon className="w-3.5 h-3.5" />{status}</span>;
};

export const SearchBox = ({ value, onChange, placeholder, testid }) => (
  <div className="relative flex-1 min-w-[200px]">
    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
    <Input data-testid={testid} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9 h-10 bg-white" />
  </div>
);

export const PER_PAGE = 10;

export function Pager({ page, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const from = total ? (page - 1) * PER_PAGE + 1 : 0;
  const to = Math.min(page * PER_PAGE, total);
  const btn = "w-7 h-7 grid place-items-center rounded-md text-xs transition-colors";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-slate-600">
      <span data-testid="pager-info">Menampilkan {from}–{to} dari {total} data</span>
      <div className="flex gap-1">
        <button data-testid="pager-prev" disabled={page <= 1} onClick={() => onPage(page - 1)} className={`${btn} hover:bg-slate-100 disabled:opacity-40`}><ChevronLeft className="w-4 h-4" /></button>
        {Array.from({ length: pages }, (_, i) => i + 1).slice(Math.max(0, page - 3), page + 2).map((p) => (
          <button key={p} data-testid={`pager-${p}`} onClick={() => onPage(p)} className={`${btn} ${p === page ? "bg-[#1E3A8A] text-white" : "hover:bg-slate-100"}`}>{p}</button>
        ))}
        <button data-testid="pager-next" disabled={page >= pages} onClick={() => onPage(page + 1)} className={`${btn} hover:bg-slate-100 disabled:opacity-40`}><ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

export const Th = ({ children, className = "" }) => <th className={`text-left font-semibold text-[#0F1E4A] px-4 py-3 whitespace-nowrap ${className}`}>{children}</th>;
export const Td = ({ children, className = "" }) => <td className={`px-4 py-3 text-slate-700 whitespace-nowrap ${className}`}>{children}</td>;

export const DataTable = ({ head, children, empty }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm">
      <thead className="bg-slate-50 border-y border-slate-200"><tr>{head}</tr></thead>
      <tbody className="divide-y divide-slate-100">{children}</tbody>
    </table>
    {empty && <div className="py-14 text-center text-slate-500 text-sm" data-testid="table-empty">{empty}</div>}
  </div>
);
