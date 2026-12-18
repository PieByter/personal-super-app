"use client";

import { useMemo, useState } from "react";
import { Package, Pencil, Plus, Search, Tags, Trash2 } from "lucide-react";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import {
  daysUntil,
  formatCurrency,
  formatDate,
  titleCase,
} from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type { InventoryCategory, InventoryItem } from "@/lib/types";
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

const CONDITIONS = ["excellent", "good", "fair", "poor", "broken"];
const CONDITION_COLOR: Record<string, string> = {
  excellent: "#10b981",
  good: "#3b82f6",
  fair: "#f59e0b",
  poor: "#f97316",
  broken: "#ef4444",
};

interface ItemForm {
  name: string;
  brand: string;
  model: string;
  serialNumber: string;
  categoryId: string;
  condition: string;
  location: string;
  purchaseDate: string;
  purchasePrice: string;
  currentValue: string;
  warrantyExpiry: string;
  tags: string;
  description: string;
}

const EMPTY: ItemForm = {
  name: "",
  brand: "",
  model: "",
  serialNumber: "",
  categoryId: "",
  condition: "good",
  location: "",
  purchaseDate: "",
  purchasePrice: "",
  currentValue: "",
  warrantyExpiry: "",
  tags: "",
  description: "",
};

export default function InventoryPage() {
  const { data, loading, error, reload } = useApi<InventoryItem[]>(
    "/inventory"
  );
  const {
    data: categories,
    reload: reloadCategories,
  } = useApi<InventoryCategory[]>("/inventory/categories");

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState<ItemForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const [catOpen, setCatOpen] = useState(false);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  const items = data ?? [];
  const catList = categories ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (catFilter !== "all" && i.categoryId !== catFilter) return false;
      if (!q) return true;
      return [i.name, i.brand, i.model, i.location, i.serialNumber]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q));
    });
  }, [items, search, catFilter]);

  const summary = useMemo(() => {
    const purchase = items.reduce((s, i) => s + (Number(i.purchasePrice) || 0), 0);
    const current = items.reduce((s, i) => s + (Number(i.currentValue) || 0), 0);
    const expiringSoon = items.filter((i) => {
      const d = daysUntil(i.warrantyExpiry);
      return d !== null && d >= 0 && d <= 30;
    }).length;
    return { purchase, current, expiringSoon };
  }, [items]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  }

  function openEdit(item: InventoryItem) {
    setEditing(item);
    setForm({
      name: item.name,
      brand: item.brand ?? "",
      model: item.model ?? "",
      serialNumber: item.serialNumber ?? "",
      categoryId: item.categoryId ?? "",
      condition: item.condition,
      location: item.location ?? "",
      purchaseDate: item.purchaseDate?.slice(0, 10) ?? "",
      purchasePrice: item.purchasePrice ?? "",
      currentValue: item.currentValue ?? "",
      warrantyExpiry: item.warrantyExpiry?.slice(0, 10) ?? "",
      tags: (item.tags ?? []).join(", "),
      description: item.description ?? "",
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      showToast("Nama barang wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const tags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const body = {
      name: form.name.trim(),
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      serialNumber: form.serialNumber.trim() || null,
      categoryId: form.categoryId || null,
      condition: form.condition,
      location: form.location.trim() || null,
      purchaseDate: form.purchaseDate || null,
      purchasePrice: form.purchasePrice.trim() || null,
      currentValue: form.currentValue.trim() || null,
      warrantyExpiry: form.warrantyExpiry || null,
      tags: tags.length ? tags : null,
      description: form.description.trim() || null,
      photoUrls: editing?.photoUrls ?? null,
      isActive: true,
    };
    try {
      if (editing) {
        await apiPut(`/inventory?id=${editing.id}`, body);
        showToast("Barang diperbarui.");
      } else {
        await apiPost("/inventory", body);
        showToast("Barang ditambahkan.");
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: InventoryItem) {
    if (!window.confirm(`Hapus barang "${item.name}"?`)) return;
    try {
      await apiDelete(`/inventory?id=${item.id}`);
      showToast("Barang dihapus.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  async function addCategory() {
    if (!catName.trim()) return;
    try {
      await apiPost("/inventory/categories", {
        name: catName.trim(),
        description: catDesc.trim() || null,
        icon: null,
      });
      setCatName("");
      setCatDesc("");
      showToast("Kategori ditambahkan.");
      await reloadCategories();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  const categoryName = (id: string | null) =>
    catList.find((c) => c.id === id)?.name ?? null;

  return (
    <>
      <PageHeader
        title="Personal Inventory"
        subtitle="Catat barang pribadi, nilai, lokasi, dan masa garansi."
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => setCatOpen(true)}>
              <Tags size={16} /> Kategori
            </button>
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Barang Baru
            </button>
          </>
        }
      />

      <div className="grid grid-3 mb-24">
        <div className="card card-pad">
          <div className="stat-label">Total Barang</div>
          <div className="stat-value mt-4" style={{ color: "#14b8a6", fontSize: "1.5rem" }}>
            {items.length}
          </div>
          <div className="stat-foot mt-4">{catList.length} kategori</div>
        </div>
        <div className="card card-pad">
          <div className="stat-label">Nilai Pembelian</div>
          <div className="stat-value mt-4" style={{ fontSize: "1.25rem" }}>
            {formatCurrency(summary.purchase)}
          </div>
          <div className="stat-foot mt-4">
            Nilai sekarang {formatCurrency(summary.current)}
          </div>
        </div>
        <div className="card card-pad">
          <div className="stat-label">Garansi Segera Habis (30 hari)</div>
          <div className="stat-value mt-4" style={{ color: "#f59e0b", fontSize: "1.5rem" }}>
            {summary.expiringSoon}
          </div>
          <div className="stat-foot mt-4">Barang yang perlu diperhatikan</div>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Cari nama, merek, lokasi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="chips mb-16">
        <button
          className={`chip ${catFilter === "all" ? "active" : ""}`}
          onClick={() => setCatFilter("all")}
        >
          Semua ({items.length})
        </button>
        {catList.map((c) => (
          <button
            key={c.id}
            className={`chip ${catFilter === c.id ? "active" : ""}`}
            onClick={() => setCatFilter(c.id)}
          >
            {c.name} ({items.filter((i) => i.categoryId === c.id).length})
          </button>
        ))}
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Package size={20} />}
          title="Belum ada barang"
          description="Tambahkan barang pertama atau ubah filter."
        />
      ) : (
        <div className="grid grid-2">
          {filtered.map((item) => {
            const warrantyDays = daysUntil(item.warrantyExpiry);
            return (
              <article key={item.id} className="item-card">
                <div className="item-head">
                  <div>
                    <div className="row wrap" style={{ gap: 8 }}>
                      <h3 className="item-title">{item.name}</h3>
                      <Badge color={CONDITION_COLOR[item.condition]}>
                        {titleCase(item.condition)}
                      </Badge>
                    </div>
                    <div className="item-meta">
                      {item.brand ? <span>{item.brand}</span> : null}
                      {item.model ? <span>· {item.model}</span> : null}
                      {categoryName(item.categoryId) ? (
                        <Badge color="#14b8a6">
                          {categoryName(item.categoryId)}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="item-actions">
                    <button
                      className="icon-btn"
                      onClick={() => openEdit(item)}
                      aria-label="Edit barang"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-btn danger"
                      onClick={() => handleDelete(item)}
                      aria-label="Hapus barang"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {item.description ? (
                  <p className="item-body clamp-2">{item.description}</p>
                ) : null}

                <div className="grid grid-2 mt-12" style={{ gap: 10 }}>
                  <div>
                    <div className="muted small">Harga beli</div>
                    <strong className="small">
                      {formatCurrency(item.purchasePrice)}
                    </strong>
                  </div>
                  <div>
                    <div className="muted small">Nilai sekarang</div>
                    <strong className="small">
                      {formatCurrency(item.currentValue)}
                    </strong>
                  </div>
                </div>

                <div className="row wrap mt-12" style={{ gap: 8 }}>
                  {item.location ? <Badge>{item.location}</Badge> : null}
                  {item.purchaseDate ? (
                    <Badge>Beli {formatDate(item.purchaseDate)}</Badge>
                  ) : null}
                  {item.warrantyExpiry ? (
                    <Badge
                      color={
                        warrantyDays !== null && warrantyDays <= 30
                          ? "#f59e0b"
                          : undefined
                      }
                    >
                      Garansi s/d {formatDate(item.warrantyExpiry)}
                    </Badge>
                  ) : null}
                </div>
                {item.tags && item.tags.length > 0 ? (
                  <div className="tag-list mt-12">
                    {item.tags.map((t) => (
                      <span key={t} className="tag">
                        #{t}
                      </span>
                    ))}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Barang" : "Barang Baru"}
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
              {saving ? "Menyimpan..." : "Simpan Barang"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Nama Barang" className="span-2">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Kategori">
            <Select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">— Tanpa kategori —</option>
              {catList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Kondisi">
            <Select
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {titleCase(c)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Merek">
            <Input
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
          </Field>
          <Field label="Model">
            <Input
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
            />
          </Field>
          <Field label="Serial Number">
            <Input
              value={form.serialNumber}
              onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
            />
          </Field>
          <Field label="Lokasi">
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Meja Kerja / Kamar"
            />
          </Field>
          <Field label="Tanggal Beli">
            <Input
              type="date"
              value={form.purchaseDate}
              onChange={(e) =>
                setForm({ ...form, purchaseDate: e.target.value })
              }
            />
          </Field>
          <Field label="Harga Beli (IDR)">
            <Input
              type="number"
              value={form.purchasePrice}
              onChange={(e) =>
                setForm({ ...form, purchasePrice: e.target.value })
              }
            />
          </Field>
          <Field label="Nilai Sekarang (IDR)">
            <Input
              type="number"
              value={form.currentValue}
              onChange={(e) =>
                setForm({ ...form, currentValue: e.target.value })
              }
            />
          </Field>
          <Field label="Garansi Berakhir">
            <Input
              type="date"
              value={form.warrantyExpiry}
              onChange={(e) =>
                setForm({ ...form, warrantyExpiry: e.target.value })
              }
            />
          </Field>
          <Field label="Tags (pisahkan dengan koma)">
            <Input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="laptop, kerja"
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
        </div>
      </Modal>

      <Modal
        open={catOpen}
        onClose={() => setCatOpen(false)}
        title="Kategori Inventory"
      >
        <div className="stack">
          {catList.length === 0 ? (
            <p className="muted small">Belum ada kategori.</p>
          ) : (
            catList.map((c) => (
              <div key={c.id} className="row-between">
                <div>
                  <strong className="small">{c.name}</strong>
                  {c.description ? (
                    <span className="muted small"> · {c.description}</span>
                  ) : null}
                </div>
                <span className="muted small">
                  {items.filter((i) => i.categoryId === c.id).length} barang
                </span>
              </div>
            ))
          )}
          <div className="divider" />
          <div className="form-grid">
            <Field label="Nama Kategori">
              <Input
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Elektronik"
              />
            </Field>
            <Field label="Deskripsi">
              <Input
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
            </Field>
          </div>
          <button className="btn btn-primary" onClick={addCategory}>
            <Plus size={16} /> Tambah Kategori
          </button>
        </div>
      </Modal>
    </>
  );
}
