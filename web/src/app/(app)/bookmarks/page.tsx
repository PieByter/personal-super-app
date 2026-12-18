"use client";

import { useMemo, useState } from "react";
import {
  Bookmark as BookmarkIcon,
  ExternalLink,
  FolderPlus,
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
import type { Bookmark, BookmarkCollection } from "@/lib/types";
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

const STATUSES = ["unread", "reading", "completed", "archived"];
const STATUS_COLOR: Record<string, string> = {
  unread: "#64748b",
  reading: "#3b82f6",
  completed: "#10b981",
  archived: "#94a3b8",
};
const STATUS_LABEL: Record<string, string> = {
  unread: "Belum Dibaca",
  reading: "Sedang Dibaca",
  completed: "Selesai",
  archived: "Arsip",
};

interface BookmarkForm {
  title: string;
  url: string;
  collectionId: string;
  description: string;
  notes: string;
  status: string;
  rating: string;
  isFavorite: boolean;
  tags: string;
}

const EMPTY: BookmarkForm = {
  title: "",
  url: "",
  collectionId: "",
  description: "",
  notes: "",
  status: "unread",
  rating: "",
  isFavorite: false,
  tags: "",
};

export default function BookmarksPage() {
  const { data, loading, error, reload } = useApi<Bookmark[]>("/bookmarks");
  const {
    data: collections,
    reload: reloadCollections,
  } = useApi<BookmarkCollection[]>("/bookmarks/collections");

  const [search, setSearch] = useState("");
  const [colFilter, setColFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Bookmark | null>(null);
  const [form, setForm] = useState<BookmarkForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const [colModalOpen, setColModalOpen] = useState(false);
  const [colName, setColName] = useState("");
  const [colDesc, setColDesc] = useState("");
  const [colColor, setColColor] = useState("#ec4899");

  const list = data ?? [];
  const colList = collections ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((b) => {
      if (colFilter !== "all" && b.collectionId !== colFilter) return false;
      if (!q) return true;
      return [b.title, b.url, b.description, b.notes, ...(b.tags ?? [])]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q));
    });
  }, [list, search, colFilter]);

  const collection = (id: string | null) =>
    colList.find((c) => c.id === id) ?? null;

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  }

  function openEdit(b: Bookmark) {
    setEditing(b);
    setForm({
      title: b.title,
      url: b.url,
      collectionId: b.collectionId ?? "",
      description: b.description ?? "",
      notes: b.notes ?? "",
      status: b.status,
      rating: b.rating?.toString() ?? "",
      isFavorite: b.isFavorite,
      tags: (b.tags ?? []).join(", "),
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.title.trim() || !form.url.trim()) {
      showToast("Judul dan URL wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const tags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const body = {
      title: form.title.trim(),
      url: form.url.trim(),
      collectionId: form.collectionId || null,
      description: form.description.trim() || null,
      notes: form.notes.trim() || null,
      status: form.status,
      rating: form.rating ? Number(form.rating) : null,
      isFavorite: form.isFavorite,
      tags: tags.length ? tags : null,
    };
    try {
      if (editing) {
        await apiPut(`/bookmarks?id=${editing.id}`, body);
        showToast("Bookmark diperbarui.");
      } else {
        await apiPost("/bookmarks", body);
        showToast("Bookmark ditambahkan.");
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(b: Bookmark) {
    if (!window.confirm(`Hapus bookmark "${b.title}"?`)) return;
    try {
      await apiDelete(`/bookmarks?id=${b.id}`);
      showToast("Bookmark dihapus.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  async function addCollection() {
    if (!colName.trim()) return;
    try {
      await apiPost("/bookmarks/collections", {
        name: colName.trim(),
        description: colDesc.trim() || null,
        color: colColor,
        icon: null,
      });
      setColName("");
      setColDesc("");
      showToast("Koleksi ditambahkan.");
      await reloadCollections();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Bookmark Manager"
        subtitle="Simpan sumber belajar dan referensi dalam koleksi."
        actions={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setColModalOpen(true)}
            >
              <FolderPlus size={16} /> Koleksi
            </button>
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Bookmark Baru
            </button>
          </>
        }
      />

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Cari judul, URL, tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="chips mb-16">
        <button
          className={`chip ${colFilter === "all" ? "active" : ""}`}
          onClick={() => setColFilter("all")}
        >
          Semua ({list.length})
        </button>
        {colList.map((c) => (
          <button
            key={c.id}
            className={`chip ${colFilter === c.id ? "active" : ""}`}
            onClick={() => setColFilter(c.id)}
          >
            <span className="dot" style={{ background: c.color, width: 8, height: 8 }} />
            {c.name} ({list.filter((b) => b.collectionId === c.id).length})
          </button>
        ))}
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookmarkIcon size={20} />}
          title="Belum ada bookmark"
          description="Simpan tautan penting agar mudah ditemukan lagi."
        />
      ) : (
        <div className="grid grid-2">
          {filtered.map((b) => {
            const col = collection(b.collectionId);
            return (
              <article key={b.id} className="item-card">
                <div className="item-head">
                  <div>
                    <div className="row wrap" style={{ gap: 8 }}>
                      <h3 className="item-title">{b.title}</h3>
                      {b.isFavorite ? (
                        <Star size={15} fill="#f59e0b" color="#f59e0b" />
                      ) : null}
                    </div>
                    <div className="item-meta">
                      <Badge color={STATUS_COLOR[b.status]}>
                        {STATUS_LABEL[b.status] ?? titleCase(b.status)}
                      </Badge>
                      {col ? <Badge color={col.color}>{col.name}</Badge> : null}
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noreferrer"
                        className="row"
                        style={{ gap: 4, color: "var(--primary)" }}
                      >
                        {b.url.replace(/^https?:\/\//, "").slice(0, 42)}
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                  <div className="item-actions">
                    <button
                      className="icon-btn"
                      onClick={() => openEdit(b)}
                      aria-label="Edit bookmark"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-btn danger"
                      onClick={() => handleDelete(b)}
                      aria-label="Hapus bookmark"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {b.description ? (
                  <p className="item-body clamp-2">{b.description}</p>
                ) : null}
                {b.notes ? (
                  <p className="muted small mt-8">Catatan: {b.notes}</p>
                ) : null}

                <div className="row wrap mt-12" style={{ gap: 10 }}>
                  {b.rating ? (
                    <span className="stars" aria-label={`Rating ${b.rating} dari 5`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={13}
                          fill={i < (b.rating ?? 0) ? "#f59e0b" : "none"}
                          color="#f59e0b"
                        />
                      ))}
                    </span>
                  ) : null}
                  {b.tags && b.tags.length > 0 ? (
                    <div className="tag-list">
                      {b.tags.map((t) => (
                        <span key={t} className="tag">
                          #{t}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <span className="muted small">· {formatDate(b.createdAt)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Bookmark" : "Bookmark Baru"}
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
              {saving ? "Menyimpan..." : "Simpan Bookmark"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Judul" className="span-2">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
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
          <Field label="Koleksi">
            <Select
              value={form.collectionId}
              onChange={(e) =>
                setForm({ ...form, collectionId: e.target.value })
              }
            >
              <option value="">— Tanpa koleksi —</option>
              {colList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Rating (1-5)">
            <Select
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: e.target.value })}
            >
              <option value="">— Tanpa rating —</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {"★".repeat(n)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tags (pisahkan dengan koma)">
            <Input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="flutter, dokumentasi"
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
          <Field label="Catatan" className="span-2">
            <TextArea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
          <label className="row span-2" style={{ cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={form.isFavorite}
              onChange={(e) =>
                setForm({ ...form, isFavorite: e.target.checked })
              }
            />
            <span className="small">Tandai favorit</span>
          </label>
        </div>
      </Modal>

      <Modal
        open={colModalOpen}
        onClose={() => setColModalOpen(false)}
        title="Koleksi Bookmark"
      >
        <div className="stack">
          {colList.length === 0 ? (
            <p className="muted small">Belum ada koleksi.</p>
          ) : (
            colList.map((c) => (
              <div key={c.id} className="row-between">
                <div className="row" style={{ gap: 8 }}>
                  <span className="dot" style={{ background: c.color }} />
                  <div>
                    <strong className="small">{c.name}</strong>
                    {c.description ? (
                      <div className="muted small">{c.description}</div>
                    ) : null}
                  </div>
                </div>
                <span className="muted small">
                  {list.filter((b) => b.collectionId === c.id).length} item
                </span>
              </div>
            ))
          )}
          <div className="divider" />
          <div className="form-grid">
            <Field label="Nama Koleksi">
              <Input
                value={colName}
                onChange={(e) => setColName(e.target.value)}
              />
            </Field>
            <Field label="Warna">
              <input
                type="color"
                className="input"
                style={{ padding: 4 }}
                value={colColor}
                onChange={(e) => setColColor(e.target.value)}
              />
            </Field>
            <Field label="Deskripsi" className="span-2">
              <Input
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
              />
            </Field>
          </div>
          <button className="btn btn-primary" onClick={addCollection}>
            <Plus size={16} /> Tambah Koleksi
          </button>
        </div>
      </Modal>
    </>
  );
}
