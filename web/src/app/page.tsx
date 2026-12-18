"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Briefcase,
  Bug,
  CreditCard,
  FolderKanban,
  ListChecks,
  Package,
  Play,
  Sparkles,
} from "lucide-react";
import { apiPost } from "@/lib/api";
import { hasSession, setTokens, startDemo } from "@/lib/auth";
import { errorMessage, showToast } from "@/lib/toast";
import { ThemeToggle } from "@/components/ThemeToggle";

const HIGHLIGHTS = [
  { label: "Developer Journal", icon: BookOpen, color: "#818cf8" },
  { label: "Bug Tracker", icon: Bug, color: "#f87171" },
  { label: "Job Tracker", icon: Briefcase, color: "#60a5fa" },
  { label: "Projects & Tasks", icon: FolderKanban, color: "#a78bfa" },
  { label: "Habits & Metrics", icon: ListChecks, color: "#fbbf24" },
  { label: "Subscriptions", icon: CreditCard, color: "#f472b6" },
  { label: "Inventory", icon: Package, color: "#2dd4bf" },
  { label: "Bookmarks", icon: Bookmark, color: "#fb923c" },
];

export default function LoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hasSession()) {
      router.replace("/dashboard");
      return;
    }
    setChecking(false);
  }, [router]);

  function handleDemo() {
    startDemo();
    showToast("Mode Demo aktif — selamat menjelajah!", "success");
    router.push("/dashboard");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.includes("@") || password.length < 6) {
      setError("Masukkan email valid dan password minimal 6 karakter.");
      return;
    }
    setLoading(true);
    try {
      const response = await apiPost<{
        accessToken: string;
        refreshToken: string;
      }>("/auth", {
        action: mode,
        email: email.trim(),
        password,
        ...(mode === "register" ? { fullName: fullName.trim() } : {}),
      });
      setTokens(response.accessToken, response.refreshToken);
      router.push("/dashboard");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="loading-row" style={{ minHeight: "100vh" }}>
        <span className="spinner" />
      </div>
    );
  }

  return (
    <div className="auth-page">
      <ThemeToggle
        className="auth-theme-toggle"
      />
      <section className="auth-hero">
        <div>
          <div className="brand" style={{ padding: 0, marginBottom: 40 }}>
            <div className="brand-mark">
              <Sparkles size={20} />
            </div>
            <div>
              <div className="brand-name" style={{ color: "#fff" }}>
                Personal Super App
              </div>
              <div className="brand-sub" style={{ color: "#a5b4fc" }}>
                Your personal operating system
              </div>
            </div>
          </div>
          <h1>Satu aplikasi untuk seluruh hidupmu.</h1>
          <p>
            Kelola jurnal belajar, bug, lamaran kerja, proyek, kebiasaan,
            langganan, barang, dan bookmark — semuanya di satu tempat.
          </p>
          <div className="auth-features">
            {HIGHLIGHTS.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.label} className="auth-feature">
                  <Icon size={16} color={f.color} />
                  {f.label}
                </div>
              );
            })}
          </div>
        </div>
        <p style={{ color: "#7c8bb0", fontSize: "0.8rem" }}>
          9 modul · Responsive web app · Bisa di-install sebagai PWA
        </p>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h2>{mode === "login" ? "Masuk ke akunmu" : "Buat akun baru"}</h2>
          <p className="sub">
            Ingin lihat-lihat dulu? Coba mode demo tanpa perlu login.
          </p>

          <button type="button" className="demo-btn mt-16" onClick={handleDemo}>
            <Play size={17} />
            Coba Demo (Tanpa Login)
          </button>
          <p className="muted small mt-8" style={{ textAlign: "center" }}>
            Semua 9 modul langsung terisi data contoh dan tersimpan di browser.
          </p>

          <div className="auth-divider">atau masuk dengan akun</div>

          <form onSubmit={handleSubmit} className="stack">
            {mode === "register" ? (
              <label className="field">
                <span className="field-label">Nama Lengkap</span>
                <input
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama kamu"
                  required
                />
              </label>
            ) : null}
            <label className="field">
              <span className="field-label">Email</span>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                autoComplete="email"
              />
            </label>
            <label className="field">
              <span className="field-label">Password</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
            </label>
            {error ? <div className="error-box">{error}</div> : null}
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading
                ? "Memproses..."
                : mode === "login"
                  ? "Masuk"
                  : "Daftar"}
            </button>
          </form>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ width: "100%", marginTop: 10 }}
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError(null);
            }}
          >
            {mode === "login"
              ? "Belum punya akun? Daftar"
              : "Sudah punya akun? Masuk"}
          </button>

          <p className="muted small mt-16" style={{ textAlign: "center" }}>
            Login akun membutuhkan backend di <code className="mono">localhost:3000</code>{" "}
            dan database yang sudah disiapkan. Mode demo tidak memerlukannya.
          </p>
        </div>
      </section>
    </div>
  );
}
