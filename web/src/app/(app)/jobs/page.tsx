"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  ChartColumn,
  ExternalLink,
  Globe,
  MapPin,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDate, titleCase } from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type { JobApplication, JobWebsite } from "@/lib/types";
import { Modal } from "@/components/Modal";
import { JOB_STATUSES, JOB_STATUS_COLOR } from "@/lib/job-constants";
import {
  Badge,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  TextArea,
} from "@/components/ui";

interface JobForm {
  companyName: string;
  position: string;
  status: string;
  applicationDate: string;
  salaryRange: string;
  location: string;
  jobType: string;
  websiteId: string;
  url: string;
  jobDescription: string;
  notes: string;
}

const EMPTY_FORM: JobForm = {
  companyName: "",
  position: "",
  status: "applied",
  applicationDate: "",
  salaryRange: "",
  location: "",
  jobType: "",
  websiteId: "",
  url: "",
  jobDescription: "",
  notes: "",
};

export default function JobsPage() {
  const { data, loading, error, reload } = useApi<JobApplication[]>("/jobs");
  const { data: websites, reload: reloadWebsites } = useApi<JobWebsite[]>(
    "/jobs/websites"
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [websiteFilter, setWebsiteFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JobApplication | null>(null);
  const [form, setForm] = useState<JobForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const jobs = data ?? [];
  const siteList = websites ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (statusFilter !== "all" && j.status !== statusFilter) return false;
      if (websiteFilter !== "all" && j.websiteId !== websiteFilter) return false;
      if (!q) return true;
      return [j.companyName, j.position, j.location, j.notes, j.jobDescription]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q));
    });
  }, [jobs, search, statusFilter, websiteFilter]);

  const websiteName = (id: string | null) =>
    siteList.find((w) => w.id === id)?.name ?? null;

  function openCreate() {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      applicationDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  }

  function openEdit(job: JobApplication) {
    setEditing(job);
    setForm({
      companyName: job.companyName,
      position: job.position,
      status: job.status,
      applicationDate: job.applicationDate?.slice(0, 10) ?? "",
      salaryRange: job.salaryRange ?? "",
      location: job.location ?? "",
      jobType: job.jobType ?? "",
      websiteId: job.websiteId ?? "",
      url: job.url ?? "",
      jobDescription: job.jobDescription ?? "",
      notes: job.notes ?? "",
    });
    setModalOpen(true);
  }

  function buildBody(f: JobForm, isFavorite: boolean) {
    return {
      companyName: f.companyName.trim(),
      position: f.position.trim(),
      status: f.status,
      applicationDate: f.applicationDate,
      salaryRange: f.salaryRange.trim() || null,
      location: f.location.trim() || null,
      jobType: f.jobType.trim() || null,
      websiteId: f.websiteId || null,
      url: f.url.trim() || null,
      jobDescription: f.jobDescription.trim() || null,
      notes: f.notes.trim() || null,
      isFavorite,
    };
  }

  async function handleSave() {
    if (!form.companyName.trim() || !form.position.trim()) {
      showToast("Nama perusahaan dan posisi wajib diisi.", "error");
      return;
    }
    if (!form.applicationDate) {
      showToast("Tanggal melamar wajib diisi.", "error");
      return;
    }
    setSaving(true);
    try {
      const body = buildBody(form, editing?.isFavorite ?? false);
      if (editing) {
        await apiPut(`/jobs?id=${editing.id}`, body);
        showToast("Lamaran diperbarui.");
      } else {
        await apiPost("/jobs", body);
        showToast("Lamaran ditambahkan.");
      }
      setModalOpen(false);
      await reload();
      await reloadWebsites();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleFavorite(job: JobApplication) {
    try {
      await apiPut(`/jobs?id=${job.id}`, {
        companyName: job.companyName,
        position: job.position,
        status: job.status,
        applicationDate: job.applicationDate,
        salaryRange: job.salaryRange,
        location: job.location,
        jobType: job.jobType,
        websiteId: job.websiteId,
        url: job.url,
        jobDescription: job.jobDescription,
        notes: job.notes,
        isFavorite: !job.isFavorite,
      });
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  async function handleDelete(job: JobApplication) {
    if (!window.confirm(`Hapus lamaran di ${job.companyName}?`)) return;
    try {
      await apiDelete(`/jobs?id=${job.id}`);
      showToast("Lamaran dihapus.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  const counts = {
    total: jobs.length,
    interview: jobs.filter((j) => j.status === "interview").length,
    offer: jobs.filter((j) => j.status === "offer").length,
    rejected: jobs.filter((j) => j.status === "rejected").length,
  };

  return (
    <>
      <PageHeader
        title="Job Tracker"
        subtitle="Pipeline lamaran kerja, interview, dan sumber lowongan."
        actions={
          <>
            <Link href="/jobs/websites" className="btn btn-secondary">
              <Globe size={16} /> Websites
            </Link>
            <Link href="/jobs/stats" className="btn btn-secondary">
              <ChartColumn size={16} /> Statistik
            </Link>
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Tambah Lamaran
            </button>
          </>
        }
      />

      <div className="grid grid-4 mb-24">
        {[
          { label: "Total Lamaran", value: counts.total, color: "#3b82f6" },
          { label: "Interview", value: counts.interview, color: "#6366f1" },
          { label: "Offer", value: counts.offer, color: "#10b981" },
          { label: "Ditolak", value: counts.rejected, color: "#ef4444" },
        ].map((s) => (
          <div key={s.label} className="card card-pad">
            <div className="stat-value" style={{ color: s.color, fontSize: "1.5rem" }}>
              {s.value}
            </div>
            <div className="stat-label mt-4">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Cari perusahaan, posisi, lokasi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={websiteFilter}
          onChange={(e) => setWebsiteFilter(e.target.value)}
          style={{ width: 190 }}
        >
          <option value="all">Semua sumber</option>
          {siteList.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="chips mb-16">
        <button
          className={`chip ${statusFilter === "all" ? "active" : ""}`}
          onClick={() => setStatusFilter("all")}
        >
          Semua
        </button>
        {JOB_STATUSES.map((s) => (
          <button
            key={s}
            className={`chip ${statusFilter === s ? "active" : ""}`}
            onClick={() => setStatusFilter(s)}
          >
            {titleCase(s)}
          </button>
        ))}
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={20} />}
          title="Belum ada lamaran yang cocok"
          description="Tambahkan lamaran baru atau ubah filter."
        />
      ) : (
        <div className="stack">
          {filtered.map((job) => (
            <article key={job.id} className="item-card">
              <div className="item-head">
                <div>
                  <div className="row wrap" style={{ gap: 8 }}>
                    <h3 className="item-title">
                      {job.position} · {job.companyName}
                    </h3>
                    <Badge color={JOB_STATUS_COLOR[job.status]}>
                      {titleCase(job.status)}
                    </Badge>
                  </div>
                  <div className="item-meta">
                    {job.location ? (
                      <span className="row" style={{ gap: 4 }}>
                        <MapPin size={13} /> {job.location}
                      </span>
                    ) : null}
                    {job.salaryRange ? <span>· {job.salaryRange}</span> : null}
                    {job.jobType ? <span>· {job.jobType}</span> : null}
                    <span>· Melamar {formatDate(job.applicationDate)}</span>
                    {websiteName(job.websiteId) ? (
                      <Badge color="#3b82f6">
                        <Globe size={12} /> {websiteName(job.websiteId)}
                      </Badge>
                    ) : null}
                  </div>
                </div>
                <div className="item-actions">
                  <button
                    className="icon-btn"
                    onClick={() => toggleFavorite(job)}
                    aria-label="Toggle favorit"
                  >
                    <Star
                      size={16}
                      fill={job.isFavorite ? "#f59e0b" : "none"}
                      color={job.isFavorite ? "#f59e0b" : "currentColor"}
                    />
                  </button>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    Detail
                  </Link>
                  {job.url ? (
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noreferrer"
                      className="icon-btn"
                      aria-label="Buka lowongan"
                    >
                      <ExternalLink size={16} />
                    </a>
                  ) : null}
                  <button
                    className="icon-btn"
                    onClick={() => openEdit(job)}
                    aria-label="Edit lamaran"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => handleDelete(job)}
                    aria-label="Hapus lamaran"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              {job.notes ? (
                <div className="item-body clamp-2">{job.notes}</div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Lamaran" : "Tambah Lamaran Baru"}
        wide
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Batal
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Menyimpan..." : "Simpan Lamaran"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Perusahaan">
            <Input
              value={form.companyName}
              onChange={(e) =>
                setForm({ ...form, companyName: e.target.value })
              }
            />
          </Field>
          <Field label="Posisi">
            <Input
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
            />
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {JOB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tanggal Melamar">
            <Input
              type="date"
              value={form.applicationDate}
              onChange={(e) =>
                setForm({ ...form, applicationDate: e.target.value })
              }
            />
          </Field>
          <Field label="Sumber Website">
            <Select
              value={form.websiteId}
              onChange={(e) => setForm({ ...form, websiteId: e.target.value })}
            >
              <option value="">— Tanpa sumber —</option>
              {siteList.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tipe Pekerjaan">
            <Input
              value={form.jobType}
              onChange={(e) => setForm({ ...form, jobType: e.target.value })}
              placeholder="Full-time / Contract / Remote"
            />
          </Field>
          <Field label="Lokasi">
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Field>
          <Field label="Rentang Gaji">
            <Input
              value={form.salaryRange}
              onChange={(e) =>
                setForm({ ...form, salaryRange: e.target.value })
              }
              placeholder="Rp 15-22 jt"
            />
          </Field>
          <Field label="URL Lowongan" className="span-2">
            <Input
              type="url"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://..."
            />
          </Field>
          <Field label="Deskripsi Pekerjaan" className="span-2">
            <TextArea
              value={form.jobDescription}
              onChange={(e) =>
                setForm({ ...form, jobDescription: e.target.value })
              }
            />
          </Field>
          <Field label="Catatan" className="span-2">
            <TextArea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
