import { isoNow, todayStr } from "./format";
import type {
  Bookmark,
  BugEntry,
  DailyMetric,
  DashboardData,
  DemoDb,
  HabitLog,
  HabitStat,
  JobApplication,
  JobStats,
  JournalEntry,
  Profile,
} from "./types";

const DB_KEY = "psa_web_demo_db_v1";
let cache: DemoDb | null = null;
let generatedId = 0;

function newId(): string {
  generatedId += 1;
  return `20000000-0000-4000-8000-${String(generatedId).padStart(12, "0")}`;
}

function persist(): void {
  if (typeof window === "undefined" || !cache) return;
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(cache));
  } catch {
    /* storage penuh / diblokir: data tetap hidup di memori */
  }
}

function loadDb(): DemoDb {
  if (cache) return cache;
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoDb;
        if (parsed && parsed.profile && Array.isArray(parsed.journal)) {
          cache = parsed;
          return cache;
        }
      }
    } catch {
      /* abaikan data rusak, buat ulang */
    }
  }
  cache = createSeed();
  persist();
  return cache;
}

export function resetDemoDb(): void {
  cache = null;
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(DB_KEY);
  }
}

export function isSeeded(): boolean {
  return cache !== null || (typeof window !== "undefined" && window.localStorage.getItem(DB_KEY) !== null);
}

// ---------------------------------------------------------------------------
// Seed data (sama seperti Demo Mode versi Flutter)
// ---------------------------------------------------------------------------

function createSeed(): DemoDb {
  let counter = 0;
  const sid = () =>
    `10000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;
  const ts = (offsetDays: number) => isoNow(offsetDays);
  const dt = (offsetDays: number) => todayStr(offsetDays);

  const profile: Profile = {
    id: sid(),
    email: "demo@example.com",
    fullName: "Demo User",
    avatarUrl: null,
    timezone: "Asia/Jakarta",
    currency: "IDR",
    role: "user",
    createdAt: ts(-30),
    updatedAt: ts(0),
  };

  const journal: JournalEntry[] = [
    {
      id: sid(),
      title: "Fix CORS error di Flutter Web",
      problem:
        "Request dari Flutter Web ke API lokal selalu diblokir browser dengan error CORS.",
      rootCause:
        "Server belum mengirim header Access-Control-Allow-Origin untuk preflight OPTIONS.",
      solution:
        "Tambahkan handler OPTIONS dan header CORS di route API, lalu whitelist origin Flutter Web.",
      conceptLearned:
        "Browser mengirim preflight request sebelum POST dengan Content-Type application/json.",
      codeSnippet:
        "const res = new Response(null, { status: 204 });\nres.headers.set('Access-Control-Allow-Origin', '*');",
      language: "TypeScript",
      projectName: "Personal Super App",
      isFavorite: true,
      createdAt: ts(-1),
      updatedAt: ts(-1),
    },
    {
      id: sid(),
      title: "Memahami pola BLoC untuk state management",
      problem:
        "UI sering rebuild berlebihan dan state sulit dilacak saat memakai setState.",
      rootCause:
        "State tersebar di banyak widget tanpa satu sumber kebenaran.",
      solution:
        "Pisahkan event dan state ke BLoC/Cubit sehingga alur data menjadi satu arah.",
      conceptLearned:
        "Event masuk ke BLoC, diproses, lalu menghasilkan state baru yang didengarkan UI.",
      codeSnippet: null,
      language: "Dart",
      projectName: "Personal Super App",
      isFavorite: false,
      createdAt: ts(-4),
      updatedAt: ts(-4),
    },
    {
      id: sid(),
      title: "Koneksi Supabase pooler di Vercel",
      problem:
        "Koneksi database putus-putus saat backend di-deploy ke Vercel (serverless).",
      rootCause:
        "Parameter khusus Prisma (pgbouncer, connection_limit) ditolak transaction pooler.",
      solution:
        "Bersihkan parameter tersebut dari DATABASE_URL dan matikan prepared statement (prepare: false).",
      conceptLearned:
        "Transaction pooler Supabase berjalan di port 6543 dan tidak mendukung prepared statement.",
      codeSnippet: "const client = postgres(connectionString, { prepare: false });",
      language: "TypeScript",
      projectName: "Personal Super App",
      isFavorite: true,
      createdAt: ts(-9),
      updatedAt: ts(-9),
    },
    {
      id: sid(),
      title: "Tips menulis unit test dengan Vitest",
      problem:
        "Bug kecil sering lolos ke production karena belum ada test otomatis.",
      rootCause:
        "Belum ada kebiasaan menulis test untuk fungsi murni seperti validasi dan helper.",
      solution:
        "Mulai dari test untuk fungsi murni, gunakan tabel kasus, dan jalankan di CI.",
      conceptLearned:
        "Test yang cepat dan terisolasi lebih sering dijalankan daripada test end-to-end.",
      codeSnippet: null,
      language: "TypeScript",
      projectName: "Backend API",
      isFavorite: false,
      createdAt: ts(-15),
      updatedAt: ts(-15),
    },
  ];

  const journalTags = [
    { id: sid(), name: "flutter", color: "#3b82f6", createdAt: ts(-20) },
    { id: sid(), name: "backend", color: "#8b5cf6", createdAt: ts(-18) },
    { id: sid(), name: "database", color: "#14b8a6", createdAt: ts(-12) },
    { id: sid(), name: "tips", color: "#f59e0b", createdAt: ts(-8) },
  ];

  const bugs: BugEntry[] = [
    {
      id: sid(),
      bugCode: "BUG-001",
      title: "Refresh token loop setelah respons 401",
      projectName: "Personal Super App",
      technology: "Flutter",
      errorMessage: "Session expired. Please login again.",
      errorType: "AuthError",
      cause:
        "Request refresh dipanggil berulang saat refresh token juga sudah kedaluwarsa.",
      solution:
        "Batalkan semua request paralel dan arahkan pengguna ke halaman login sekali saja.",
      status: "in_progress",
      severity: "high",
      tags: ["auth", "mobile"],
      createdAt: ts(-2),
      updatedAt: ts(-1),
      solvedAt: null,
    },
    {
      id: sid(),
      bugCode: "BUG-002",
      title: "Middleware Edge gagal verifikasi JWT",
      projectName: "Personal Super App",
      technology: "Next.js",
      errorMessage: "401 Invalid token di semua endpoint",
      errorType: "JsonWebTokenError",
      cause:
        "Middleware berjalan di Edge runtime sehingga tidak bisa memakai library jsonwebtoken berbasis Node.",
      solution:
        "Gunakan verifikasi JWT berbasis WebCrypto (jwt-edge) dan pastikan JWT_SECRET ada saat build.",
      status: "open",
      severity: "critical",
      tags: ["auth", "edge"],
      createdAt: ts(-1),
      updatedAt: ts(-1),
      solvedAt: null,
    },
    {
      id: sid(),
      bugCode: "BUG-003",
      title: "Halaman journal kosong setelah filter tanggal",
      projectName: "Personal Super App",
      technology: "Flutter",
      errorMessage: "No matching entries",
      errorType: "StateError",
      cause:
        "Perbandingan tanggal memakai zona waktu UTC sehingga bergeser satu hari.",
      solution: "Samakan format tanggal lokal sebelum membandingkan hari.",
      status: "solved",
      severity: "medium",
      tags: ["ui"],
      createdAt: ts(-6),
      updatedAt: ts(-5),
      solvedAt: ts(-5),
    },
    {
      id: sid(),
      bugCode: "BUG-004",
      title: "PostgreSQL pooler menolak parameter Prisma",
      projectName: "Backend API",
      technology: "PostgreSQL",
      errorMessage: "unsupported startup parameter: pgbouncer",
      errorType: "PostgresError",
      cause: "Parameter koneksi khusus Prisma diteruskan apa adanya ke pooler.",
      solution:
        "Strip parameter yang tidak dikenal di helper normalizeDatabaseUrl.",
      status: "solved",
      severity: "high",
      tags: ["database"],
      createdAt: ts(-12),
      updatedAt: ts(-11),
      solvedAt: ts(-11),
    },
  ];

  // --- Jobs -----------------------------------------------------------------
  const websiteLinkedIn = sid();
  const websiteJobstreet = sid();
  const websiteGlints = sid();
  const websiteKalibrr = sid();

  const jobWebsites = [
    {
      id: websiteLinkedIn,
      name: "LinkedIn",
      url: "https://www.linkedin.com/jobs",
      status: "active",
      notes: "Pakai email utama. Banyak lowongan remote.",
      createdAt: ts(-30),
      updatedAt: ts(-30),
    },
    {
      id: websiteJobstreet,
      name: "Jobstreet",
      url: "https://www.jobstreet.co.id",
      status: "active",
      notes: "Update CV tiap bulan.",
      createdAt: ts(-28),
      updatedAt: ts(-28),
    },
    {
      id: websiteGlints,
      name: "Glints",
      url: "https://glints.com/id",
      status: "active",
      notes: "Bagus untuk startup dan posisi tech.",
      createdAt: ts(-25),
      updatedAt: ts(-25),
    },
    {
      id: websiteKalibrr,
      name: "Kalibrr",
      url: "https://www.kalibrr.com",
      status: "inactive",
      notes: "Sudah jarang dipakai.",
      createdAt: ts(-22),
      updatedAt: ts(-10),
    },
  ];

  const jobTokopedia = sid();
  const jobGojek = sid();
  const jobTraveloka = sid();
  const jobShopee = sid();
  const jobMandiri = sid();
  const jobStartup = sid();

  const jobs: JobApplication[] = [
    {
      id: jobTraveloka,
      companyName: "Traveloka",
      position: "Flutter Developer",
      salaryRange: "Rp 14-20 jt",
      location: "Jakarta",
      jobType: "Full-time",
      status: "applied",
      applicationDate: dt(-1),
      jobDescription: "Mengembangkan aplikasi mobile travel dengan Flutter.",
      notes: "Kirim lewat Jobstreet, tunggu balasan recruiter.",
      url: "https://www.jobstreet.co.id",
      isFavorite: false,
      websiteId: websiteJobstreet,
      createdAt: ts(-1),
      updatedAt: ts(-1),
    },
    {
      id: jobStartup,
      companyName: "Startup Lokal",
      position: "Fullstack Developer",
      salaryRange: "Rp 10-15 jt",
      location: "Remote",
      jobType: "Contract",
      status: "screening",
      applicationDate: dt(-2),
      jobDescription: "Membangun fitur end-to-end dengan Next.js dan PostgreSQL.",
      notes: "Sudah dihubungi recruiter via chat.",
      url: "https://glints.com/id",
      isFavorite: false,
      websiteId: websiteGlints,
      createdAt: ts(-2),
      updatedAt: ts(-1),
    },
    {
      id: jobTokopedia,
      companyName: "Tokopedia",
      position: "Mobile Engineer (Flutter)",
      salaryRange: "Rp 15-22 jt",
      location: "Jakarta",
      jobType: "Full-time",
      status: "interview",
      applicationDate: dt(-3),
      jobDescription:
        "Mengelola aplikasi mobile skala besar dengan arsitektur modular.",
      notes: "Interview HR dijadwalkan minggu ini.",
      url: "https://www.linkedin.com/jobs",
      isFavorite: true,
      websiteId: websiteLinkedIn,
      createdAt: ts(-3),
      updatedAt: ts(-1),
    },
    {
      id: jobGojek,
      companyName: "Gojek",
      position: "Software Engineer (Backend)",
      salaryRange: "Rp 18-25 jt",
      location: "Jakarta",
      jobType: "Full-time",
      status: "technical_test",
      applicationDate: dt(-5),
      jobDescription: "Mengembangkan layanan backend dengan Go dan PostgreSQL.",
      notes: "Technical test dikirim via email, deadline 3 hari.",
      url: "https://www.linkedin.com/jobs",
      isFavorite: false,
      websiteId: websiteLinkedIn,
      createdAt: ts(-5),
      updatedAt: ts(-2),
    },
    {
      id: jobShopee,
      companyName: "Shopee",
      position: "Mobile Engineer",
      salaryRange: "Rp 16-24 jt",
      location: "Jakarta",
      jobType: "Full-time",
      status: "offer",
      applicationDate: dt(-14),
      jobDescription: "Membangun fitur e-commerce di aplikasi mobile.",
      notes: "Sudah menerima offering letter, pertimbangkan dulu.",
      url: "https://glints.com/id",
      isFavorite: true,
      websiteId: websiteGlints,
      createdAt: ts(-14),
      updatedAt: ts(-4),
    },
    {
      id: jobMandiri,
      companyName: "Bank Mandiri",
      position: "Backend Engineer",
      salaryRange: "Rp 12-18 jt",
      location: "Jakarta",
      jobType: "Full-time",
      status: "rejected",
      applicationDate: dt(-20),
      jobDescription: "Mengembangkan layanan perbankan digital.",
      notes: "Belum cocok dengan kebutuhan pengalaman.",
      url: "https://www.jobstreet.co.id",
      isFavorite: false,
      websiteId: websiteJobstreet,
      createdAt: ts(-20),
      updatedAt: ts(-12),
    },
  ];

  const jobInterviews = [
    {
      id: sid(),
      jobId: jobTokopedia,
      round: 1,
      interviewType: "HR Screening",
      scheduledAt: ts(2),
      durationMinutes: 45,
      location: "Google Meet",
      meetingUrl: "https://meet.google.com/abc-defg-hij",
      interviewerName: "Rina Wijaya",
      interviewerEmail: "rina.wijaya@example.com",
      notes: "Siapkan cerita pengalaman Flutter dan proyek terakhir.",
      status: "scheduled",
      createdAt: ts(-1),
    },
    {
      id: sid(),
      jobId: jobGojek,
      round: 1,
      interviewType: "Technical Test",
      scheduledAt: ts(4),
      durationMinutes: 90,
      location: "Online",
      meetingUrl: "https://zoom.us/j/123456789",
      interviewerName: "Budi Santoso",
      interviewerEmail: "budi.santoso@example.com",
      notes: "Fokus ke desain API dan optimasi query.",
      status: "scheduled",
      createdAt: ts(-2),
    },
    {
      id: sid(),
      jobId: jobShopee,
      round: 2,
      interviewType: "User Interview",
      scheduledAt: ts(-6),
      durationMinutes: 60,
      location: "Kantor Shopee Jakarta",
      meetingUrl: null,
      interviewerName: "Andi Pratama",
      interviewerEmail: "andi.pratama@example.com",
      notes: "Diskusi arsitektur mobile dan offering.",
      status: "completed",
      createdAt: ts(-8),
    },
  ];

  const jobContacts = [
    {
      id: sid(),
      jobId: jobTokopedia,
      name: "Rina Wijaya",
      role: "Tech Recruiter",
      email: "rina.wijaya@example.com",
      phone: "+62 812-0000-0001",
      linkedinUrl: "https://www.linkedin.com/in/rina-wijaya",
      notes: "Responsif via LinkedIn.",
      createdAt: ts(-2),
    },
    {
      id: sid(),
      jobId: jobGojek,
      name: "Budi Santoso",
      role: "Engineering Manager",
      email: "budi.santoso@example.com",
      phone: null,
      linkedinUrl: "https://www.linkedin.com/in/budi-santoso",
      notes: "Akan mengirim soal technical test.",
      createdAt: ts(-3),
    },
  ];

  // --- Projects -------------------------------------------------------------
  const projectSuperApp = sid();
  const projectPortfolio = sid();
  const projectKasir = sid();
  const projectResep = sid();

  const projects = [
    {
      id: projectSuperApp,
      name: "Personal Super App",
      description:
        "Aplikasi super pribadi dengan 9 modul untuk produktivitas, karier, dan pembelajaran.",
      goal:
        "Menyelesaikan MVP mobile dan backend yang siap dipakai harian.",
      status: "active",
      priority: "high",
      progress: "72.50",
      startDate: dt(-30),
      targetDate: dt(21),
      techStack: ["Flutter", "Next.js", "PostgreSQL", "Drizzle"],
      gitRepository: "https://github.com/PieByter/personal-super-app",
      documentationUrl:
        "https://github.com/PieByter/personal-super-app#readme",
      color: "#8b5cf6",
      createdAt: ts(-30),
      updatedAt: ts(-1),
    },
    {
      id: projectPortfolio,
      name: "Portfolio Website",
      description:
        "Website portofolio pribadi untuk menampilkan proyek dan pengalaman.",
      goal: "Rilis versi baru dengan studi kasus proyek.",
      status: "active",
      priority: "medium",
      progress: "40.00",
      startDate: dt(-14),
      targetDate: dt(40),
      techStack: ["Next.js", "Tailwind CSS"],
      gitRepository: "https://github.com/PieByter/pietertanoto",
      documentationUrl: null,
      color: "#3b82f6",
      createdAt: ts(-14),
      updatedAt: ts(-2),
    },
    {
      id: projectKasir,
      name: "Sistem Kasir Sederhana",
      description:
        "Aplikasi kasir untuk warung dengan laporan penjualan harian.",
      goal: "Selesai dan bisa dipakai warung keluarga.",
      status: "completed",
      priority: "low",
      progress: "100.00",
      startDate: dt(-60),
      targetDate: dt(-20),
      techStack: ["Laravel", "MySQL"],
      gitRepository: null,
      documentationUrl: null,
      color: "#10b981",
      createdAt: ts(-60),
      updatedAt: ts(-20),
    },
    {
      id: projectResep,
      name: "Aplikasi Resep Masakan",
      description:
        "Aplikasi resep masakan Nusantara dengan fitur pencarian bahan.",
      goal: "Validasi ide dan desain awal.",
      status: "on_hold",
      priority: "low",
      progress: "15.00",
      startDate: dt(-45),
      targetDate: dt(60),
      techStack: ["Flutter", "Firebase"],
      gitRepository: null,
      documentationUrl: null,
      color: "#f59e0b",
      createdAt: ts(-45),
      updatedAt: ts(-30),
    },
  ];

  const milestoneMvp = sid();
  const milestoneBeta = sid();
  const milestoneV1 = sid();
  const milestoneDomain = sid();
  const milestoneLaunch = sid();

  const projectMilestones = [
    {
      id: milestoneMvp,
      projectId: projectSuperApp,
      title: "MVP Backend API",
      description: "Semua endpoint inti 9 modul berjalan dan teruji.",
      dueDate: dt(-10),
      completedAt: ts(-10),
      isCompleted: true,
      createdAt: ts(-28),
    },
    {
      id: milestoneBeta,
      projectId: projectSuperApp,
      title: "Rilis mobile beta",
      description: "Build beta bisa dicoba di Android dan web.",
      dueDate: dt(7),
      completedAt: null,
      isCompleted: false,
      createdAt: ts(-14),
    },
    {
      id: milestoneV1,
      projectId: projectSuperApp,
      title: "Publikasi v1.0",
      description: "Rilis stabil pertama ke Play Store dan web.",
      dueDate: dt(30),
      completedAt: null,
      isCompleted: false,
      createdAt: ts(-7),
    },
    {
      id: milestoneDomain,
      projectId: projectPortfolio,
      title: "Domain & hosting",
      description: "Siapkan domain dan deploy awal.",
      dueDate: dt(-5),
      completedAt: ts(-5),
      isCompleted: true,
      createdAt: ts(-12),
    },
    {
      id: milestoneLaunch,
      projectId: projectPortfolio,
      title: "Launch portfolio",
      description: "Publikasikan ke LinkedIn dan GitHub.",
      dueDate: dt(35),
      completedAt: null,
      isCompleted: false,
      createdAt: ts(-3),
    },
  ];

  const projectTasks = [
    {
      id: sid(),
      projectId: projectSuperApp,
      milestoneId: milestoneMvp,
      title: "Setup autentikasi JWT",
      description: "Login, register, refresh token, dan logout.",
      status: "done",
      priority: "high",
      dueDate: dt(-25),
      completedAt: ts(-26),
      tags: ["backend", "auth"],
      createdAt: ts(-29),
      updatedAt: ts(-26),
    },
    {
      id: sid(),
      projectId: projectSuperApp,
      milestoneId: milestoneMvp,
      title: "Bangun API modul journal",
      description: "CRUD entri jurnal beserta tag.",
      status: "done",
      priority: "medium",
      dueDate: dt(-18),
      completedAt: ts(-19),
      tags: ["backend"],
      createdAt: ts(-27),
      updatedAt: ts(-19),
    },
    {
      id: sid(),
      projectId: projectSuperApp,
      milestoneId: milestoneBeta,
      title: "Integrasi dashboard mobile",
      description: "Hubungkan dashboard dengan data agregat dari API.",
      status: "in_progress",
      priority: "high",
      dueDate: dt(2),
      completedAt: null,
      tags: ["mobile"],
      createdAt: ts(-10),
      updatedAt: ts(-1),
    },
    {
      id: sid(),
      projectId: projectSuperApp,
      milestoneId: milestoneBeta,
      title: "Tambah unit test backend",
      description: "Lengkapi test untuk validasi dan helper.",
      status: "review",
      priority: "medium",
      dueDate: dt(4),
      completedAt: null,
      tags: ["testing"],
      createdAt: ts(-8),
      updatedAt: ts(-1),
    },
    {
      id: sid(),
      projectId: projectSuperApp,
      milestoneId: milestoneV1,
      title: "Buat landing page dokumentasi",
      description: "Halaman sederhana berisi fitur dan cara pakai.",
      status: "todo",
      priority: "low",
      dueDate: dt(10),
      completedAt: null,
      tags: ["docs"],
      createdAt: ts(-6),
      updatedAt: ts(-6),
    },
    {
      id: sid(),
      projectId: projectPortfolio,
      milestoneId: milestoneDomain,
      title: "Desain halaman hero",
      description: "Perkenalan singkat, foto, dan tautan sosial.",
      status: "done",
      priority: "medium",
      dueDate: dt(-7),
      completedAt: ts(-7),
      tags: ["ui"],
      createdAt: ts(-13),
      updatedAt: ts(-7),
    },
    {
      id: sid(),
      projectId: projectPortfolio,
      milestoneId: milestoneLaunch,
      title: "Tulis studi kasus proyek",
      description: "Ringkas masalah, solusi, dan hasil tiap proyek.",
      status: "in_progress",
      priority: "medium",
      dueDate: dt(8),
      completedAt: null,
      tags: ["konten"],
      createdAt: ts(-6),
      updatedAt: ts(-2),
    },
    {
      id: sid(),
      projectId: projectPortfolio,
      milestoneId: milestoneLaunch,
      title: "Optimasi SEO",
      description: "Meta tag, sitemap, dan kecepatan halaman.",
      status: "todo",
      priority: "low",
      dueDate: dt(14),
      completedAt: null,
      tags: ["seo"],
      createdAt: ts(-4),
      updatedAt: ts(-4),
    },
    {
      id: sid(),
      projectId: projectKasir,
      milestoneId: null,
      title: "Rancangan database",
      description: "Tabel produk, transaksi, dan laporan.",
      status: "done",
      priority: "high",
      dueDate: dt(-50),
      completedAt: ts(-50),
      tags: ["database"],
      createdAt: ts(-58),
      updatedAt: ts(-50),
    },
    {
      id: sid(),
      projectId: projectKasir,
      milestoneId: null,
      title: "Implementasi transaksi",
      description: "Keranjang, pembayaran, dan cetak struk.",
      status: "done",
      priority: "high",
      dueDate: dt(-25),
      completedAt: ts(-25),
      tags: ["backend"],
      createdAt: ts(-40),
      updatedAt: ts(-25),
    },
    {
      id: sid(),
      projectId: projectResep,
      milestoneId: null,
      title: "Riset kebutuhan pengguna",
      description: "Wawancara singkat dan kumpulan resep favorit.",
      status: "todo",
      priority: "low",
      dueDate: dt(20),
      completedAt: null,
      tags: ["riset"],
      createdAt: ts(-40),
      updatedAt: ts(-30),
    },
  ];

  // --- Habits ---------------------------------------------------------------
  const habitWater = sid();
  const habitExercise = sid();
  const habitCoding = sid();
  const habitReading = sid();
  const habitReview = sid();

  const habits = [
    {
      id: habitWater,
      name: "Minum Air 8 Gelas",
      description: "Minum air putih minimal 8 gelas setiap hari.",
      icon: "water_drop",
      color: "#3b82f6",
      targetValue: "8",
      unit: "gelas",
      frequency: "daily",
      targetDays: [1, 2, 3, 4, 5, 6, 7],
      reminderTime: "08:00:00",
      isActive: true,
      createdAt: ts(-40),
      updatedAt: ts(-40),
    },
    {
      id: habitExercise,
      name: "Olahraga Pagi",
      description: "Olahraga ringan 30 menit sebelum memulai aktivitas.",
      icon: "fitness_center",
      color: "#f59e0b",
      targetValue: "30",
      unit: "menit",
      frequency: "daily",
      targetDays: [1, 2, 3, 4, 5, 6, 7],
      reminderTime: "06:00:00",
      isActive: true,
      createdAt: ts(-40),
      updatedAt: ts(-40),
    },
    {
      id: habitCoding,
      name: "Belajar Coding",
      description: "Belajar atau membangun proyek minimal 1 jam.",
      icon: "code",
      color: "#8b5cf6",
      targetValue: "1",
      unit: "jam",
      frequency: "daily",
      targetDays: [1, 2, 3, 4, 5, 6, 7],
      reminderTime: "20:00:00",
      isActive: true,
      createdAt: ts(-40),
      updatedAt: ts(-40),
    },
    {
      id: habitReading,
      name: "Baca Buku",
      description: "Membaca buku minimal 20 halaman.",
      icon: "menu_book",
      color: "#10b981",
      targetValue: "20",
      unit: "halaman",
      frequency: "daily",
      targetDays: [1, 2, 3, 4, 5, 6, 7],
      reminderTime: "21:00:00",
      isActive: true,
      createdAt: ts(-40),
      updatedAt: ts(-40),
    },
    {
      id: habitReview,
      name: "Weekly Review",
      description: "Evaluasi target dan rencana minggu depan.",
      icon: "event_note",
      color: "#ec4899",
      targetValue: "1",
      unit: "x",
      frequency: "weekly",
      targetDays: [7],
      reminderTime: "19:00:00",
      isActive: true,
      createdAt: ts(-40),
      updatedAt: ts(-40),
    },
  ];

  const habitLogs: HabitLog[] = [];
  const addLog = (
    habitId: string,
    offsetDays: number,
    notes: string | null = null,
    mood: string | null = null
  ) => {
    habitLogs.push({
      id: sid(),
      habitId,
      logDate: dt(offsetDays),
      value: "1",
      notes,
      mood,
      createdAt: ts(offsetDays),
    });
  };

  for (let offset = 0; offset >= -6; offset--) {
    addLog(habitWater, offset, null, offset === 0 ? "good" : null);
  }
  for (let offset = -1; offset >= -5; offset--) addLog(habitExercise, offset);
  for (let offset = -12; offset >= -17; offset--) addLog(habitExercise, offset);
  for (let offset = 0; offset >= -2; offset--) {
    addLog(habitCoding, offset, offset === 0 ? "Belajar Flutter BLoC" : null);
  }
  for (let offset = -4; offset >= -10; offset--) addLog(habitCoding, offset);
  for (let offset = -15; offset >= -17; offset--) addLog(habitCoding, offset);
  for (let offset = -1; offset >= -29; offset -= 2) {
    addLog(habitReading, offset, offset === -1 ? "Bab 3 selesai" : null);
  }
  for (let offset = -7; offset >= -28; offset -= 7) {
    addLog(habitReview, offset, "Review mingguan selesai");
  }

  const dailyMetrics: DailyMetric[] = [
    {
      id: sid(),
      metricDate: dt(0),
      sleepHours: "7.5",
      studyHours: "1.5",
      codingHours: "4.0",
      exerciseMinutes: 30,
      readingMinutes: 25,
      screenTimeMinutes: 180,
      deepWorkHours: "2.5",
      mood: 8,
      energyLevel: 7,
      notes: "Hari yang cukup produktif.",
      createdAt: ts(0),
      updatedAt: ts(0),
    },
    {
      id: sid(),
      metricDate: dt(-1),
      sleepHours: "7.0",
      studyHours: "1.0",
      codingHours: "3.5",
      exerciseMinutes: 20,
      readingMinutes: 15,
      screenTimeMinutes: 210,
      deepWorkHours: "2.0",
      mood: 7,
      energyLevel: 6,
      notes: "Kurang tidur sedikit, tapi tetap jalan.",
      createdAt: ts(-1),
      updatedAt: ts(-1),
    },
  ];

  // --- Subscriptions --------------------------------------------------------
  const subNetflix = sid();
  const subSpotify = sid();
  const subCopilot = sid();
  const subGoogleOne = sid();
  const subCanva = sid();

  const subscriptions = [
    {
      id: subNetflix,
      name: "Netflix Premium",
      description: "Langganan streaming film dan serial.",
      provider: "Netflix",
      category: "Hiburan",
      amount: "186000",
      currency: "IDR",
      billingCycle: "monthly",
      nextRenewalDate: dt(5),
      startDate: dt(-90),
      paymentMethod: "BCA Virtual Account",
      isActive: true,
      reminderDays: 3,
      createdAt: ts(-90),
      updatedAt: ts(-30),
    },
    {
      id: subSpotify,
      name: "Spotify Family",
      description: "Langganan musik keluarga.",
      provider: "Spotify",
      category: "Hiburan",
      amount: "99000",
      currency: "IDR",
      billingCycle: "monthly",
      nextRenewalDate: dt(12),
      startDate: dt(-60),
      paymentMethod: "GoPay",
      isActive: true,
      reminderDays: 2,
      createdAt: ts(-60),
      updatedAt: ts(-18),
    },
    {
      id: subCopilot,
      name: "GitHub Copilot",
      description: "Asisten AI untuk coding di editor.",
      provider: "GitHub",
      category: "Produktivitas",
      amount: "150000",
      currency: "IDR",
      billingCycle: "monthly",
      nextRenewalDate: dt(8),
      startDate: dt(-45),
      paymentMethod: "Kartu Kredit",
      isActive: true,
      reminderDays: 3,
      createdAt: ts(-45),
      updatedAt: ts(-22),
    },
    {
      id: subGoogleOne,
      name: "Google One 100GB",
      description: "Penyimpanan cloud untuk backup foto.",
      provider: "Google",
      category: "Penyimpanan",
      amount: "269000",
      currency: "IDR",
      billingCycle: "yearly",
      nextRenewalDate: dt(60),
      startDate: dt(-300),
      paymentMethod: "Google Play",
      isActive: true,
      reminderDays: 7,
      createdAt: ts(-300),
      updatedAt: ts(-300),
    },
    {
      id: subCanva,
      name: "Canva Pro",
      description: "Desain grafis untuk konten dan presentasi.",
      provider: "Canva",
      category: "Desain",
      amount: "129000",
      currency: "IDR",
      billingCycle: "monthly",
      nextRenewalDate: null,
      startDate: dt(-120),
      paymentMethod: "Kartu Kredit",
      isActive: false,
      reminderDays: 3,
      createdAt: ts(-120),
      updatedAt: ts(-15),
    },
  ];

  const subscriptionPayments = [
    {
      id: sid(),
      subscriptionId: subNetflix,
      amount: "186000",
      paymentDate: dt(-30),
      notes: "Tagihan bulanan",
      createdAt: ts(-30),
    },
    {
      id: sid(),
      subscriptionId: subNetflix,
      amount: "186000",
      paymentDate: dt(-60),
      notes: "Tagihan bulanan",
      createdAt: ts(-60),
    },
    {
      id: sid(),
      subscriptionId: subNetflix,
      amount: "186000",
      paymentDate: dt(-90),
      notes: "Tagihan bulanan",
      createdAt: ts(-90),
    },
    {
      id: sid(),
      subscriptionId: subSpotify,
      amount: "99000",
      paymentDate: dt(-12),
      notes: "Perpanjangan bulanan",
      createdAt: ts(-12),
    },
    {
      id: sid(),
      subscriptionId: subCopilot,
      amount: "150000",
      paymentDate: dt(-8),
      notes: null,
      createdAt: ts(-8),
    },
  ];

  // --- Inventory ------------------------------------------------------------
  const catElectronics = sid();
  const catFurniture = sid();
  const catClothing = sid();
  const catDocuments = sid();

  const inventoryCategories = [
    {
      id: catElectronics,
      name: "Elektronik",
      description: "Perangkat elektronik dan gadget.",
      icon: "devices",
      createdAt: ts(-50),
    },
    {
      id: catFurniture,
      name: "Furniture",
      description: "Perabot rumah dan meja kerja.",
      icon: "chair",
      createdAt: ts(-50),
    },
    {
      id: catClothing,
      name: "Pakaian",
      description: "Pakaian dan aksesoris.",
      icon: "checkroom",
      createdAt: ts(-50),
    },
    {
      id: catDocuments,
      name: "Dokumen",
      description: "Dokumen penting dan arsip.",
      icon: "description",
      createdAt: ts(-50),
    },
  ];

  const inventory = [
    {
      id: sid(),
      categoryId: catElectronics,
      name: "MacBook Pro 14 inci",
      description: "Laptop utama untuk kerja dan coding.",
      brand: "Apple",
      model: "MacBook Pro M3",
      serialNumber: "C02DEMO12345",
      purchaseDate: dt(-120),
      purchasePrice: "24999000",
      currentValue: "21500000",
      condition: "excellent",
      location: "Meja Kerja",
      warrantyExpiry: dt(245),
      tags: ["laptop", "kerja"],
      photoUrls: null,
      isActive: true,
      createdAt: ts(-120),
      updatedAt: ts(-120),
    },
    {
      id: sid(),
      categoryId: catElectronics,
      name: "iPhone 15",
      description: "Ponsel harian.",
      brand: "Apple",
      model: "iPhone 15 128GB",
      serialNumber: "DEMOIPHONE15",
      purchaseDate: dt(-200),
      purchasePrice: "12999000",
      currentValue: "10500000",
      condition: "good",
      location: "Tas",
      warrantyExpiry: dt(120),
      tags: ["hp"],
      photoUrls: null,
      isActive: true,
      createdAt: ts(-200),
      updatedAt: ts(-200),
    },
    {
      id: sid(),
      categoryId: catElectronics,
      name: "Monitor LG 27 inci",
      description: "Monitor eksternal untuk meja kerja.",
      brand: "LG",
      model: "27UP850",
      serialNumber: "DEMOLG27",
      purchaseDate: dt(-300),
      purchasePrice: "5200000",
      currentValue: "3800000",
      condition: "good",
      location: "Meja Kerja",
      warrantyExpiry: dt(30),
      tags: ["monitor", "kerja"],
      photoUrls: null,
      isActive: true,
      createdAt: ts(-300),
      updatedAt: ts(-300),
    },
    {
      id: sid(),
      categoryId: catFurniture,
      name: "Meja Belajar",
      description: "Meja kerja kayu dengan laci.",
      brand: "IKEA",
      model: "Micke",
      serialNumber: null,
      purchaseDate: dt(-250),
      purchasePrice: "1500000",
      currentValue: "1200000",
      condition: "good",
      location: "Kamar",
      warrantyExpiry: null,
      tags: ["furniture"],
      photoUrls: null,
      isActive: true,
      createdAt: ts(-250),
      updatedAt: ts(-250),
    },
    {
      id: sid(),
      categoryId: catClothing,
      name: "Jaket Kulit",
      description: "Jaket kulit cokelat untuk acara formal.",
      brand: null,
      model: null,
      serialNumber: null,
      purchaseDate: dt(-400),
      purchasePrice: "850000",
      currentValue: "600000",
      condition: "fair",
      location: "Lemari",
      warrantyExpiry: null,
      tags: ["jaket"],
      photoUrls: null,
      isActive: true,
      createdAt: ts(-400),
      updatedAt: ts(-400),
    },
  ];

  // --- Bookmarks ------------------------------------------------------------
  const colFlutter = sid();
  const colBackend = sid();
  const colCareer = sid();

  const bookmarkCollections = [
    {
      id: colFlutter,
      name: "Belajar Flutter",
      description: "Dokumentasi dan tutorial Flutter.",
      color: "#3b82f6",
      icon: "phone_android",
      parentId: null,
      createdAt: ts(-25),
    },
    {
      id: colBackend,
      name: "Backend & Database",
      description: "Referensi backend, ORM, dan database.",
      color: "#8b5cf6",
      icon: "storage",
      parentId: null,
      createdAt: ts(-20),
    },
    {
      id: colCareer,
      name: "Karier & Lamaran",
      description: "Sumber daya untuk mencari kerja.",
      color: "#ec4899",
      icon: "work",
      parentId: null,
      createdAt: ts(-15),
    },
  ];

  const bookmarks: Bookmark[] = [
    {
      id: sid(),
      collectionId: colFlutter,
      title: "Dokumentasi Resmi Flutter",
      url: "https://docs.flutter.dev",
      description: "Panduan lengkap pengembangan aplikasi Flutter.",
      notes: "Mulai dari bagian state management.",
      status: "reading",
      rating: 5,
      isFavorite: true,
      tags: ["flutter", "dokumentasi"],
      createdAt: ts(-20),
      updatedAt: ts(-2),
    },
    {
      id: sid(),
      collectionId: colFlutter,
      title: "BLoC Library Documentation",
      url: "https://bloclibrary.dev",
      description: "Referensi pola BLoC untuk Flutter dan Dart.",
      notes: null,
      status: "unread",
      rating: null,
      isFavorite: false,
      tags: ["flutter", "state-management"],
      createdAt: ts(-15),
      updatedAt: ts(-15),
    },
    {
      id: sid(),
      collectionId: colBackend,
      title: "Drizzle ORM Docs",
      url: "https://orm.drizzle.team",
      description: "Dokumentasi ORM TypeScript yang ringan.",
      notes: "Cek bagian migrasi dan relasi.",
      status: "reading",
      rating: 4,
      isFavorite: false,
      tags: ["database", "typescript"],
      createdAt: ts(-12),
      updatedAt: ts(-3),
    },
    {
      id: sid(),
      collectionId: colBackend,
      title: "PostgreSQL Wiki",
      url: "https://wiki.postgresql.org",
      description: "Kumpulan tips performa dan administrasi PostgreSQL.",
      notes: null,
      status: "unread",
      rating: null,
      isFavorite: false,
      tags: ["database"],
      createdAt: ts(-9),
      updatedAt: ts(-9),
    },
    {
      id: sid(),
      collectionId: colCareer,
      title: "Roadmap Backend Developer",
      url: "https://roadmap.sh/backend",
      description: "Peta belajar menjadi backend developer.",
      notes: "Tandai topik yang sudah dikuasai.",
      status: "completed",
      rating: 5,
      isFavorite: true,
      tags: ["karier", "backend"],
      createdAt: ts(-7),
      updatedAt: ts(-1),
    },
  ];

  return {
    profile,
    journal,
    journalTags,
    bugs,
    jobs,
    jobWebsites,
    jobInterviews,
    jobContacts,
    projects,
    projectTasks,
    projectMilestones,
    habits,
    habitLogs,
    dailyMetrics,
    subscriptions,
    subscriptionPayments,
    inventory,
    inventoryCategories,
    bookmarks,
    bookmarkCollections,
  };
}

// ---------------------------------------------------------------------------
// Request handler (meniru endpoint backend)
// ---------------------------------------------------------------------------

function crud<T extends { id: string }>(
  method: string,
  rows: T[],
  q: URLSearchParams,
  body: Record<string, unknown> | undefined,
  opts: {
    defaults?: (data: Record<string, unknown>) => Record<string, unknown>;
    onUpdate?: (data: Record<string, unknown>) => Record<string, unknown> | undefined;
    filterKey?: string;
  } = {}
): unknown {
  const data = body ?? {};
  switch (method) {
    case "GET": {
      const value = opts.filterKey ? q.get(opts.filterKey) : null;
      if (!value || !opts.filterKey) return [...rows];
      return rows.filter(
        (row) => (row as Record<string, unknown>)[opts.filterKey as string] === value
      );
    }
    case "POST": {
      const row = {
        ...(opts.defaults?.(data) ?? {}),
        ...data,
        id: newId(),
        createdAt: isoNow(),
        updatedAt: isoNow(),
      } as unknown as T;
      rows.unshift(row);
      persist();
      return row;
    }
    case "PUT": {
      const idx = rows.findIndex((r) => r.id === q.get("id"));
      if (idx === -1) throw new Error("Data tidak ditemukan");
      const updated = {
        ...rows[idx],
        ...data,
        ...(opts.onUpdate?.(data) ?? {}),
        updatedAt: isoNow(),
      } as T;
      rows[idx] = updated;
      persist();
      return updated;
    }
    case "DELETE": {
      const id = q.get("id");
      for (let i = rows.length - 1; i >= 0; i--) {
        if (rows[i].id === id) rows.splice(i, 1);
      }
      persist();
      return { success: true };
    }
    default:
      throw new Error(`Method ${method} tidak didukung`);
  }
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function computeStreak(dates: Set<string>, today: string): number {
  let streak = 0;
  let day = dates.has(today) ? today : addDays(today, -1);
  while (dates.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

function computeLongestStreak(sortedDates: string[]): number {
  let longest = 0;
  let current = 0;
  let previous: string | null = null;
  for (const day of sortedDates) {
    current = previous && addDays(previous, 1) === day ? current + 1 : 1;
    if (current > longest) longest = current;
    previous = day;
  }
  return longest;
}

function dashboard(db: DemoDb): DashboardData {
  const weekAgo = todayStr(-7);
  const habitStats = db.habits
    .map((h) => ({
      habitId: h.id,
      habitName: h.name,
      completedDays: db.habitLogs.filter(
        (l) => l.habitId === h.id && l.logDate >= weekAgo
      ).length,
    }))
    .sort((a, b) => b.completedDays - a.completedDays)
    .slice(0, 5);

  const monthlyCost = db.subscriptions
    .filter((s) => s.isActive && s.billingCycle === "monthly")
    .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

  return {
    isAdmin: false,
    projects: {
      total: db.projects.length,
      active: db.projects.filter((p) => p.status === "active").length,
    },
    tasks: {
      total: db.projectTasks.length,
      todo: db.projectTasks.filter((t) => t.status === "todo").length,
      inProgress: db.projectTasks.filter((t) => t.status === "in_progress").length,
      done: db.projectTasks.filter((t) => t.status === "done").length,
    },
    habits: habitStats,
    jobs: {
      total: db.jobs.length,
      interview: db.jobs.filter((j) => j.status === "interview").length,
      offer: db.jobs.filter((j) => j.status === "offer").length,
      rejected: db.jobs.filter((j) => j.status === "rejected").length,
    },
    bugs: {
      total: db.bugs.length,
      open: db.bugs.filter((b) => b.status === "open").length,
      solved: db.bugs.filter((b) => b.status === "solved").length,
    },
    subscriptions: { monthlyCost: monthlyCost.toFixed(0) },
  };
}

function jobStats(db: DemoDb): JobStats {
  const total = db.jobs.length;
  const byStatus: Record<string, number> = {};
  for (const job of db.jobs) {
    const status = job.status || "applied";
    byStatus[status] = (byStatus[status] || 0) + 1;
  }
  const count = (statuses: string[]) =>
    db.jobs.filter((j) => statuses.includes(j.status)).length;
  const responded = count([
    "interview",
    "technical_test",
    "offer",
    "rejected",
    "accepted",
  ]);
  const interviewed = count(["interview", "technical_test", "offer", "accepted"]);
  const offered = count(["offer", "accepted"]);
  const thirty = todayStr(-30);
  const rate = (n: number) => (total > 0 ? Math.round((n * 100) / total) : 0);
  return {
    total,
    byStatus,
    responseRate: rate(responded),
    interviewRate: rate(interviewed),
    offerRate: rate(offered),
    recent30Days: db.jobs.filter((j) => j.applicationDate >= thirty).length,
  };
}

function habitStats(db: DemoDb): HabitStat[] {
  const today = todayStr(0);
  const since = todayStr(-90);
  return db.habits.map((h) => {
    const dates = new Set(
      db.habitLogs
        .filter((l) => l.habitId === h.id && l.logDate >= since)
        .map((l) => l.logDate)
    );
    const sorted = Array.from(dates).sort();
    return {
      id: h.id,
      name: h.name,
      currentStreak: computeStreak(dates, today),
      longestStreak: computeLongestStreak(sorted),
      totalLogs: dates.size,
      last90Days: sorted,
    };
  });
}

function exportJson(db: DemoDb) {
  return {
    exportedAt: isoNow(),
    profile: db.profile,
    journal: { entries: db.journal, tags: db.journalTags },
    bugs: db.bugs,
    jobs: {
      applications: db.jobs,
      websites: db.jobWebsites,
      interviews: db.jobInterviews,
      contacts: db.jobContacts,
    },
    projects: {
      projects: db.projects,
      milestones: db.projectMilestones,
      tasks: db.projectTasks,
    },
    habits: {
      habits: db.habits,
      logs: db.habitLogs,
      dailyMetrics: db.dailyMetrics,
    },
    subscriptions: {
      subscriptions: db.subscriptions,
      payments: db.subscriptionPayments,
    },
    inventory: { categories: db.inventoryCategories, items: db.inventory },
    bookmarks: {
      collections: db.bookmarkCollections,
      bookmarks: db.bookmarks,
    },
  };
}

function dispatch(
  method: string,
  path: string,
  q: URLSearchParams,
  body: Record<string, unknown> | undefined
): unknown {
  const db = loadDb();

  switch (path) {
    case "/auth":
      return {
        user: {
          id: db.profile.id,
          email: db.profile.email,
          fullName: db.profile.fullName,
          role: "user",
        },
        accessToken: "demo-access-token",
        refreshToken: "demo-refresh-token",
      };
    case "/auth/logout":
    case "/auth/refresh":
      return { message: "ok" };
    case "/auth/forgot-password":
      return {
        message:
          'Mode demo aktif — gunakan tombol "Coba Demo" di halaman login.',
      };
    case "/auth/reset-password":
      return { message: "Password berhasil direset (demo)." };

    case "/dashboard":
      return dashboard(db);

    case "/profile":
      if (method === "PUT") {
        Object.assign(db.profile, body ?? {}, { updatedAt: isoNow() });
        persist();
      }
      return db.profile;
    case "/profile/password":
      return { message: "Password berhasil diubah (demo)." };
    case "/export": {
      if (q.get("format") === "csv") {
        const sections: [string, number][] = [
          ["journal", db.journal.length],
          ["journal_tags", db.journalTags.length],
          ["bugs", db.bugs.length],
          ["jobs", db.jobs.length],
          ["job_websites", db.jobWebsites.length],
          ["projects", db.projects.length],
          ["project_tasks", db.projectTasks.length],
          ["habits", db.habits.length],
          ["habit_logs", db.habitLogs.length],
          ["subscriptions", db.subscriptions.length],
          ["inventory", db.inventory.length],
          ["bookmarks", db.bookmarks.length],
        ];
        return (
          "section,count\n" + sections.map(([k, v]) => `${k},${v}`).join("\n")
        );
      }
      return exportJson(db);
    }

    case "/journal":
      return crud(method, db.journal, q, body, {
        defaults: () => ({ isFavorite: false }),
      });
    case "/journal/tags":
      return crud(method, db.journalTags, q, body, {
        defaults: () => ({ color: "#6366f1" }),
      });

    case "/bugs":
      return crud(method, db.bugs, q, body, {
        defaults: () => ({
          status: "open",
          severity: "medium",
          tags: null,
          bugCode: `BUG-${String(100 + db.bugs.length + 1).padStart(3, "0")}`,
          solvedAt: null,
        }),
        onUpdate: (data) => {
          const status = data.status;
          if (status === undefined) return undefined;
          return { solvedAt: status === "solved" ? isoNow() : null };
        },
      });

    case "/jobs":
      return crud(method, db.jobs, q, body, {
        defaults: () => ({ isFavorite: false }),
      });
    case "/jobs/websites": {
      if (method === "GET") {
        return db.jobWebsites.map((w) => {
          const apps = db.jobs.filter((j) => j.websiteId === w.id);
          const dates = apps
            .map((a) => a.applicationDate)
            .filter(Boolean)
            .sort();
          return {
            ...w,
            totalApplications: apps.length,
            lastAppliedAt: dates.length ? dates[dates.length - 1] : null,
          };
        });
      }
      const result = crud(method, db.jobWebsites, q, body, {
        defaults: () => ({ status: "active" }),
      });
      if (method === "DELETE") {
        const id = q.get("id");
        for (const job of db.jobs) {
          if (job.websiteId === id) job.websiteId = null;
        }
        persist();
      }
      return result;
    }
    case "/jobs/stats":
      return jobStats(db);
    case "/jobs/interviews":
      return crud(method, db.jobInterviews, q, body, {
        filterKey: "jobId",
        defaults: () => ({ round: 1, status: "scheduled" }),
      });
    case "/jobs/contacts":
      return crud(method, db.jobContacts, q, body, {
        filterKey: "jobId",
      });

    case "/projects":
      return crud(method, db.projects, q, body, {
        defaults: () => ({
          status: "active",
          priority: "medium",
          progress: "0",
          color: "#8b5cf6",
        }),
      });
    case "/projects/tasks":
      return crud(method, db.projectTasks, q, body, {
        filterKey: "projectId",
        defaults: () => ({
          status: "todo",
          priority: "medium",
          completedAt: null,
        }),
        onUpdate: (data) => {
          const status = data.status;
          if (status === undefined) return undefined;
          return { completedAt: status === "done" ? isoNow() : null };
        },
      });
    case "/projects/milestones":
      return crud(method, db.projectMilestones, q, body, {
        filterKey: "projectId",
        defaults: () => ({ isCompleted: false, completedAt: null }),
        onUpdate: (data) => {
          const done = data.isCompleted;
          if (done === undefined) return undefined;
          return { completedAt: done === true ? isoNow() : null };
        },
      });

    case "/habits":
      return crud(method, db.habits, q, body, {
        defaults: () => ({
          frequency: "daily",
          color: "#f59e0b",
          isActive: true,
        }),
      });
    case "/habits/logs": {
      if (method === "GET") {
        const habitId = q.get("habitId");
        return db.habitLogs
          .filter((l) => !habitId || l.habitId === habitId)
          .sort((a, b) => b.logDate.localeCompare(a.logDate));
      }
      if (method === "POST") {
        const data = body ?? {};
        const idx = db.habitLogs.findIndex(
          (l) =>
            l.habitId === data.habitId && l.logDate === data.logDate
        );
        if (idx >= 0) {
          db.habitLogs[idx] = {
            ...db.habitLogs[idx],
            ...(data as Partial<HabitLog>),
          };
          persist();
          return db.habitLogs[idx];
        }
        const row = {
          value: "1",
          ...data,
          id: newId(),
          createdAt: isoNow(),
        } as unknown as HabitLog;
        db.habitLogs.unshift(row);
        persist();
        return row;
      }
      return crud(method, db.habitLogs, q, body);
    }
    case "/habits/metrics": {
      if (method === "GET") {
        const date = q.get("date");
        if (date) {
          return db.dailyMetrics.find((m) => m.metricDate === date) ?? null;
        }
        return [...db.dailyMetrics].sort((a, b) =>
          b.metricDate.localeCompare(a.metricDate)
        );
      }
      if (method === "POST") {
        const data = body ?? {};
        const idx = db.dailyMetrics.findIndex(
          (m) => m.metricDate === data.metricDate
        );
        if (idx >= 0) {
          db.dailyMetrics[idx] = {
            ...db.dailyMetrics[idx],
            ...(data as Partial<DailyMetric>),
            updatedAt: isoNow(),
          };
          persist();
          return db.dailyMetrics[idx];
        }
        const row = {
          ...data,
          id: newId(),
          createdAt: isoNow(),
          updatedAt: isoNow(),
        } as unknown as DailyMetric;
        db.dailyMetrics.unshift(row);
        persist();
        return row;
      }
      return crud(method, db.dailyMetrics, q, body);
    }
    case "/habits/stats":
      return habitStats(db);

    case "/subscriptions":
      return crud(method, db.subscriptions, q, body, {
        defaults: () => ({
          currency: "IDR",
          isActive: true,
          reminderDays: 3,
        }),
      });
    case "/subscriptions/payments": {
      if (method === "GET") {
        const subId = q.get("subscriptionId");
        return db.subscriptionPayments
          .filter((p) => !subId || p.subscriptionId === subId)
          .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
      }
      return crud(method, db.subscriptionPayments, q, body);
    }

    case "/inventory":
      return crud(method, db.inventory, q, body, {
        defaults: () => ({
          condition: "good",
          isActive: true,
          photoUrls: null,
        }),
      });
    case "/inventory/categories":
      return crud(method, db.inventoryCategories, q, body);

    case "/bookmarks":
      return crud(method, db.bookmarks, q, body, {
        defaults: () => ({ status: "unread", isFavorite: false }),
      });
    case "/bookmarks/collections":
      return crud(method, db.bookmarkCollections, q, body, {
        defaults: () => ({ color: "#ec4899" }),
      });

    default:
      throw new Error(`Demo Mode belum mendukung endpoint: ${method} ${path}`);
  }
}

export async function demoRequest(
  method: string,
  pathWithQuery: string,
  body?: Record<string, unknown>
): Promise<unknown> {
  await new Promise((resolve) => setTimeout(resolve, 60));
  const url = new URL(pathWithQuery, "http://demo.local");
  const result = dispatch(method.toUpperCase(), url.pathname, url.searchParams, body);
  return result === undefined ? null : JSON.parse(JSON.stringify(result));
}
