"use client";

import { useMemo, useState } from "react";
import { Bug, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDateTime, titleCase } from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type { BugEntry } from "@/lib/types";
import { Modal } from "@/components/Modal";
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

const STATUS_OPTIONS = ["open", "in_progress", "solved", "closed"];
const SEVERITY_OPTIONS = ["low", "medium", "high", "critical"];

const STATUS_COLOR: Record<string, string> = {
  open: "#ef4444",
  in_progress: "#f59e0b",
  solved: "#10b981",
  closed: "#64748b",
};

const SEVERITY_COLOR: Record<string, string> = {
  critical: "#dc2626",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#10b981",
};

interface BugForm {
  title: string;
  projectName: string;
  technology: string;
  errorType: string;
  errorMessage: string;
  cause: string;
  solution: string;
  status: string;
  severity: string;
  tags: string;
}

const EMPTY_FORM: BugForm = {
  title: "",
  projectName: "",
  technology: "",
  errorType: "",
  errorMessage: "",
  cause: "",
  solution: "",
  status: "open",
  severity: "medium",
  tags: "",
};

export default function BugsPage() {
  const { data, loading, error, reload } = useApi<BugEntry[]>("/bugs");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BugEntry | null>(null);
  const [form, setForm] = useState<BugForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const bugs = data ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bugs.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      return [b.title, b.bugCode, b.projectName, b.technology, b.errorMessage, b.cause]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q));
    });
  }, [bugs, search, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(bug: BugEntry) {
    setEditing(bug);
    setForm({
      title: bug.title,
      projectName: bug.projectName ?? "",
      technology: bug.technology ?? "",
      errorType: bug.errorType ?? "",
      errorMessage: bug.errorMessage ?? "",
      cause: bug.cause ?? "",
      solution: bug.solution ?? "",
      status: bug.status,
      severity: bug.severity,
      tags: (bug.tags ?? []).join(", "),
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.title.trim()) {
      showToast("Judul bug wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const tags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const body = {
      title: form.title.trim(),
      projectName: form.projectName.trim() || null,
      technology: form.technology.trim() || null,
      errorType: form.errorType.trim() || null,
      errorMessage: form.errorMessage.trim() || null,
      cause: form.cause.trim() || null,
      solution: form.solution.trim() || null,
      status: form.status,
      severity: form.severity,
      tags: tags.length ? tags : null,
    };
    try {
      if (editing) {
        await apiPut(`/bugs?id=${editing.id}`, body);
        showToast("Bug diperbarui.");
      } else {
        await apiPost("/bugs", body);
        showToast("Bug dicatat.");
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(bug: BugEntry) {
    if (!window.confirm(`Hapus bug "${bug.title}"?`)) return;
    try {
      await apiDelete(`/bugs?id=${bug.id}`);
      showToast("Bug dihapus.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Bug Tracker"
        subtitle="Catat error, penyebab, dan solusinya."
        actions={
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Catat Bug
          </button>
        }
      />

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Cari bug, teknologi, error..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="chips">
          <button
            className={`chip ${statusFilter === "all" ? "active" : ""}`}
            onClick={() => setStatusFilter("all")}
          >
            Semua ({bugs.length})
          </button>
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              className={`chip ${statusFilter === s ? "active" : ""}`}
              onClick={() => setStatusFilter(s)}
            >
              {titleCase(s)} ({bugs.filter((b) => b.status === s).length})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Bug size={20} />}
          title="Tidak ada bug yang cocok"
          description="Coba ubah filter atau catat bug baru."
        />
      ) : (
        <div className="stack">
          {filtered.map((bug) => (
            <article key={bug.id} className="item-card">
              <div className="item-head">
                <div>
                  <div className="row wrap" style={{ gap: 8 }}>
                    {bug.bugCode ? (
                      <span className="mono muted small">{bug.bugCode}</span>
                    ) : null}
                    <h3 className="item-title">{bug.title}</h3>
                  </div>
                  <div className="item-meta">
                    <Badge color={STATUS_COLOR[bug.status]}>
                      {titleCase(bug.status)}
                    </Badge>
                    <Badge color={SEVERITY_COLOR[bug.severity]}>
                      {titleCase(bug.severity)}
                    </Badge>
                    {bug.projectName ? <span>{bug.projectName}</span> : null}
                    {bug.technology ? <span>· {bug.technology}</span> : null}
                    <span>· {formatDateTime(bug.createdAt)}</span>
                  </div>
                </div>
                <div className="item-actions">
                  <button
                    className="icon-btn"
                    onClick={() => openEdit(bug)}
                    aria-label="Edit bug"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => handleDelete(bug)}
                    aria-label="Hapus bug"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {bug.errorMessage ? (
                <pre className="code-block mt-12">{bug.errorMessage}</pre>
              ) : null}
              <div className="grid grid-2 mt-12" style={{ gap: 12 }}>
                {bug.cause ? (
                  <div className="item-body" style={{ marginTop: 0 }}>
                    <strong style={{ color: "var(--text)" }}>Penyebab: </strong>
                    <span className="clamp-3">{bug.cause}</span>
                  </div>
                ) : null}
                {bug.solution ? (
                  <div className="item-body" style={{ marginTop: 0 }}>
                    <strong style={{ color: "var(--text)" }}>Solusi: </strong>
                    <span className="clamp-3">{bug.solution}</span>
                  </div>
                ) : null}
              </div>
              {bug.tags && bug.tags.length > 0 ? (
                <div className="tag-list mt-12">
                  {bug.tags.map((t) => (
                    <span key={t} className="tag">
                      #{t}
                    </span>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Bug" : "Catat Bug Baru"}
        subtitle="Lengkapi detail error agar mudah dilacak."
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
              {saving ? "Menyimpan..." : "Simpan Bug"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Judul" className="span-2">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ringkasan bug"
            />
          </Field>
          <Field label="Proyek">
            <Input
              value={form.projectName}
              onChange={(e) => setForm({ ...form, projectName: e.target.value })}
            />
          </Field>
          <Field label="Teknologi">
            <Input
              value={form.technology}
              onChange={(e) => setForm({ ...form, technology: e.target.value })}
              placeholder="Flutter, Next.js, ..."
            />
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Severity">
            <Select
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
            >
              {SEVERITY_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tipe Error">
            <Input
              value={form.errorType}
              onChange={(e) => setForm({ ...form, errorType: e.target.value })}
              placeholder="mis. TypeError"
            />
          </Field>
          <Field label="Tags (pisahkan dengan koma)">
            <Input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="auth, ui"
            />
          </Field>
          <Field label="Pesan Error" className="span-2">
            <TextArea
              className="mono"
              value={form.errorMessage}
              onChange={(e) =>
                setForm({ ...form, errorMessage: e.target.value })
              }
            />
          </Field>
          <Field label="Penyebab" className="span-2">
            <TextArea
              value={form.cause}
              onChange={(e) => setForm({ ...form, cause: e.target.value })}
            />
          </Field>
          <Field label="Solusi" className="span-2">
            <TextArea
              value={form.solution}
              onChange={(e) => setForm({ ...form, solution: e.target.value })}
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
