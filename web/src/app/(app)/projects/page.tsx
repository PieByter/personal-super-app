"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  FolderKanban,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDate, titleCase } from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type { Project } from "@/lib/types";
import { Modal } from "@/components/Modal";
import {
  Badge,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  ProgressBar,
  Select,
  TextArea,
} from "@/components/ui";

const STATUS_OPTIONS = ["active", "on_hold", "completed", "cancelled"];
const PRIORITY_OPTIONS = ["low", "medium", "high"];

const STATUS_COLOR: Record<string, string> = {
  active: "#10b981",
  on_hold: "#f59e0b",
  completed: "#3b82f6",
  cancelled: "#64748b",
};

const PRIORITY_COLOR: Record<string, string> = {
  high: "#ef4444",
  medium: "#f59e0b",
  low: "#10b981",
};

interface ProjectForm {
  name: string;
  description: string;
  goal: string;
  status: string;
  priority: string;
  progress: string;
  startDate: string;
  targetDate: string;
  techStack: string;
  gitRepository: string;
  documentationUrl: string;
  color: string;
}

const EMPTY: ProjectForm = {
  name: "",
  description: "",
  goal: "",
  status: "active",
  priority: "medium",
  progress: "0",
  startDate: "",
  targetDate: "",
  techStack: "",
  gitRepository: "",
  documentationUrl: "",
  color: "#8b5cf6",
};

export default function ProjectsPage() {
  const { data, loading, error, reload } = useApi<Project[]>("/projects");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  }

  function openEdit(p: Project) {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description ?? "",
      goal: p.goal ?? "",
      status: p.status,
      priority: p.priority,
      progress: p.progress ?? "0",
      startDate: p.startDate?.slice(0, 10) ?? "",
      targetDate: p.targetDate?.slice(0, 10) ?? "",
      techStack: (p.techStack ?? []).join(", "),
      gitRepository: p.gitRepository ?? "",
      documentationUrl: p.documentationUrl ?? "",
      color: p.color || "#8b5cf6",
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      showToast("Nama proyek wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const tech = form.techStack
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const body = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      goal: form.goal.trim() || null,
      status: form.status,
      priority: form.priority,
      progress: form.progress || "0",
      startDate: form.startDate || null,
      targetDate: form.targetDate || null,
      techStack: tech.length ? tech : null,
      gitRepository: form.gitRepository.trim() || null,
      documentationUrl: form.documentationUrl.trim() || null,
      color: form.color,
    };
    try {
      if (editing) {
        await apiPut(`/projects?id=${editing.id}`, body);
        showToast("Proyek diperbarui.");
      } else {
        await apiPost("/projects", body);
        showToast("Proyek ditambahkan.");
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(p: Project) {
    if (!window.confirm(`Hapus proyek "${p.name}" beserta task & milestone-nya?`))
      return;
    try {
      await apiDelete(`/projects?id=${p.id}`);
      showToast("Proyek dihapus.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Project Manager"
        subtitle="Tujuan, milestone, task, dan progres proyek."
        actions={
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Proyek Baru
          </button>
        }
      />

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={20} />}
          title="Belum ada proyek"
          description="Tambahkan proyek pertama untuk mulai melacak progres."
        />
      ) : (
        <div className="grid grid-2">
          {(data ?? []).map((p) => {
            const progress = Math.max(0, Math.min(100, Number(p.progress) || 0));
            return (
              <article key={p.id} className="item-card">
                <div className="item-head">
                  <div className="row" style={{ gap: 10 }}>
                    <span
                      className="module-icon"
                      style={{ background: `${p.color}22`, color: p.color }}
                    >
                      <FolderKanban size={19} />
                    </span>
                    <div>
                      <h3 className="item-title">{p.name}</h3>
                      <div className="item-meta">
                        <Badge color={STATUS_COLOR[p.status]}>
                          {titleCase(p.status)}
                        </Badge>
                        <Badge color={PRIORITY_COLOR[p.priority]}>
                          {titleCase(p.priority)}
                        </Badge>
                        {p.targetDate ? (
                          <span>Target {formatDate(p.targetDate)}</span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="item-actions">
                    <button
                      className="icon-btn"
                      onClick={() => openEdit(p)}
                      aria-label="Edit proyek"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-btn danger"
                      onClick={() => handleDelete(p)}
                      aria-label="Hapus proyek"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {p.description ? (
                  <p className="item-body clamp-2">{p.description}</p>
                ) : null}

                <div className="mt-16">
                  <div className="row-between mb-12" style={{ marginBottom: 6 }}>
                    <span className="muted small">Progres</span>
                    <strong className="small">{progress.toFixed(0)}%</strong>
                  </div>
                  <ProgressBar value={progress} color={p.color} />
                </div>

                {p.techStack && p.techStack.length > 0 ? (
                  <div className="tag-list mt-12">
                    {p.techStack.map((t) => (
                      <span key={t} className="tag">
                        {t}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="row wrap mt-16" style={{ gap: 8 }}>
                  <Link
                    href={`/projects/${p.id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    Detail Task & Milestone
                  </Link>
                  {p.gitRepository ? (
                    <a
                      href={p.gitRepository}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      <ExternalLink size={14} /> Repo
                    </a>
                  ) : null}
                  {p.documentationUrl ? (
                    <a
                      href={p.documentationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      <ExternalLink size={14} /> Docs
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Proyek" : "Proyek Baru"}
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
              {saving ? "Menyimpan..." : "Simpan Proyek"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Nama Proyek" className="span-2">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
          <Field label="Prioritas">
            <Select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {PRIORITY_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Progres (%)">
            <Input
              type="number"
              min={0}
              max={100}
              value={form.progress}
              onChange={(e) => setForm({ ...form, progress: e.target.value })}
            />
          </Field>
          <Field label="Warna">
            <input
              type="color"
              className="input"
              style={{ padding: 4 }}
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
            />
          </Field>
          <Field label="Tanggal Mulai">
            <Input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </Field>
          <Field label="Target Selesai">
            <Input
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
            />
          </Field>
          <Field label="Deskripsi" className="span-2">
            <TextArea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </Field>
          <Field label="Tujuan / Goal" className="span-2">
            <TextArea
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
            />
          </Field>
          <Field label="Tech Stack (pisahkan dengan koma)" className="span-2">
            <Input
              value={form.techStack}
              onChange={(e) => setForm({ ...form, techStack: e.target.value })}
              placeholder="Flutter, Next.js, PostgreSQL"
            />
          </Field>
          <Field label="Git Repository">
            <Input
              type="url"
              value={form.gitRepository}
              onChange={(e) =>
                setForm({ ...form, gitRepository: e.target.value })
              }
            />
          </Field>
          <Field label="URL Dokumentasi">
            <Input
              type="url"
              value={form.documentationUrl}
              onChange={(e) =>
                setForm({ ...form, documentationUrl: e.target.value })
              }
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
