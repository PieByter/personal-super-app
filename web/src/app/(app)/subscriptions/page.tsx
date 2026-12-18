"use client";

import { useMemo, useState } from "react";
import {
  CreditCard,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
} from "lucide-react";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import {
  daysUntil,
  formatCurrency,
  formatDate,
  todayStr,
  titleCase,
} from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type { Subscription, SubscriptionPayment } from "@/lib/types";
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

const CYCLES = ["weekly", "monthly", "quarterly", "yearly", "lifetime"];
const CYCLE_LABEL: Record<string, string> = {
  weekly: "Mingguan",
  monthly: "Bulanan",
  quarterly: "Triwulan",
  yearly: "Tahunan",
  lifetime: "Selamanya",
};

interface SubForm {
  name: string;
  provider: string;
  category: string;
  description: string;
  amount: string;
  currency: string;
  billingCycle: string;
  nextRenewalDate: string;
  startDate: string;
  paymentMethod: string;
  reminderDays: string;
  isActive: boolean;
}

const EMPTY: SubForm = {
  name: "",
  provider: "",
  category: "",
  description: "",
  amount: "",
  currency: "IDR",
  billingCycle: "monthly",
  nextRenewalDate: "",
  startDate: "",
  paymentMethod: "",
  reminderDays: "3",
  isActive: true,
};

export default function SubscriptionsPage() {
  const { data, loading, error, reload } = useApi<Subscription[]>(
    "/subscriptions"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [form, setForm] = useState<SubForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const [paymentsFor, setPaymentsFor] = useState<Subscription | null>(null);
  const {
    data: payments,
    loading: paymentsLoading,
    reload: reloadPayments,
  } = useApi<SubscriptionPayment[]>(
    paymentsFor ? `/subscriptions/payments?subscriptionId=${paymentsFor.id}` : null
  );
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    paymentDate: todayStr(),
    notes: "",
  });
  const [savingPayment, setSavingPayment] = useState(false);

  const list = data ?? [];

  const summary = useMemo(() => {
    const active = list.filter((s) => s.isActive);
    const monthly = active
      .filter((s) => s.billingCycle === "monthly")
      .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    const upcoming = active
      .filter((s) => s.nextRenewalDate)
      .map((s) => ({ ...s, days: daysUntil(s.nextRenewalDate) ?? 9999 }))
      .sort((a, b) => a.days - b.days)[0];
    const normalized = active.reduce((sum, s) => {
      const amt = Number(s.amount) || 0;
      switch (s.billingCycle) {
        case "weekly":
          return sum + amt * 4.33;
        case "monthly":
          return sum + amt;
        case "quarterly":
          return sum + amt / 3;
        case "yearly":
          return sum + amt / 12;
        default:
          return sum;
      }
    }, 0);
    return { activeCount: active.length, total: list.length, monthly, upcoming, normalized };
  }, [list]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  }

  function openEdit(s: Subscription) {
    setEditing(s);
    setForm({
      name: s.name,
      provider: s.provider ?? "",
      category: s.category ?? "",
      description: s.description ?? "",
      amount: s.amount,
      currency: s.currency || "IDR",
      billingCycle: s.billingCycle,
      nextRenewalDate: s.nextRenewalDate?.slice(0, 10) ?? "",
      startDate: s.startDate?.slice(0, 10) ?? "",
      paymentMethod: s.paymentMethod ?? "",
      reminderDays: s.reminderDays?.toString() ?? "3",
      isActive: s.isActive,
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim() || !form.amount.trim()) {
      showToast("Nama dan jumlah wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const body = {
      name: form.name.trim(),
      provider: form.provider.trim() || null,
      category: form.category.trim() || null,
      description: form.description.trim() || null,
      amount: form.amount.trim(),
      currency: form.currency,
      billingCycle: form.billingCycle,
      nextRenewalDate: form.nextRenewalDate || null,
      startDate: form.startDate || null,
      paymentMethod: form.paymentMethod.trim() || null,
      reminderDays: form.reminderDays ? Number(form.reminderDays) : null,
      isActive: form.isActive,
    };
    try {
      if (editing) {
        await apiPut(`/subscriptions?id=${editing.id}`, body);
        showToast("Langganan diperbarui.");
      } else {
        await apiPost("/subscriptions", body);
        showToast("Langganan ditambahkan.");
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(s: Subscription) {
    if (!window.confirm(`Hapus langganan "${s.name}"?`)) return;
    try {
      await apiDelete(`/subscriptions?id=${s.id}`);
      showToast("Langganan dihapus.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  function openPayments(s: Subscription) {
    setPaymentsFor(s);
    setPaymentForm({ amount: s.amount, paymentDate: todayStr(), notes: "" });
  }

  async function addPayment() {
    if (!paymentsFor || !paymentForm.amount.trim()) return;
    setSavingPayment(true);
    try {
      await apiPost("/subscriptions/payments", {
        subscriptionId: paymentsFor.id,
        amount: paymentForm.amount.trim(),
        paymentDate: paymentForm.paymentDate || todayStr(),
        notes: paymentForm.notes.trim() || null,
      });
      setPaymentForm({ amount: paymentsFor.amount, paymentDate: todayStr(), notes: "" });
      showToast("Pembayaran dicatat.");
      await reloadPayments();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSavingPayment(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Subscription Tracker"
        subtitle="Kelola biaya berulang dan jadwal perpanjangan."
        actions={
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Langganan Baru
          </button>
        }
      />

      <div className="grid grid-3 mb-24">
        <div className="card card-pad">
          <div className="stat-label">Biaya Bulanan Aktif</div>
          <div className="stat-value mt-4" style={{ color: "#ec4899", fontSize: "1.5rem" }}>
            {formatCurrency(summary.monthly)}
          </div>
          <div className="stat-foot mt-4">
            Estimasi total semua siklus {formatCurrency(summary.normalized)}/bulan
          </div>
        </div>
        <div className="card card-pad">
          <div className="stat-label">Langganan Aktif</div>
          <div className="stat-value mt-4" style={{ color: "#10b981", fontSize: "1.5rem" }}>
            {summary.activeCount}/{summary.total}
          </div>
          <div className="stat-foot mt-4">Aktif dari total langganan</div>
        </div>
        <div className="card card-pad">
          <div className="stat-label">Perpanjangan Terdekat</div>
          <div style={{ fontWeight: 700, fontSize: "1.05rem" }} className="mt-4">
            {summary.upcoming ? summary.upcoming.name : "—"}
          </div>
          <div className="stat-foot mt-4">
            {summary.upcoming
              ? summary.upcoming.days <= 0
                ? "Hari ini"
                : `${summary.upcoming.days} hari lagi (${formatDate(summary.upcoming.nextRenewalDate)})`
              : "Tidak ada jadwal perpanjangan"}
          </div>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<CreditCard size={20} />}
          title="Belum ada langganan"
          description="Tambahkan langganan untuk mulai melacak biaya berulang."
        />
      ) : (
        <div className="grid grid-2">
          {list.map((s) => {
            const days = daysUntil(s.nextRenewalDate);
            const urgent = days !== null && days <= 3;
            return (
              <article
                key={s.id}
                className="item-card"
                style={{ opacity: s.isActive ? 1 : 0.65 }}
              >
                <div className="item-head">
                  <div>
                    <div className="row wrap" style={{ gap: 8 }}>
                      <h3 className="item-title">{s.name}</h3>
                      {s.isActive ? (
                        <Badge color="#10b981">Aktif</Badge>
                      ) : (
                        <Badge>Nonaktif</Badge>
                      )}
                    </div>
                    <div className="item-meta">
                      {s.provider ? <span>{s.provider}</span> : null}
                      {s.category ? (
                        <Badge color="#ec4899">{s.category}</Badge>
                      ) : null}
                      {s.paymentMethod ? <span>· {s.paymentMethod}</span> : null}
                    </div>
                  </div>
                  <div className="item-actions">
                    <button
                      className="icon-btn"
                      onClick={() => openPayments(s)}
                      aria-label="Riwayat pembayaran"
                      title="Riwayat pembayaran"
                    >
                      <ReceiptText size={16} />
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => openEdit(s)}
                      aria-label="Edit langganan"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-btn danger"
                      onClick={() => handleDelete(s)}
                      aria-label="Hapus langganan"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {s.description ? (
                  <p className="item-body clamp-2">{s.description}</p>
                ) : null}
                <div className="row-between mt-12">
                  <div>
                    <span style={{ fontWeight: 700, fontSize: "1.1rem" }}>
                      {formatCurrency(s.amount, s.currency)}
                    </span>
                    <span className="muted small">
                      {" "}
                      / {CYCLE_LABEL[s.billingCycle] ?? s.billingCycle}
                    </span>
                  </div>
                  {s.nextRenewalDate ? (
                    <Badge color={urgent ? "#ef4444" : undefined}>
                      {days === null
                        ? formatDate(s.nextRenewalDate)
                        : days <= 0
                          ? "Perpanjang hari ini"
                          : `${days} hari lagi`}
                    </Badge>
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
        title={editing ? "Edit Langganan" : "Langganan Baru"}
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
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Nama">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Provider">
            <Input
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
            />
          </Field>
          <Field label="Kategori">
            <Input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Hiburan / Produktivitas"
            />
          </Field>
          <Field label="Metode Pembayaran">
            <Input
              value={form.paymentMethod}
              onChange={(e) =>
                setForm({ ...form, paymentMethod: e.target.value })
              }
            />
          </Field>
          <Field label="Jumlah">
            <Input
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </Field>
          <Field label="Mata Uang">
            <Select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            >
              <option value="IDR">IDR</option>
              <option value="USD">USD</option>
              <option value="SGD">SGD</option>
            </Select>
          </Field>
          <Field label="Siklus Tagihan">
            <Select
              value={form.billingCycle}
              onChange={(e) =>
                setForm({ ...form, billingCycle: e.target.value })
              }
            >
              {CYCLES.map((c) => (
                <option key={c} value={c}>
                  {CYCLE_LABEL[c] ?? titleCase(c)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Pengingat (hari sebelum)">
            <Input
              type="number"
              value={form.reminderDays}
              onChange={(e) =>
                setForm({ ...form, reminderDays: e.target.value })
              }
            />
          </Field>
          <Field label="Perpanjangan Berikutnya">
            <Input
              type="date"
              value={form.nextRenewalDate}
              onChange={(e) =>
                setForm({ ...form, nextRenewalDate: e.target.value })
              }
            />
          </Field>
          <Field label="Tanggal Mulai">
            <Input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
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
          <label className="row span-2" style={{ cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) =>
                setForm({ ...form, isActive: e.target.checked })
              }
            />
            <span className="small">Langganan aktif</span>
          </label>
        </div>
      </Modal>

      <Modal
        open={paymentsFor !== null}
        onClose={() => setPaymentsFor(null)}
        title={`Riwayat Pembayaran — ${paymentsFor?.name ?? ""}`}
        wide
      >
        <div className="row wrap" style={{ gap: 8, alignItems: "flex-end" }}>
          <Field label="Jumlah" className="grow">
            <Input
              type="number"
              value={paymentForm.amount}
              onChange={(e) =>
                setPaymentForm({ ...paymentForm, amount: e.target.value })
              }
            />
          </Field>
          <Field label="Tanggal">
            <Input
              type="date"
              value={paymentForm.paymentDate}
              onChange={(e) =>
                setPaymentForm({ ...paymentForm, paymentDate: e.target.value })
              }
            />
          </Field>
          <Field label="Catatan" className="grow">
            <Input
              value={paymentForm.notes}
              onChange={(e) =>
                setPaymentForm({ ...paymentForm, notes: e.target.value })
              }
              placeholder="Opsional"
            />
          </Field>
          <button
            className="btn btn-primary"
            onClick={addPayment}
            disabled={savingPayment || !paymentForm.amount.trim()}
          >
            <Plus size={16} /> Catat
          </button>
        </div>
        <div className="divider" />
        {paymentsLoading ? (
          <Loading label="Memuat pembayaran..." />
        ) : (payments ?? []).length === 0 ? (
          <p className="muted small">Belum ada riwayat pembayaran.</p>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {(payments ?? []).map((p) => (
              <div
                key={p.id}
                className="row-between"
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                }}
              >
                <div>
                  <strong>{formatCurrency(p.amount, paymentsFor?.currency)}</strong>
                  {p.notes ? (
                    <span className="muted small"> · {p.notes}</span>
                  ) : null}
                </div>
                <span className="muted small">{formatDate(p.paymentDate)}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}
