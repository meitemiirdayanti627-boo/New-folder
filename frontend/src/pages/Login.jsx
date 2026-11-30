import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { User, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { api, errMsg } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const ease = [0.22, 1, 0.36, 1];
const Line = ({ children, d, className = "" }) => (
  <span className="block overflow-hidden pb-1">
    <motion.span className={`block ${className}`} initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: d, ease }}>{children}</motion.span>
  </span>
);
const MARQUEE = ["STNK", "SIM", "Buku Uji / KIR", "Rekomendasi", "Angkutan Umum", "Angkutan Barang", "Monitoring Armada"];

export default function Login() {
  const { user, setUser } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ username: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), { stiffness: 120, damping: 20 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-5, 5]), { stiffness: 120, damping: 20 });
  const px = useSpring(useTransform(mx, [-0.5, 0.5], [14, -14]), { stiffness: 80, damping: 20 });

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/auth/login", f);
      setUser(data);
      nav("/dashboard");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const google = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.15fr_1fr] bg-white">
      <div className="relative h-[46vh] lg:h-auto overflow-hidden bg-[#0F1E4A]" style={{ perspective: 1200 }}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width - 0.5); my.set((e.clientY - r.top) / r.height - 0.5); }}
        onMouseLeave={() => { mx.set(0); my.set(0); }} data-testid="login-hero">
        <motion.div className="absolute inset-[-4%]" style={{ rotateX: rx, rotateY: ry, x: px }}
          initial={{ scale: 1.18, clipPath: "inset(0 0 100% 0)" }} animate={{ scale: 1, clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 1.4, ease }}>
          <img src="/gedung-dishub.jpg" alt="Gedung Dinas Perhubungan Provinsi Sumatera Selatan" className="w-full h-full object-cover object-[center_45%]" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-white/90 via-white/40 to-[#0F1E4A]/60 lg:from-white/85 lg:via-white/20" />
        <div className="relative z-10 p-6 sm:p-10 lg:p-14 flex flex-col gap-4 items-start">
          <motion.img src="/logo-dishub.jpg" alt="Logo Dishub Sumatera Selatan" data-testid="login-logo" className="h-14 sm:h-20 w-auto bg-white rounded-xl px-3 py-2 shadow-lg"
            initial={{ opacity: 0, y: -16, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.9, ease }} />
          <div>
            <h2 className="font-display font-bold text-[#0F1E4A] text-xl sm:text-3xl leading-tight">
              <Line d={0.35}>Dinas Perhubungan</Line>
              <Line d={0.5}>Provinsi Sumatera Selatan</Line>
            </h2>
            <div className="text-slate-700 text-sm mt-2 max-w-sm">
              <Line d={0.7}>Sistem Informasi Pendataan dan Monitoring</Line>
              <Line d={0.8}>Kendaraan Angkutan Jalan</Line>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 inset-x-0 z-10 bg-[#16285C]/85 backdrop-blur-md py-3 overflow-hidden" data-testid="login-marquee">
          <div className="marquee flex w-max gap-10 text-blue-100 text-xs tracking-[0.25em] uppercase">
            {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((t, i) => <span key={i} className="flex items-center gap-10">{t}<span className="w-1.5 h-1.5 rounded-full bg-[#F5B301]" /></span>)}
          </div>
        </div>
      </div>

      <div className="relative flex items-center justify-center px-6 py-12 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#2F5BD3]/15 blur-2xl" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-[#1E3A8A]/10 blur-3xl" />
        <motion.form onSubmit={submit} className="relative w-full max-w-sm" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.5, ease }} data-testid="login-form">
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0F1E4A] tracking-tight">Selamat Datang</h1>
          <p className="text-slate-600 mt-2 mb-8">Silakan login untuk melanjutkan</p>
          <div className="space-y-4">
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <Input data-testid="login-username-input" required placeholder="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} className="pl-10 h-12" />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <Input data-testid="login-password-input" required type={show ? "text" : "password"} placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className="pl-10 pr-10 h-12" />
              <button type="button" data-testid="toggle-password" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800">{show ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
            </div>
            <Button data-testid="login-submit-button" disabled={busy} className="w-full h-12 bg-[#1E3A8A] hover:bg-[#2F5BD3] transition-colors text-base group">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className="transition-transform group-hover:translate-x-0.5">Masuk</span>}
            </Button>
            <div className="flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-slate-200" />atau<span className="h-px flex-1 bg-slate-200" /></div>
            <Button type="button" variant="outline" onClick={google} className="w-full h-12 gap-2" data-testid="login-google-button">
              <svg viewBox="0 0 48 48" className="w-5 h-5"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Masuk dengan Google
            </Button>
            <p className="text-center text-sm text-[#2F5BD3]" data-testid="forgot-password-hint">Lupa password? Hubungi administrator Dishub.</p>
          </div>
        </motion.form>
      </div>
    </div>
  );
}
