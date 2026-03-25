"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, BookOpen, Users, BarChart3,
  ChevronRight, GraduationCap, LogOut, ClipboardList,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

interface NavUser {
  name: string;
  email: string;
  role: string;
  department?: string | null;
}

const adminNavItems = [
  { href: "/dashboard", label: "대시보드", icon: LayoutDashboard },
  { href: "/trainings", label: "교육 관리", icon: BookOpen },
  { href: "/learners", label: "교육생 관리", icon: Users },
  { href: "/survey-templates", label: "설문 관리", icon: ClipboardList },
  { href: "/reports", label: "분석 & 보고", icon: BarChart3 },
];

const generalNavItems = [
  { href: "/my-trainings", label: "교육 일정", icon: CalendarDays },
];

const ROLE_LABELS: Record<string, string> = {
  admin: "관리자",
  hrd_manager: "HRD 운영자",
  general: "일반 사용자",
};

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user));
  }, []);

  const navItems =
    user?.role === "general" ? generalNavItems : adminNavItems;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const roleLabel = user ? ROLE_LABELS[user.role] || user.role : "";
  const initials = user?.name ? user.name.slice(0, 1) : "?";

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-60 bg-gray-900 text-white flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-700">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
          <GraduationCap className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight">HRD 교육관리</p>
          <p className="text-xs text-gray-400">파르나스호텔</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                isActive ? "bg-blue-600 text-white" : "text-gray-300 hover:bg-gray-800 hover:text-white"
              )}>
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span>{item.label}</span>
              {isActive && <ChevronRight className="ml-auto h-3 w-3" />}
            </Link>
          );
        })}
      </nav>

      {/* User info + logout */}
      <div className="border-t border-gray-700 px-4 py-4 space-y-3">
        {user && (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-gray-400 truncate">{roleLabel}</p>
            </div>
          </div>
        )}
        <button onClick={handleLogout}
          className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
          <LogOut className="h-4 w-4" />
          로그아웃
        </button>
      </div>
    </aside>
  );
}
