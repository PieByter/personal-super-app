"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useApi } from "@/lib/hooks";
import { titleCase } from "@/lib/format";
import type { JobStats } from "@/lib/types";
import { JOB_STATUS_COLOR } from "@/lib/job-constants";
import { ErrorBox, Loading, PageHeader, ProgressBar } from "@/components/ui";

export default function JobStatsPage() {
  const { data, loading, error } = useApi<JobStats>("/jobs/stats");

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const cards = [
    { label: "Total Lamaran", value: `${data.total}`, color: "#3b82f6" },
    { label: "Response Rate", value: `${data.responseRate}%`, color: "#10b981" },
    { label: "Interview Rate", value: `${data.interviewRate}%`, color: "#6366f1" },
    { label: "Offer Rate", value: `${data.offerRate}%`, color: "#f59e0b" },
    { label: "Melamar 30 Hari Terakhir", value: `${data.recent30Days}`, color: "#64748b" },
  ];

  const entries = Object.entries(data.byStatus).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <Link href="/jobs" className="btn btn-ghost btn-sm mb-12">
        <ArrowLeft size={15} /> Kembali ke Job Tracker
      </Link>
      <PageHeader
        title="Statistik Lamaran"
        subtitle="Pantau efektivitas proses melamar kerja."
      />

      <div className="grid grid-3">
        {cards.map((c) => (
          <div key={c.label} className="card card-pad">
            <div className="stat-value" style={{ color: c.color, fontSize: "1.7rem" }}>
              {c.value}
            </div>
            <div className="stat-label mt-4">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="card card-pad section">
        <div className="section-head">
          <h2>Lamaran per Status</h2>
        </div>
        {entries.length === 0 ? (
          <p className="muted">Belum ada lamaran.</p>
        ) : (
          <div className="stack">
            {entries.map(([status, count]) => {
              const pct = data.total > 0 ? (count / data.total) * 100 : 0;
              const color = JOB_STATUS_COLOR[status] ?? "#64748b";
              return (
                <div key={status}>
                  <div className="row-between mb-12" style={{ marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                      {titleCase(status)}
                    </span>
                    <span className="muted small">
                      {count} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <ProgressBar value={pct} color={color} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
