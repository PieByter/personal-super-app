"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Briefcase,
  Bug,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Package,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { apiPost } from "@/lib/api";
import { clearSession, hasSession, isDemoMode } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import { initials } from "@/lib/format";
import { TOAST_EVENT, type ToastKind, type ToastPayload } from "@/lib/toast";
import type { Profile } from "@/lib/types";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, color: "#64748b" },
  { href: "/journal", label: "Developer Journal", icon: BookOpen, color: "#6366f1" },
  { href: "/bugs", label: "Bug Tracker", icon: Bug, color: "#ef4444" },
  { href: "/jobs", label: "Job Tracker", icon: Briefcase, color: "#3b82f6" },
  { href: "/projects", label: "Projects", icon: FolderKanban, color: "#8b5cf6" },
  { href: "/habits", label: "Habits", icon: ListChecks, color: "#f59e0b" },
  { href: "/subscriptions", label: "Subscriptions", icon: CreditCard, color: "#ec4899" },
  { href: "/inventory", label: "Inventory", icon: Package, color: "#14b8a6" },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark, color: "#f97316" },
];

interface ToastItem extends ToastPayload {
  id: number;
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [open, setOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const { data: profile } = useApi<Profile>(ready ? "/profile" : null);

  useEffect(() => {
    if (!hasSession()) {
      router.replace("/");
      return;
    }
    setDemo(isDemoMode());
    setReady(true);
  }, [router]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    let counter = 0;
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<ToastPayload>).detail;
      if (!detail) return;
      const id = ++counter;
      setToasts((prev) => [...prev, { ...detail, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  async function handleSignOut() {
    if (!isDemoMode()) {
      try {
        await apiPost("/auth/logout", {});
      } catch {
        /* tetap lanjut keluar */
      }
    }
    clearSession();
    router.replace("/");
  }

  if (!ready) {
    return (
      <div className="loading-row" style={{ minHeight: "100vh" }}>
        <span className="spinner" />
        <span className="muted">Menyiapkan aplikasi...</span>
      </div>
    );
  }

  const activeItem =
    NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? (pathname.startsWith("/settings") ? { label: "Settings" } : null);
  const title = activeItem?.label ?? "Personal Super App";
  const displayName = profile?.fullName || "Demo User";

  const sidebar = (
    <>
      <div className="brand">
        <div className="brand-mark">
          <Sparkles size={20} />
        </div>
        <div>
          <div className="brand-name">Personal Super App</div>
          <div className="brand-sub">
            {demo ? "Mode Demo" : "Personal OS"}
          </div>
        </div>
        <button
          className="icon-btn sidebar-close"
          onClick={() => setOpen(false)}
          aria-label="Tutup menu"
          style={{ marginLeft: "auto" }}
        >
          <X size={18} />
        </button>
      </div>
      <nav className="nav-scroll">
        <div className="nav-label">Modul</div>
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${active ? "active" : ""}`}
              style={{ ["--nav-accent" as string]: item.color }}
            >
              <span className="nav-icon">
                <Icon size={16} />
              </span>
              {item.label}
            </Link>
          );
        })}
        <div className="nav-label">Lainnya</div>
        <Link
          href="/settings"
          className={`nav-item ${pathname.startsWith("/settings") ? "active" : ""}`}
          style={{ ["--nav-accent" as string]: "#64748b" }}
        >
          <span className="nav-icon">
            <Settings size={16} />
          </span>
          Settings
        </Link>
      </nav>
      <div className="sidebar-foot">
        <div className="user-card">
          <div className="avatar">
            {profile?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarUrl} alt={displayName} />
            ) : (
              initials(profile?.fullName, profile?.email)
            )}
          </div>
          <div className="user-meta">
            <div className="user-name">{displayName}</div>
            <div className="user-sub">
              {demo ? "Mode Demo · data lokal" : profile?.email}
            </div>
          </div>
          <ThemeToggle />
        </div>
        <button className="btn btn-ghost" onClick={handleSignOut}>
          <LogOut size={16} />
          {demo ? "Keluar dari Demo" : "Sign Out"}
        </button>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      {open ? (
        <div className="sidebar-backdrop" onClick={() => setOpen(false)} />
      ) : null}
      <aside className={`sidebar ${open ? "open" : ""}`}>{sidebar}</aside>
      <div className="content-area">
        <header className="mobile-topbar">
          <button
            className="icon-btn"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
          >
            <Menu size={20} />
          </button>
          <span className="brand-name grow">{title}</span>
          {demo ? <span className="demo-pill">Demo</span> : null}
          <ThemeToggle />
        </header>
        <main className="page-wrap">
          <div className="page fade-in">{children}</div>
        </main>
      </div>
      <div className="toast-wrap">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
