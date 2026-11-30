import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, Building2, Car, FileCheck2, Stamp, FileText, Settings, LogOut, Menu, Bell, ChevronDown } from "lucide-react";
import { Sheet, SheetContent } from "./ui/sheet";
import { Logo } from "./Logo";
import { useAuth } from "../context/AuthContext";

const NAV = [
  ["/dashboard", "Dashboard", Home],
  ["/perusahaan", "Data Perusahaan", Building2],
  ["/kendaraan", "Data Kendaraan", Car],
  ["/dokumen", "Kelengkapan Dokumen", FileCheck2],
  ["/rekomendasi", "Rekomendasi", Stamp],
  ["/laporan", "Laporan", FileText],
];

function SideNav({ onNav }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const item = ({ isActive }) =>
    `relative flex items-center gap-3 px-4 py-2.5 rounded-lg text-[13px] transition-colors ${isActive ? "text-white" : "text-blue-100/80 hover:text-white hover:bg-white/5"}`;
  const Item = ([to, label, Icon]) => (
    <NavLink key={to} to={to} className={item} onClick={onNav} data-testid={`${onNav ? "m-" : ""}nav-${to.slice(1)}`}>
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-[#2F5BD3] shadow-lg shadow-blue-900/40" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
          <Icon className="relative w-4 h-4" />
          <span className="relative">{label}</span>
        </>
      )}
    </NavLink>
  );
  return (
    <div className="flex flex-col h-full bg-[#16285C] px-3 py-6">
      <div className="px-3 mb-8"><Logo /></div>
      <nav className="space-y-1">{NAV.map(Item)}</nav>
      <div className="mt-auto space-y-1 pt-6">
        {user?.role === "admin" && Item(["/pengaturan", "Pengaturan", Settings])}
        <button data-testid={`${onNav ? "m-" : ""}logout-button`} onClick={async () => { await logout(); nav("/login"); }} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-[13px] text-blue-100/80 hover:text-white hover:bg-white/5">
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const initials = (user?.name || "U").split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="min-h-screen bg-[#F3F6FC]">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[232px] z-30"><SideNav /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="p-0 w-[260px] border-0"><SideNav onNav={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <div className="lg:pl-[232px] relative">
        <img src="/skyline.jpg" alt="" className="pointer-events-none select-none absolute right-0 top-0 w-[720px] max-w-full opacity-40 mix-blend-multiply -translate-y-10" />
        <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 h-16">
          <button className="p-2 -ml-2 text-slate-700 lg:invisible" onClick={() => setOpen(true)} data-testid="menu-toggle"><Menu className="w-5 h-5" /></button>
          <div className="flex items-center gap-5">
            <Bell className="w-5 h-5 text-slate-600" />
            <div className="flex items-center gap-2" data-testid="header-user">
              {user?.picture ? <img src={user.picture} alt="" className="w-8 h-8 rounded-full" /> :
                <span className="w-8 h-8 rounded-full bg-[#1E3A8A] text-white grid place-items-center text-xs font-bold">{initials}</span>}
              <span className="text-sm text-slate-800 hidden sm:inline">{user?.name}</span>
              <ChevronDown className="w-4 h-4 text-slate-500" />
            </div>
          </div>
        </header>
        <main className="relative z-10 px-5 sm:px-8 pb-12"><Outlet /></main>
      </div>
    </div>
  );
}
