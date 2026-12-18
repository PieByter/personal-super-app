"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Code2,
  Pencil,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDateTime } from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type { JournalEntry, JournalTag } from "@/lib/types";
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

interface JournalForm {
  title: string;
  projectName: string;
  language: string;
  problem: string;
  rootCause: string;
  solution: string;
  conceptLearned: string;
  codeSnippet: string;
  isFavorite: boolean;
}

const EMPTY_FORM: JournalForm = {
  title: "",
  projectName: "",
  language: "",
  problem: "",
  rootCause: "",
  solution: "",
  conceptLearned: "",
  codeSnippet: "",
  isFavorite: false,
};

const LANGUAGES = [
  "",
  "TypeScript",
  "JavaScript",
  "Dart",
  "Kotlin",
  "Java",
  "PHP",
  "Python",
  "SQL",
  "Lainnya",
];

export default function JournalPage() {
  const { data, loading, error, reload } = useApi<JournalEntry[]>("/journal");
  const {
    data: tags,
    reload: reloadTags,
  } = useApi<JournalTag[]>("/journal/tags");

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [form, setForm] = useState<JournalForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [tagsOpen, setTagsOpen] = useState(false);
  const [tagName, setTagName] = useState("");
  const [tagColor, setTagColor] = useState("#6366f1");

  const entries = useMemo(() => {
    const list = data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((e) =>
      [e.title, e.projectName, e.language, e.problem, e.solution, e.conceptLearned]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q))
    );
  }, [data, search]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(entry: JournalEntry) {
    setEditing(entry);
    setForm({
      title: entry.title,
      projectName: entry.projectName ?? "",
      language: entry.language ?? "",
      problem: entry.problem ?? "",
      rootCause: entry.rootCause ?? "",
      solution: entry.solution ?? "",
      conceptLearned: entry.conceptLearned ?? "",
      codeSnippet: entry.codeSnippet ?? "",
      isFavorite: entry.isFavorite,
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.title.trim()) {
      showToast("Judul wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const body = {
      title: form.title.trim(),
      projectName: form.projectName.trim() || null,
      language: form.language || null,
      problem: form.problem.trim() || null,
      rootCause: form.rootCause.trim() || null,
      solution: form.solution.trim() || null,
      conceptLearned: form.conceptLearned.trim() || null,
      codeSnippet: form.codeSnippet.trim() || null,
      isFavorite: form.isFavorite,
    };
    try {
      if (editing) {
        await apiPut(`/journal?id=${editing.id}`, body);
        showToast("Entri journal diperbarui.");
      } else {
        await apiPost("/journal", body);
        showToast("Entri journal ditambahkan.");
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry: JournalEntry) {
    if (!window.confirm(`Hapus entri "${entry.title}"?`)) return;
    try {
      await apiDelete(`/journal?id=${entry.id}`);
      showToast("Entri dihapus.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  async function handleAddTag() {
    if (!tagName.trim()) return;
    try {
      await apiPost("/journal/tags", { name: tagName.trim(), color: tagColor });
      setTagName("");
      showToast("Tag ditambahkan.");
      await reloadTags();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  async function handleDeleteTag(tag: JournalTag) {
    try {
      await apiDelete(`/journal/tags?id=${tag.id}`);
      await reloadTags();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Developer Journal"
        subtitle="Basis data masalah–solusi dan catatan belajar."
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => setTagsOpen(true)}>
              <Tag size={16} /> Tags
            </button>
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Entri Baru
            </button>
          </>
        }
      />

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Cari judul, proyek, teknologi, solusi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="muted small">
          {(data ?? []).length} entri tersimpan
        </span>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={20} />}
          title="Belum ada entri journal"
          description="Catat masalah yang kamu temui dan solusinya agar mudah diingat."
          action={
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Tulis Entri Pertama
            </button>
          }
        />
      ) : (
        <div className="stack">
          {entries.map((entry) => (
            <article key={entry.id} className="item-card">
              <div className="item-head">
                <div>
                  <div className="row wrap" style={{ gap: 8 }}>
                    <h3 className="item-title">{entry.title}</h3>
                    {entry.isFavorite ? (
                      <Star size={15} fill="#f59e0b" color="#f59e0b" />
                    ) : null}
                  </div>
                  <div className="item-meta">
                    {entry.projectName ? (
                      <Badge color="#6366f1">{entry.projectName}</Badge>
                    ) : null}
                    {entry.language ? (
                      <Badge color="#14b8a6">
                        <Code2 size={12} /> {entry.language}
                      </Badge>
                    ) : null}
                    <span>{formatDateTime(entry.createdAt)}</span>
                  </div>
                </div>
                <div className="item-actions">
                  <button
                    className="icon-btn"
                    onClick={() => openEdit(entry)}
                    aria-label="Edit entri"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => handleDelete(entry)}
                    aria-label="Hapus entri"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {entry.problem ? (
                <div className="item-body">
                  <strong style={{ color: "var(--text)" }}>Masalah: </strong>
                  <span className="clamp-2">{entry.problem}</span>
                </div>
              ) : null}
              {entry.solution ? (
                <div className="item-body">
                  <strong style={{ color: "var(--text)" }}>Solusi: </strong>
                  <span className="clamp-2">{entry.solution}</span>
                </div>
              ) : null}
              {entry.codeSnippet ? (
                <pre className="code-block mt-12">{entry.codeSnippet}</pre>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Entri Journal" : "Entri Journal Baru"}
        subtitle="Catat masalah, akar penyebab, dan solusinya."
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
              {saving ? "Menyimpan..." : "Simpan Entri"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Judul" className="span-2">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Fix CORS error di Flutter Web"
            />
          </Field>
          <Field label="Proyek">
            <Input
              value={form.projectName}
              onChange={(e) => setForm({ ...form, projectName: e.target.value })}
              placeholder="Nama proyek"
            />
          </Field>
          <Field label="Bahasa / Teknologi">
            <Select
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang || "— Pilih —"}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Masalah" className="span-2">
            <TextArea
              value={form.problem}
              onChange={(e) => setForm({ ...form, problem: e.target.value })}
              placeholder="Apa masalahnya?"
            />
          </Field>
          <Field label="Akar Penyebab" className="span-2">
            <TextArea
              value={form.rootCause}
              onChange={(e) => setForm({ ...form, rootCause: e.target.value })}
              placeholder="Kenapa masalah itu terjadi?"
            />
          </Field>
          <Field label="Solusi" className="span-2">
            <TextArea
              value={form.solution}
              onChange={(e) => setForm({ ...form, solution: e.target.value })}
              placeholder="Bagaimana cara mengatasinya?"
            />
          </Field>
          <Field label="Konsep yang Dipelajari" className="span-2">
            <TextArea
              value={form.conceptLearned}
              onChange={(e) =>
                setForm({ ...form, conceptLearned: e.target.value })
              }
              placeholder="Pelajaran penting dari kasus ini"
            />
          </Field>
          <Field label="Code Snippet" className="span-2">
            <TextArea
              className="mono"
              value={form.codeSnippet}
              onChange={(e) =>
                setForm({ ...form, codeSnippet: e.target.value })
              }
              placeholder="Potongan kode (opsional)"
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
            <span className="small">Tandai sebagai favorit</span>
          </label>
        </div>
      </Modal>

      <Modal
        open={tagsOpen}
        onClose={() => setTagsOpen(false)}
        title="Tag Journal"
        subtitle="Kelola label untuk mengelompokkan entri."
      >
        <div className="stack">
          {(tags ?? []).length === 0 ? (
            <p className="muted small">Belum ada tag.</p>
          ) : (
            (tags ?? []).map((tag) => (
              <div key={tag.id} className="row-between">
                <Badge color={tag.color}>{tag.name}</Badge>
                <button
                  className="icon-btn danger"
                  onClick={() => handleDeleteTag(tag)}
                  aria-label={`Hapus tag ${tag.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
          <div className="divider" />
          <div className="form-grid">
            <Field label="Nama Tag">
              <Input
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                placeholder="mis. flutter"
              />
            </Field>
            <Field label="Warna">
              <input
                type="color"
                className="input"
                style={{ padding: 4 }}
                value={tagColor}
                onChange={(e) => setTagColor(e.target.value)}
              />
            </Field>
          </div>
          <button className="btn btn-primary" onClick={handleAddTag}>
            <Plus size={16} /> Tambah Tag
          </button>
        </div>
      </Modal>
    </>
  );
}
