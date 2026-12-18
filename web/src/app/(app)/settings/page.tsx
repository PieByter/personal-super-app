"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  FileJson,
  LogOut,
  Moon,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { clearSession, isDemoMode } from "@/lib/auth";
import { resetDemoDb } from "@/lib/demo-backend";
import { useApi } from "@/lib/hooks";
import { errorMessage, showToast } from "@/lib/toast";
import { initials } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
} from "@/components/ui";

const TIMEZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Singapore",
  "Asia/Tokyo",
  "UTC",
  "America/New_York",
];

const CURRENCIES = ["IDR", "USD", "SGD", "MYR", "EUR"];

export default function SettingsPage() {
  const router = useRouter();
  const { data: profile, loading, error, reload } = useApi<Profile>("/profile");
  const [fullName, setFullName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [currency, setCurrency] = useState("IDR");
  const [saving, setSaving] = useState(false);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    setDemo(isDemoMode());
  }, []);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName ?? "");
    setTimezone(profile.timezone || "Asia/Jakarta");
    setCurrency(profile.currency || "IDR");
  }, [profile]);

  async function saveProfile() {
    if (!fullName.trim()) {
      showToast("Nama lengkap wajib diisi.", "error");
      return;
    }
    setSaving(true);
    try {
      await apiPut("/profile", {
        fullName: fullName.trim(),
        timezone,
        currency,
        avatarUrl: profile?.avatarUrl ?? null,
      });
      showToast("Profil diperbarui.");
      await reload();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function downloadExport(format: "json" | "csv") {
    try {
      const data = await apiGet<unknown>(`/export?format=${format}`);
      const text =
        typeof data === "string" ? data : JSON.stringify(data, null, 2);
      const blob = new Blob([text], {
        type: format === "csv" ? "text/csv;charset=utf-8" : "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `personal-super-app-export.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Export ${format.toUpperCase()} berhasil diunduh.`);
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  function resetDemo() {
    if (
      !window.confirm(
        "Reset data demo? Semua perubahan yang kamu buat di mode demo akan hilang dan diganti data contoh awal."
      )
    ) {
      return;
    }
    resetDemoDb();
    showToast("Data demo direset.");
    window.location.reload();
  }

  async function signOut() {
    if (!isDemoMode()) {
      try {
        await apiPost("/auth/logout", {});
      } catch {
        /* tetap keluar */
      }
    }
    clearSession();
    router.replace("/");
  }

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Profil, tampilan, ekspor data, dan mode demo."
      />

      <div className="grid grid-2">
        <div className="card card-pad">
          <h2 style={{ fontSize: "1rem" }} className="mb-16">
            Profil
          </h2>
          <div className="row mb-16" style={{ gap: 12 }}>
            <div className="avatar" style={{ width: 52, height: 52, fontSize: "1rem" }}>
              {profile?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatarUrl} alt={fullName} />
              ) : (
                initials(profile?.fullName, profile?.email)
              )}
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>{profile?.fullName || "—"}</div>
              <div className="muted small">{profile?.email}</div>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Nama Lengkap" className="span-2">
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </Field>
            <Field label="Email">
              <Input value={profile?.email ?? ""} disabled />
            </Field>
            <Field label="Timezone">
              <Select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              >
                {Array.from(new Set([...TIMEZONES, timezone])).map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Mata Uang">
              <Select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {Array.from(new Set([...CURRENCIES, currency])).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <button
            className="btn btn-primary mt-16"
            onClick={saveProfile}
            disabled={saving}
          >
            <Save size={16} /> {saving ? "Menyimpan..." : "Simpan Profil"}
          </button>
        </div>

        <div className="stack" style={{ gap: 16 }}>
          <div className="card card-pad">
            <h2 style={{ fontSize: "1rem" }} className="mb-16">
              Tampilan
            </h2>
            <div className="row-between">
              <div className="row" style={{ gap: 10 }}>
                <Moon size={18} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                    Tema Terang / Gelap
                  </div>
                  <div className="muted small">
                    Preferensi tersimpan di browser ini.
                  </div>
                </div>
              </div>
              <ThemeToggle />
            </div>
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: "1rem" }} className="mb-16">
              Export Data
            </h2>
            <p className="muted small mb-16">
              Unduh seluruh data akun (atau data demo) dalam format JSON atau CSV.
            </p>
            <div className="row wrap">
              <button
                className="btn btn-secondary"
                onClick={() => downloadExport("json")}
              >
                <FileJson size={16} /> Export JSON
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => downloadExport("csv")}
              >
                <Download size={16} /> Export CSV
              </button>
            </div>
          </div>

          {demo ? (
            <div className="card card-pad">
              <h2
                style={{ fontSize: "1rem" }}
                className="mb-12 row"
              >
                <Sparkles size={17} color="#f59e0b" />
                &nbsp;Mode Demo
              </h2>
              <p className="muted small mb-16">
                Semua data contoh dan perubahanmu tersimpan di{" "}
                <code className="mono">localStorage</code> browser ini. Keluar
                dari mode demo untuk kembali ke halaman login.
              </p>
              <button className="btn btn-secondary" onClick={resetDemo}>
                <RotateCcw size={16} /> Reset Data Demo
              </button>
            </div>
          ) : null}

          <div className="card card-pad">
            <h2 style={{ fontSize: "1rem" }} className="mb-16">
              Sesi
            </h2>
            <button className="btn btn-danger" onClick={signOut}>
              <LogOut size={16} />
              {demo ? "Keluar dari Mode Demo" : "Sign Out"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
