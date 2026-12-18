"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  Globe,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDate } from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type { JobWebsite } from "@/lib/types";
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

const STATUS_COLOR: Record<string, string> = {
  active: "#10b981",
  inactive: "#f59e0b",
  archived: "#64748b",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Aktif",
  inactive: "Tidak Aktif",
  archived: "Arsip",
};

interface WebsiteForm {
  name: string;
  url: string;
  status: string;
  notes: string;
}

const EMPTY: WebsiteForm = { name: "", url: "", status: "active", notes: "" };

export default function JobWebsitesPage() {
  const { data, loading, error, reload } = useApi<JobWebsite[]>(
    "/jobs/websites"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JobWebsite | null>(null);
  const [form, setForm] = useState<WebsiteForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  }

  function openEdit(w: JobWebsite) {
    setEditing(w);
    setForm({
      name: w.name,
      url: w.url ?? "",
      status: w.status,
      notes: w.notes ?? "",
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      showToast("Nama website wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const body = {
      name: form.name.trim(),
      url: form.url.trim() || null,
      status: form.status,
      notes: form.notes.trim() || null,
    };
    try {
      if (editing) {
        await apiPut(`/jobs/websites?id=${editing.id}`, body);
        showToast("Website diperbarui.");
      } else {
        await apiPost("/jobs/websites", body);
        showToast("Website ditambahkan.");
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(w: JobWebsite) {
    if (!window.confirm(`Hapus website "${w.name}"?`)) return;
    try {
      await apiDelete(`/jobs/websites?id=${w.id}`);
      showToast("Website dihapus.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  return (
    <>
      <Link href="/jobs" className="btn btn-ghost btn-sm mb-12">
        <ArrowLeft size={15} /> Kembali ke Job Tracker
      </Link>
      <PageHeader
        title="Sumber Lowongan"
        subtitle="Website tempat kamu melamar beserta statistiknya."
        actions={
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Tambah Website
          </button>
        }
      />

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState
          icon={<Globe size={20} />}
          title="Belum ada website"
          description="Tambahkan LinkedIn, Jobstreet, Glints, atau sumber lainnya."
        />
      ) : (
        <div className="stack">
          {(data ?? []).map((w) => (
            <article key={w.id} className="item-card">
              <div className="item-head">
                <div>
                  <div className="row wrap" style={{ gap: 8 }}>
                    <h3 className="item-title">{w.name}</h3>
                    <Badge color={STATUS_COLOR[w.status]}>
                      {STATUS_LABEL[w.status] ?? w.status}
                    </Badge>
                  </div>
                  <div className="item-meta">
                    {w.url ? (
                      <a
                        href={w.url}
                        target="_blank"
                        rel="noreferrer"
                        className="row"
                        style={{ gap: 4, color: "var(--primary)" }}
                      >
                        {w.url} <ExternalLink size={12} />
                      </a>
                    ) : null}
                  </div>
                </div>
                <div className="item-actions">
                  <button
                    className="icon-btn"
                    onClick={() => openEdit(w)}
                    aria-label="Edit website"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => handleDelete(w)}
                    aria-label="Hapus website"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              {w.notes ? <div className="item-body">{w.notes}</div> : null}
              <div className="row wrap mt-12" style={{ gap: 8 }}>
                <Badge color="#3b82f6">
                  {w.totalApplications ?? 0} lamaran
                </Badge>
                <Badge>
                  Terakhir melamar:{" "}
                  {w.lastAppliedAt ? formatDate(w.lastAppliedAt) : "—"}
                </Badge>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Website" : "Tambah Website"}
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
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Nama Website" className="span-2">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="LinkedIn"
            />
          </Field>
          <Field label="URL" className="span-2">
            <Input
              type="url"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://..."
            />
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="active">Aktif</option>
              <option value="inactive">Tidak Aktif</option>
              <option value="archived">Arsip</option>
            </Select>
          </Field>
          <Field label="Catatan" className="span-2">
            <TextArea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Akun, email, tips khusus..."
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
