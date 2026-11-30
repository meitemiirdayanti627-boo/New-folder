import { useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import Lenis from "lenis";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { api, errMsg } from "./lib/api";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Companies from "./pages/Companies";
import Vehicles from "./pages/Vehicles";
import Documents from "./pages/Documents";
import Recommendations from "./pages/Recommendations";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import "./App.css";

const Loading = () => <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-[#1E3A8A]" /></div>;

function AuthCallback() {
  const done = useRef(false);
  const nav = useNavigate();
  const { setUser } = useAuth();
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const sid = new URLSearchParams(window.location.hash.slice(1)).get("session_id");
    api.post("/auth/google/session", { session_id: sid })
      .then(({ data }) => { setUser(data); nav("/dashboard", { replace: true }); })
      .catch((e) => { toast.error(errMsg(e)); setUser(false); nav("/login", { replace: true }); });
  }, [nav, setUser]);
  return <Loading />;
}

function Protected({ children, admin }) {
  const { user } = useAuth();
  if (user === null) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}

function Router() {
  const location = useLocation();
  if (location.hash?.includes("session_id=")) return <AuthCallback />;
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/perusahaan" element={<Companies />} />
        <Route path="/kendaraan" element={<Vehicles />} />
        <Route path="/dokumen" element={<Documents />} />
        <Route path="/rekomendasi" element={<Recommendations />} />
        <Route path="/laporan" element={<Reports />} />
        <Route path="/pengaturan" element={<Protected admin><Settings /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  useEffect(() => {
    const lenis = new Lenis({ duration: 1.1 });
    let id;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(id); lenis.destroy(); };
  }, []);
  return (
    <AuthProvider>
      <BrowserRouter><Router /></BrowserRouter>
      <Toaster richColors position="top-right" />
    </AuthProvider>
  );
}
