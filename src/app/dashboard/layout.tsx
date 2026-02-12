"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, ListChecks, Activity, Settings, ExternalLink,
} from "lucide-react";
import { useEffect, useState } from "react";

const nav = [
  { href: "/dashboard", label: "Mission Control", icon: LayoutDashboard },
  { href: "/dashboard/agents", label: "Agents", icon: Users },
  { href: "/dashboard/missions", label: "Missions", icon: ListChecks },
  { href: "/dashboard/feed", label: "Live Feed", icon: Activity },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function DashLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [clock, setClock] = useState("");
  const [date, setDate] = useState("");
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const t = () => {
      const d = new Date();
      setClock(d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));
      setDate(d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).toUpperCase());
    };
    t(); const i = setInterval(t, 1000); return () => clearInterval(i);
  }, []);

  useEffect(() => {
    const check = () =>
      fetch("/api/health").then(r => r.json()).then(d => setOnline(d.ok === true)).catch(() => setOnline(false));
    check(); const i = setInterval(check, 30_000); return () => clearInterval(i);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#faf8f5]">
      {/* Top bar */}
      <header className="h-[52px] bg-white border-b border-[#e8e4de] flex items-center justify-between px-5 shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-6">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-[#e85d25] flex items-center justify-center shadow-sm">
              <span className="text-white font-bold text-sm">C</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[15px] tracking-tight text-[#1a1a1a]">CLAW-MAN</span>
              <span className="text-[11px] font-medium text-[#9b9590] tracking-wider hidden sm:block">MISSION CONTROL</span>
            </div>
          </Link>

          {/* Nav tabs */}
          <nav className="flex items-center gap-1 ml-2">
            {nav.map((item) => {
              const active = path === item.href || (item.href !== "/dashboard" && path.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}
                  className={cn(
                    "flex items-center gap-2 px-3 py-[6px] rounded-lg text-[13px] font-medium transition-all",
                    active
                      ? "bg-[#f0ece7] text-[#1a1a1a] shadow-sm"
                      : "text-[#9b9590] hover:text-[#6b6560] hover:bg-[#f5f2ee]"
                  )}>
                  <item.icon className="w-4 h-4" />
                  <span className="hidden lg:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <a href="https://docs.openclaw.ai" target="_blank" rel="noopener noreferrer"
            className="text-[#c4c0ba] hover:text-[#9b9590] transition-colors flex items-center gap-1 text-[12px]">
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Docs</span>
          </a>

          {/* Clock */}
          <div className="text-right hidden sm:block">
            <div className="text-[13px] font-semibold text-[#1a1a1a] mono tracking-wide">{clock}</div>
            <div className="text-[10px] font-medium text-[#c4c0ba] tracking-wider">{date}</div>
          </div>

          {/* Online badge */}
          <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-semibold border",
            online === true ? "bg-[#f0fdf4] text-[#16a34a] border-[#bbf7d0]" :
            online === false ? "bg-[#fef2f2] text-[#dc2626] border-[#fecaca]" :
            "bg-[#f5f2ee] text-[#9b9590] border-[#e8e4de]"
          )}>
            <span className={cn("dot",
              online === true ? "dot-green-pulse" : online === false ? "dot-red" : "dot-gray"
            )} />
            {online === true ? "ONLINE" : online === false ? "OFFLINE" : "..."}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
