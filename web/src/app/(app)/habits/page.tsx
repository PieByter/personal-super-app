"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calendar,
  Check,
  Code2,
  Droplets,
  Dumbbell,
  Flame,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { todayStr } from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type {
  DailyMetric,
  Habit,
  HabitLog,
  HabitStat,
} from "@/lib/types";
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

const HABIT_ICONS: Record<string, typeof ListChecks> = {
  water_drop: Droplets,
  fitness_center: Dumbbell,
  code: Code2,
  menu_book: BookOpen,
  event_note: Calendar,
};

function habitIcon(name: string | null) {
  return HABIT_ICONS[name ?? ""] ?? ListChecks;
}

interface HabitForm {
  name: string;
  description: string;
  frequency: string;
  targetValue: string;
  unit: string;
  reminderTime: string;
  color: string;
  isActive: boolean;
}

const EMPTY_HABIT: HabitForm = {
  name: "",
  description: "",
  frequency: "daily",
  targetValue: "1",
  unit: "",
  reminderTime: "",
  color: "#f59e0b",
  isActive: true,
};

interface MetricForm {
  sleepHours: string;
  studyHours: string;
  codingHours: string;
  deepWorkHours: string;
  exerciseMinutes: string;
  readingMinutes: string;
  screenTimeMinutes: string;
  mood: string;
  energyLevel: string;
  notes: string;
}

const EMPTY_METRIC: MetricForm = {
  sleepHours: "",
  studyHours: "",
  codingHours: "",
  deepWorkHours: "",
  exerciseMinutes: "",
  readingMinutes: "",
  screenTimeMinutes: "",
  mood: "",
  energyLevel: "",
  notes: "",
};

export default function HabitsPage() {
  const { data: habits, loading, error, reload: reloadHabits } =
    useApi<Habit[]>("/habits");
  const { data: logs, reload: reloadLogs } = useApi<HabitLog[]>("/habits/logs");
  const { data: stats, reload: reloadStats } =
    useApi<HabitStat[]>("/habits/stats");

  const [today] = useState(() => todayStr());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [form, setForm] = useState<HabitForm>(EMPTY_HABIT);
  const [saving, setSaving] = useState(false);

  const [metricDate, setMetricDate] = useState(today);
  const {
    data: metric,
    loading: metricLoading,
    reload: reloadMetric,
  } = useApi<DailyMetric | null>(`/habits/metrics?date=${metricDate}`);
  const [metricForm, setMetricForm] = useState<MetricForm>(EMPTY_METRIC);
  const [savingMetric, setSavingMetric] = useState(false);

  useEffect(() => {
    if (metricLoading) return;
    const m = metric;
    setMetricForm({
      sleepHours: m?.sleepHours ?? "",
      studyHours: m?.studyHours ?? "",
      codingHours: m?.codingHours ?? "",
      deepWorkHours: m?.deepWorkHours ?? "",
      exerciseMinutes: m?.exerciseMinutes?.toString() ?? "",
      readingMinutes: m?.readingMinutes?.toString() ?? "",
      screenTimeMinutes: m?.screenTimeMinutes?.toString() ?? "",
      mood: m?.mood?.toString() ?? "",
      energyLevel: m?.energyLevel?.toString() ?? "",
      notes: m?.notes ?? "",
    });
  }, [metric, metricLoading]);

  const habitList = habits ?? [];
  const logList = logs ?? [];
  const statList = stats ?? [];

  const todayByHabit = useMemo(() => {
    const set = new Set<string>();
    for (const log of logList) {
      if (log.logDate === today) set.add(log.habitId);
    }
    return set;
  }, [logList, today]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_HABIT);
    setModalOpen(true);
  }

  function openEdit(h: Habit) {
    setEditing(h);
    setForm({
      name: h.name,
      description: h.description ?? "",
      frequency: h.frequency,
      targetValue: h.targetValue ?? "",
      unit: h.unit ?? "",
      reminderTime: (h.reminderTime ?? "").slice(0, 5),
      color: h.color || "#f59e0b",
      isActive: h.isActive,
    });
    setModalOpen(true);
  }

  async function reloadAll() {
    await Promise.all([reloadHabits(), reloadLogs(), reloadStats()]);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      showToast("Nama habit wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const body = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      icon: editing?.icon ?? null,
      color: form.color,
      targetValue: form.targetValue.trim() || null,
      unit: form.unit.trim() || null,
      frequency: form.frequency,
      targetDays: editing?.targetDays ?? [1, 2, 3, 4, 5, 6, 7],
      reminderTime: form.reminderTime
        ? form.reminderTime.length === 5
          ? `${form.reminderTime}:00`
          : form.reminderTime
        : null,
      isActive: form.isActive,
    };
    try {
      if (editing) {
        await apiPut(`/habits?id=${editing.id}`, body);
        showToast("Habit diperbarui.");
      } else {
        await apiPost("/habits", body);
        showToast("Habit ditambahkan.");
      }
      setModalOpen(false);
      await reloadAll();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(h: Habit) {
    if (!window.confirm(`Hapus habit "${h.name}"?`)) return;
    try {
      await apiDelete(`/habits?id=${h.id}`);
      showToast("Habit dihapus.");
      await reloadAll();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  async function checkIn(h: Habit) {
    try {
      await apiPost("/habits/logs", {
        habitId: h.id,
        logDate: today,
        value: h.targetValue || "1",
        notes: null,
        mood: null,
      });
      showToast(`Check-in "${h.name}" berhasil!`);
      await Promise.all([reloadLogs(), reloadStats()]);
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  async function saveMetric() {
    setSavingMetric(true);
    const intOrNull = (v: string) => (v.trim() === "" ? null : Number(v));
    const strOrNull = (v: string) => (v.trim() === "" ? null : v.trim());
    const body = {
      metricDate,
      sleepHours: strOrNull(metricForm.sleepHours),
      studyHours: strOrNull(metricForm.studyHours),
      codingHours: strOrNull(metricForm.codingHours),
      deepWorkHours: strOrNull(metricForm.deepWorkHours),
      exerciseMinutes: intOrNull(metricForm.exerciseMinutes),
      readingMinutes: intOrNull(metricForm.readingMinutes),
      screenTimeMinutes: intOrNull(metricForm.screenTimeMinutes),
      mood: intOrNull(metricForm.mood),
      energyLevel: intOrNull(metricForm.energyLevel),
      notes: strOrNull(metricForm.notes),
    };
    try {
      if (metric) {
        await apiPut(`/habits/metrics?id=${metric.id}`, body);
      } else {
        await apiPost("/habits/metrics", body);
      }
      showToast("Daily metrics disimpan.");
      await reloadMetric();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSavingMetric(false);
    }
  }

  function last90Dates(): string[] {
    const out: string[] = [];
    for (let i = 89; i >= 0; i--) out.push(todayStr(-i));
    return out;
  }

  const heatDates = last90Dates();

  return (
    <>
      <PageHeader
        title="Habit Tracker"
        subtitle="Bangun kebiasaan konsisten dan pantau metrik harianmu."
        actions={
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Habit Baru
          </button>
        }
      />

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : habitList.length === 0 ? (
        <EmptyState
          icon={<ListChecks size={20} />}
          title="Belum ada habit"
          description="Tambahkan kebiasaan yang ingin kamu bangun."
        />
      ) : (
        <div className="grid grid-3">
          {habitList.map((h) => {
            const Icon = habitIcon(h.icon);
            const checked = todayByHabit.has(h.id);
            return (
              <div key={h.id} className="item-card">
                <div className="item-head">
                  <div className="row" style={{ gap: 10 }}>
                    <span
                      className="module-icon"
                      style={{ background: `${h.color}22`, color: h.color }}
                    >
                      <Icon size={19} />
                    </span>
                    <div>
                      <h3 className="item-title" style={{ fontSize: "0.94rem" }}>
                        {h.name}
                      </h3>
                      <div className="item-meta">
                        <Badge color={h.color}>{h.frequency}</Badge>
                        {h.reminderTime ? (
                          <span>{h.reminderTime.slice(0, 5)}</span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="item-actions">
                    <button
                      className="icon-btn"
                      onClick={() => openEdit(h)}
                      aria-label="Edit habit"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="icon-btn danger"
                      onClick={() => handleDelete(h)}
                      aria-label="Hapus habit"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                {h.description ? (
                  <p className="item-body clamp-2">{h.description}</p>
                ) : null}
                <div className="muted small mt-8">
                  Target: {h.targetValue ?? "1"} {h.unit ?? ""}
                </div>
                <button
                  className={checked ? "btn btn-secondary btn-sm mt-12" : "btn btn-primary btn-sm mt-12"}
                  style={{ width: "100%" }}
                  onClick={() => checkIn(h)}
                  disabled={checked}
                >
                  {checked ? (
                    <>
                      <Check size={15} /> Sudah check-in hari ini
                    </>
                  ) : (
                    "Check-in Hari Ini"
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="section">
        <div className="section-head">
          <h2>Streak & 90 Hari Terakhir</h2>
        </div>
        {statList.length === 0 ? (
          <p className="muted">Belum ada data streak.</p>
        ) : (
          <div className="grid grid-2">
            {statList.map((stat) => {
              const habit = habitList.find((h) => h.id === stat.id);
              const color = habit?.color || "#f59e0b";
              const logged = new Set(stat.last90Days);
              return (
                <div key={stat.id} className="card card-pad">
                  <div className="row-between mb-12">
                    <strong>{stat.name}</strong>
                    <Badge color="#f59e0b">
                      <Flame size={12} /> {stat.currentStreak} hari
                    </Badge>
                  </div>
                  <div className="row wrap mb-16" style={{ gap: 18 }}>
                    <div>
                      <div className="muted small">Streak terpanjang</div>
                      <strong>{stat.longestStreak} hari</strong>
                    </div>
                    <div>
                      <div className="muted small">Total check-in (90 hari)</div>
                      <strong>{stat.totalLogs}</strong>
                    </div>
                  </div>
                  <div className="heatmap" style={{ ["--heat-color" as string]: color }}>
                    {heatDates.map((d) => (
                      <span
                        key={d}
                        className={`heat-cell ${logged.has(d) ? "on" : ""}`}
                        title={d}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card card-pad section">
        <div className="section-head">
          <h2>Daily Metrics</h2>
          <Input
            type="date"
            value={metricDate}
            max={today}
            onChange={(e) => setMetricDate(e.target.value || today)}
            style={{ width: 170 }}
          />
        </div>
        {metricLoading ? (
          <Loading label="Memuat metrik..." />
        ) : (
          <>
            <div className="form-grid">
              <Field label="Tidur (jam)">
                <Input
                  type="number"
                  step="0.1"
                  value={metricForm.sleepHours}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, sleepHours: e.target.value })
                  }
                />
              </Field>
              <Field label="Belajar (jam)">
                <Input
                  type="number"
                  step="0.1"
                  value={metricForm.studyHours}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, studyHours: e.target.value })
                  }
                />
              </Field>
              <Field label="Coding (jam)">
                <Input
                  type="number"
                  step="0.1"
                  value={metricForm.codingHours}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, codingHours: e.target.value })
                  }
                />
              </Field>
              <Field label="Deep Work (jam)">
                <Input
                  type="number"
                  step="0.1"
                  value={metricForm.deepWorkHours}
                  onChange={(e) =>
                    setMetricForm({
                      ...metricForm,
                      deepWorkHours: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Olahraga (menit)">
                <Input
                  type="number"
                  value={metricForm.exerciseMinutes}
                  onChange={(e) =>
                    setMetricForm({
                      ...metricForm,
                      exerciseMinutes: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Membaca (menit)">
                <Input
                  type="number"
                  value={metricForm.readingMinutes}
                  onChange={(e) =>
                    setMetricForm({
                      ...metricForm,
                      readingMinutes: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Screen Time (menit)">
                <Input
                  type="number"
                  value={metricForm.screenTimeMinutes}
                  onChange={(e) =>
                    setMetricForm({
                      ...metricForm,
                      screenTimeMinutes: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Mood (1-10)">
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={metricForm.mood}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, mood: e.target.value })
                  }
                />
              </Field>
              <Field label="Energi (1-10)">
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={metricForm.energyLevel}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, energyLevel: e.target.value })
                  }
                />
              </Field>
              <Field label="Catatan" className="span-2">
                <TextArea
                  value={metricForm.notes}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, notes: e.target.value })
                  }
                />
              </Field>
            </div>
            <div className="row mt-16">
              <button
                className="btn btn-primary"
                onClick={saveMetric}
                disabled={savingMetric}
              >
                {savingMetric ? "Menyimpan..." : "Simpan Metrics"}
              </button>
              {metric ? (
                <span className="muted small">Data tanggal ini sudah tersimpan.</span>
              ) : (
                <span className="muted small">Belum ada data untuk tanggal ini.</span>
              )}
            </div>
          </>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Habit" : "Habit Baru"}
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
              {saving ? "Menyimpan..." : "Simpan Habit"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Nama Habit" className="span-2">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Minum Air 8 Gelas"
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
          <Field label="Frekuensi">
            <Select
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            >
              <option value="daily">Harian</option>
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
            </Select>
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
          <Field label="Target">
            <Input
              value={form.targetValue}
              onChange={(e) =>
                setForm({ ...form, targetValue: e.target.value })
              }
              placeholder="8"
            />
          </Field>
          <Field label="Satuan">
            <Input
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              placeholder="gelas"
            />
          </Field>
          <Field label="Pengingat (jam)">
            <Input
              type="time"
              value={form.reminderTime}
              onChange={(e) =>
                setForm({ ...form, reminderTime: e.target.value })
              }
            />
          </Field>
          <label className="row" style={{ cursor: "pointer", alignSelf: "end", paddingBottom: 8 }}>
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) =>
                setForm({ ...form, isActive: e.target.checked })
              }
            />
            <span className="small">Habit aktif</span>
          </label>
        </div>
      </Modal>
    </>
  );
}
