"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Briefcase,
  Bug,
  CreditCard,
  Flame,
  FolderKanban,
  ListChecks,
  Package,
  Sparkles,
} from "lucide-react";
import { useApi } from "@/lib/hooks";
import { isDemoMode } from "@/lib/auth";
import { formatCurrency, daysUntil } from "@/lib/format";
import type {
  DashboardData,
  Profile,
  Subscription,
} from "@/lib/types";
import { ErrorBox, Loading, ProgressBar } from "@/components/ui";

const MODULES = [
  {
    href: "/journal",
    label: "Developer Journal",
    desc: "Solusi masalah & catatan belajar",
    icon: BookOpen,
    color: "#6366f1",
  },
  {
    href: "/bugs",
    label: "Bug Tracker",
    desc: "Lacak error dan penyelesaiannya",
    icon: Bug,
    color: "#ef4444",
  },
  {
    href: "/jobs",
    label: "Job Tracker",
    desc: "Pipeline lamaran & interview",
    icon: Briefcase,
    color: "#3b82f6",
  },
  {
    href: "/projects",
    label: "Projects",
    desc: "Tujuan, milestone, dan task",
    icon: FolderKanban,
    color: "#8b5cf6",
  },
  {
    href: "/habits",
    label: "Habits",
    desc: "Kebiasaan harian & metrik",
    icon: ListChecks,
    color: "#f59e0b",
  },
  {
    href: "/subscriptions",
    label: "Subscriptions",
    desc: "Biaya berulang & pengingat",
    icon: CreditCard,
    color: "#ec4899",
  },
  {
    href: "/inventory",
    label: "Inventory",
    desc: "Barang pribadi & garansi",
    icon: Package,
    color: "#14b8a6",
  },
  {
    href: "/bookmarks",
    label: "Bookmarks",
    desc: "Sumber belajar & koleksi",
    icon: Bookmark,
    color: "#f97316",
  },
];

export default function DashboardPage() {
  const { data, loading, error } = useApi<DashboardData>("/dashboard");
  const { data: profile } = useApi<Profile>("/profile");
  const { data: subscriptions } = useApi<Subscription[]>("/subscriptions");
  const [today, setToday] = useState("");
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
    setDemo(isDemoMode());
  }, []);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const stats = [
    {
      href: "/projects",
      label: "Projects",
      value: data.projects.active,
      foot: `dari ${data.projects.total} proyek · ${data.projects.active} aktif`,
      icon: FolderKanban,
      color: "#8b5cf6",
    },
    {
      href: "/projects",
      label: "Tasks",
      value: data.tasks.todo,
      foot: `${data.tasks.inProgress} dikerjakan · ${data.tasks.done} selesai`,
      icon: ListChecks,
      color: "#f59e0b",
    },
    {
      href: "/jobs",
      label: "Jobs",
      value: data.jobs.interview,
      foot: `${data.jobs.total} lamaran · ${data.jobs.offer} offer`,
      icon: Briefcase,
      color: "#3b82f6",
    },
    {
      href: "/bugs",
      label: "Bugs",
      value: data.bugs.open,
      foot: `${data.bugs.open} terbuka · ${data.bugs.solved} selesai`,
      icon: Bug,
      color: "#ef4444",
    },
  ];

  const activeSubs = (subscriptions ?? [])
    .filter((s) => s.isActive && s.nextRenewalDate)
    .sort((a, b) =>
      (a.nextRenewalDate ?? "").localeCompare(b.nextRenewalDate ?? "")
    )
    .slice(0, 4);

  return (
    <>
      <div className="card hello-card mb-24">
        <div>
          <h2>
            Halo, {profile?.fullName || "Demo User"} <span>👋</span>
          </h2>
          <p suppressHydrationWarning>
            {today || "Hari ini"} — ini ringkasan hidupmu.
          </p>
        </div>
        <div className="row wrap">
          {demo ? (
            <span className="demo-pill">
              <Sparkles size={14} /> Mode Demo
            </span>
          ) : null}
          <Link href="/journal" className="btn btn-secondary btn-sm">
            <BookOpen size={15} /> Buka Journal
          </Link>
          <Link href="/habits" className="btn btn-primary btn-sm">
            <Flame size={15} /> Check-in Habit
          </Link>
        </div>
      </div>

      <div className="grid grid-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href} className="card stat-card">
              <div className="stat-top">
                <span
                  className="stat-icon"
                  style={{ background: `${s.color}1f`, color: s.color }}
                >
                  <Icon size={19} />
                </span>
              </div>
              <div className="stat-value" style={{ color: s.color }}>
                {s.value}
              </div>
              <div>
                <div className="stat-label">{s.label}</div>
                <div className="stat-foot">{s.foot}</div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-2 section">
        <div className="card card-pad">
          <div className="section-head">
            <h2>Active Habits (7 hari)</h2>
            <Link href="/habits" className="btn btn-ghost btn-sm">
              Lihat semua
            </Link>
          </div>
          {data.habits.length === 0 ? (
            <p className="muted">Belum ada habit yang tercatat minggu ini.</p>
          ) : (
            <div>
              {data.habits.map((h) => (
                <div key={h.habitId} className="habit-row">
                  <span
                    className="stat-icon"
                    style={{
                      width: 34,
                      height: 34,
                      background: "rgba(245, 158, 11, 0.15)",
                      color: "#f59e0b",
                    }}
                  >
                    <Flame size={16} />
                  </span>
                  <div className="grow">
                    <div className="row-between">
                      <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                        {h.habitName}
                      </span>
                      <span className="muted small">
                        {h.completedDays}/7
                      </span>
                    </div>
                    <div className="mt-4">
                      <ProgressBar
                        value={(h.completedDays / 7) * 100}
                        color="#f59e0b"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <div className="section-head">
            <h2>Langganan Mendatang</h2>
            <Link href="/subscriptions" className="btn btn-ghost btn-sm">
              Kelola
            </Link>
          </div>
          <div className="row-between mb-12">
            <span className="muted small">Biaya bulanan aktif</span>
            <strong>
              {formatCurrency(data.subscriptions.monthlyCost)}
            </strong>
          </div>
          {activeSubs.length === 0 ? (
            <p className="muted">Belum ada langganan aktif dengan tanggal perpanjangan.</p>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {activeSubs.map((sub) => {
                const days = daysUntil(sub.nextRenewalDate);
                const urgent = days !== null && days <= 3;
                return (
                  <div
                    key={sub.id}
                    className="row-between"
                    style={{
                      padding: "8px 10px",
                      borderRadius: 10,
                      background: "var(--surface-2)",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>
                        {sub.name}
                      </div>
                      <div className="muted small">
                        {sub.provider || sub.category || "Langganan"} ·{" "}
                        {formatCurrency(sub.amount, sub.currency)}
                        /{sub.billingCycle}
                      </div>
                    </div>
                    <span
                      className="badge"
                      style={
                        urgent
                          ? {
                              color: "#ef4444",
                              background: "rgba(239,68,68,.12)",
                              borderColor: "rgba(239,68,68,.35)",
                            }
                          : undefined
                      }
                    >
                      {days === null
                        ? "—"
                        : days <= 0
                          ? "Hari ini"
                          : `${days} hari lagi`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Quick Access</h2>
        </div>
        <div className="grid grid-4">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link key={m.href} href={m.href} className="module-card">
                <span
                  className="module-icon"
                  style={{ background: `${m.color}1f`, color: m.color }}
                >
                  <Icon size={19} />
                </span>
                <div>
                  <h3>{m.label}</h3>
                  <p>{m.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
