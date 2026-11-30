import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Building2, Car, CheckCircle2, AlertTriangle, ArrowRight, ArrowUp } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { api, fmtDate } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Panel, StatusBadge } from "../components/Shared";

const Card = ({ i, icon: Icon, label, value, note, tone, testid }) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    whileHover={{ y: -4 }} className={`rounded-2xl border-2 p-5 bg-white/90 backdrop-blur ${tone.border}`} data-testid={testid}>
    <div className="flex items-center gap-3">
      <span className={`w-9 h-9 rounded-xl grid place-items-center ${tone.icon}`}><Icon className="w-5 h-5" /></span>
      <span className={`text-sm font-medium ${tone.text}`}>{label}</span>
    </div>
    <div className="font-display text-4xl font-bold text-[#0F1E4A] mt-4">{value}</div>
    <div className="text-xs text-slate-600 mt-2 flex items-center gap-1">{note}</div>
  </motion.div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/stats").then((r) => setS(r.data)).catch(() => setS({})); }, []);
  const tk = s?.total_kendaraan ?? 0, l = s?.lengkap ?? 0, b = s?.belum_lengkap ?? 0;
  const pct = (n) => (tk ? Math.round((n / tk) * 100) : 0);
  const recent = Array.isArray(s?.terbaru) ? s.terbaru : [];

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0F1E4A] tracking-tight">Dashboard</h1>
        <p className="text-slate-700 mt-1" data-testid="welcome-text">Selamat datang, {user?.name?.split(" ")[0]}!</p>
      </motion.div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card i={0} testid="stat-perusahaan" icon={Building2} label="Total Perusahaan" value={s?.total_perusahaan ?? 0} note={<><ArrowUp className="w-3 h-3" />+{s?.perusahaan_bulan_ini ?? 0} bulan ini</>} tone={{ border: "border-blue-200", icon: "bg-blue-100 text-blue-700", text: "text-blue-800" }} />
        <Card i={1} testid="stat-kendaraan" icon={Car} label="Total Kendaraan" value={tk} note={<><ArrowUp className="w-3 h-3" />+{s?.kendaraan_bulan_ini ?? 0} bulan ini</>} tone={{ border: "border-violet-200", icon: "bg-violet-100 text-violet-700", text: "text-violet-800" }} />
        <Card i={2} testid="stat-lengkap" icon={CheckCircle2} label="Dokumen Lengkap" value={l} note={`${pct(l)}% dari total`} tone={{ border: "border-emerald-200", icon: "bg-emerald-100 text-emerald-700", text: "text-emerald-800" }} />
        <Card i={3} testid="stat-belum" icon={AlertTriangle} label="Dokumen Belum Lengkap" value={b} note={`${pct(b)}% dari total`} tone={{ border: "border-orange-200", icon: "bg-orange-100 text-orange-600", text: "text-orange-700" }} />
      </div>

      <div className="grid lg:grid-cols-[1fr_1.6fr] gap-4 mt-4">
        <Panel className="p-5" delay={0.4}>
          <h3 className="font-display font-semibold text-[#0F1E4A]">Grafik Kelengkapan Dokumen</h3>
          <div className="flex flex-col sm:flex-row items-center gap-6 mt-4">
            <div className="relative w-44 h-44" data-testid="doc-chart">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={tk ? [{ v: l }, { v: b }] : [{ v: 1 }]} dataKey="v" innerRadius={56} outerRadius={80} startAngle={90} endAngle={-270} stroke="none" animationDuration={900}>
                    {tk ? [<Cell key="a" fill="#2F7BF5" />, <Cell key="b" fill="#F59E0B" />] : <Cell fill="#E2E8F0" />}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 grid place-items-center font-display text-3xl font-bold text-[#0F1E4A]">{pct(l)}%</div>
            </div>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#2F7BF5]" />Lengkap ({l})</div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />Belum Lengkap ({b})</div>
            </div>
          </div>
        </Panel>
        <Panel className="p-5" delay={0.5}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-[#0F1E4A]">Data Terbaru</h3>
            <Link to="/kendaraan" className="text-xs text-[#2F5BD3] flex items-center gap-1 hover:gap-2 transition-[gap]" data-testid="see-all-link">Lihat Semua <ArrowRight className="w-3 h-3" /></Link>
          </div>
          {recent.length === 0 ? <p className="text-sm text-slate-500 py-10 text-center" data-testid="recent-empty">Belum ada data kendaraan. Mulai dari menu Data Perusahaan.</p> :
            <div className="divide-y divide-slate-100">
              {recent.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm" data-testid={`recent-${v.id}`}>
                  <Car className="w-4 h-4 text-[#2F5BD3]" />
                  <span className="font-medium text-slate-800 w-24">{v.nomor_polisi}</span>
                  <span className="text-slate-600 flex-1 min-w-[120px]">{v.nama_perusahaan}</span>
                  <StatusBadge status={v.status} />
                  <span className="text-xs text-slate-500">{fmtDate(v.created_at)}</span>
                </div>
              ))}
            </div>}
        </Panel>
      </div>
    </div>
  );
}
