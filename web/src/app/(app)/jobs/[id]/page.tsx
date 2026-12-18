"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Mail,
  Phone,
  Plus,
  User,
} from "lucide-react";
import { apiPost } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDate, formatDateTime, titleCase } from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type {
  Interview,
  JobApplication,
  JobContact,
  JobWebsite,
} from "@/lib/types";
import { JOB_STATUS_COLOR } from "@/lib/job-constants";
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

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const jobId = params.id;

  const { data: jobs, loading, error } = useApi<JobApplication[]>("/jobs");
  const { data: websites } = useApi<JobWebsite[]>("/jobs/websites");
  const {
    data: interviews,
    reload: reloadInterviews,
  } = useApi<Interview[]>(`/jobs/interviews?jobId=${jobId}`);
  const {
    data: contacts,
    reload: reloadContacts,
  } = useApi<JobContact[]>(`/jobs/contacts?jobId=${jobId}`);

  const [interviewOpen, setInterviewOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [interviewForm, setInterviewForm] = useState({
    interviewType: "",
    round: "1",
    scheduledAt: "",
    durationMinutes: "",
    location: "",
    meetingUrl: "",
    interviewerName: "",
    interviewerEmail: "",
    notes: "",
    status: "scheduled",
  });
  const [contactForm, setContactForm] = useState({
    name: "",
    role: "",
    email: "",
    phone: "",
    linkedinUrl: "",
    notes: "",
  });

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  const job = (jobs ?? []).find((j) => j.id === jobId);
  if (!job) {
    return (
      <EmptyState
        title="Lamaran tidak ditemukan"
        description="Data mungkin sudah dihapus."
        action={
          <Link href="/jobs" className="btn btn-primary">
            <ArrowLeft size={15} /> Kembali ke Jobs
          </Link>
        }
      />
    );
  }

  const website = (websites ?? []).find((w) => w.id === job.websiteId);

  async function saveInterview() {
    if (!interviewForm.interviewType.trim()) {
      showToast("Tipe interview wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const body: Record<string, unknown> = {
      jobId,
      interviewType: interviewForm.interviewType.trim(),
      round: Number(interviewForm.round) || 1,
      status: interviewForm.status,
    };
    if (interviewForm.scheduledAt) {
      body.scheduledAt = new Date(interviewForm.scheduledAt).toISOString();
    }
    if (interviewForm.durationMinutes) {
      body.durationMinutes = Number(interviewForm.durationMinutes);
    }
    if (interviewForm.location.trim()) body.location = interviewForm.location.trim();
    if (interviewForm.meetingUrl.trim()) body.meetingUrl = interviewForm.meetingUrl.trim();
    if (interviewForm.interviewerName.trim()) body.interviewerName = interviewForm.interviewerName.trim();
    if (interviewForm.interviewerEmail.trim()) body.interviewerEmail = interviewForm.interviewerEmail.trim();
    if (interviewForm.notes.trim()) body.notes = interviewForm.notes.trim();
    try {
      await apiPost("/jobs/interviews", body);
      setInterviewOpen(false);
      setInterviewForm({
        interviewType: "",
        round: "1",
        scheduledAt: "",
        durationMinutes: "",
        location: "",
        meetingUrl: "",
        interviewerName: "",
        interviewerEmail: "",
        notes: "",
        status: "scheduled",
      });
      showToast("Jadwal interview ditambahkan.");
      await reloadInterviews();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function saveContact() {
    if (!contactForm.name.trim()) {
      showToast("Nama kontak wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const body: Record<string, unknown> = {
      jobId,
      name: contactForm.name.trim(),
    };
    for (const key of ["role", "email", "phone", "linkedinUrl", "notes"] as const) {
      const value = contactForm[key].trim();
      if (value) body[key] = value;
    }
    try {
      await apiPost("/jobs/contacts", body);
      setContactOpen(false);
      setContactForm({
        name: "",
        role: "",
        email: "",
        phone: "",
        linkedinUrl: "",
        notes: "",
      });
      showToast("Kontak ditambahkan.");
      await reloadContacts();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Link href="/jobs" className="btn btn-ghost btn-sm mb-12">
        <ArrowLeft size={15} /> Kembali ke Job Tracker
      </Link>
      <PageHeader
        title={`${job.position} · ${job.companyName}`}
        subtitle={`Melamar ${formatDate(job.applicationDate)}`}
        actions={
          <Badge color={JOB_STATUS_COLOR[job.status]} tone="solid">
            {titleCase(job.status)}
          </Badge>
        }
      />

      <div className="grid grid-2">
        <div className="card card-pad">
          <h2 style={{ fontSize: "1rem" }} className="mb-16">
            Informasi Lamaran
          </h2>
          <dl className="kv">
            <dt>Perusahaan</dt>
            <dd>{job.companyName}</dd>
            <dt>Posisi</dt>
            <dd>{job.position}</dd>
            <dt>Status</dt>
            <dd>{titleCase(job.status)}</dd>
            <dt>Lokasi</dt>
            <dd>{job.location || "—"}</dd>
            <dt>Tipe</dt>
            <dd>{job.jobType || "—"}</dd>
            <dt>Rentang Gaji</dt>
            <dd>{job.salaryRange || "—"}</dd>
            <dt>Sumber</dt>
            <dd>{website?.name ?? "—"}</dd>
            <dt>Lowongan</dt>
            <dd>
              {job.url ? (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "var(--primary)" }}
                >
                  Buka tautan <ExternalLink size={12} />
                </a>
              ) : (
                "—"
              )}
            </dd>
          </dl>
          {job.jobDescription ? (
            <>
              <div className="divider" />
              <h3 style={{ fontSize: "0.86rem" }} className="mb-12">
                Deskripsi
              </h3>
              <p className="muted small" style={{ whiteSpace: "pre-wrap" }}>
                {job.jobDescription}
              </p>
            </>
          ) : null}
          {job.notes ? (
            <>
              <div className="divider" />
              <h3 style={{ fontSize: "0.86rem" }} className="mb-12">
                Catatan
              </h3>
              <p className="muted small" style={{ whiteSpace: "pre-wrap" }}>
                {job.notes}
              </p>
            </>
          ) : null}
        </div>

        <div className="stack" style={{ gap: 16 }}>
          <div className="card card-pad">
            <div className="section-head">
              <h2>Interview</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setInterviewOpen(true)}
              >
                <Plus size={14} /> Jadwal
              </button>
            </div>
            {(interviews ?? []).length === 0 ? (
              <p className="muted small">Belum ada jadwal interview.</p>
            ) : (
              <div className="stack">
                {(interviews ?? []).map((iv) => (
                  <div
                    key={iv.id}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: "var(--surface-2)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="row-between">
                      <strong style={{ fontSize: "0.9rem" }}>
                        {iv.interviewType} · Ronde {iv.round}
                      </strong>
                      <Badge>{titleCase(iv.status)}</Badge>
                    </div>
                    <div className="item-meta">
                      <span className="row" style={{ gap: 4 }}>
                        <CalendarClock size={13} />{" "}
                        {iv.scheduledAt ? formatDateTime(iv.scheduledAt) : "Belum dijadwalkan"}
                      </span>
                      {iv.durationMinutes ? <span>· {iv.durationMinutes} menit</span> : null}
                      {iv.location ? <span>· {iv.location}</span> : null}
                    </div>
                    {iv.interviewerName ? (
                      <div className="muted small mt-4">
                        Interviewer: {iv.interviewerName}
                        {iv.interviewerEmail ? ` (${iv.interviewerEmail})` : ""}
                      </div>
                    ) : null}
                    {iv.notes ? (
                      <div className="muted small mt-4">{iv.notes}</div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <div className="section-head">
              <h2>Kontak</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setContactOpen(true)}
              >
                <Plus size={14} /> Kontak
              </button>
            </div>
            {(contacts ?? []).length === 0 ? (
              <p className="muted small">Belum ada kontak terkait.</p>
            ) : (
              <div className="stack">
                {(contacts ?? []).map((c) => (
                  <div
                    key={c.id}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: "var(--surface-2)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="row wrap" style={{ gap: 8 }}>
                      <User size={15} />
                      <strong style={{ fontSize: "0.9rem" }}>{c.name}</strong>
                      {c.role ? (
                        <span className="muted small">· {c.role}</span>
                      ) : null}
                    </div>
                    <div className="item-meta">
                      {c.email ? (
                        <span className="row" style={{ gap: 4 }}>
                          <Mail size={12} /> {c.email}
                        </span>
                      ) : null}
                      {c.phone ? (
                        <span className="row" style={{ gap: 4 }}>
                          <Phone size={12} /> {c.phone}
                        </span>
                      ) : null}
                    </div>
                    {c.linkedinUrl ? (
                      <a
                        href={c.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="small"
                        style={{ color: "var(--primary)" }}
                      >
                        LinkedIn
                      </a>
                    ) : null}
                    {c.notes ? (
                      <div className="muted small mt-4">{c.notes}</div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={interviewOpen}
        onClose={() => setInterviewOpen(false)}
        title="Tambah Jadwal Interview"
        wide
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setInterviewOpen(false)}
            >
              Batal
            </button>
            <button
              className="btn btn-primary"
              onClick={saveInterview}
              disabled={saving}
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="Tipe Interview">
            <Input
              value={interviewForm.interviewType}
              onChange={(e) =>
                setInterviewForm({ ...interviewForm, interviewType: e.target.value })
              }
              placeholder="HR Screening / Technical Test"
            />
          </Field>
          <Field label="Ronde">
            <Input
              type="number"
              min={1}
              value={interviewForm.round}
              onChange={(e) =>
                setInterviewForm({ ...interviewForm, round: e.target.value })
              }
            />
          </Field>
          <Field label="Jadwal">
            <Input
              type="datetime-local"
              value={interviewForm.scheduledAt}
              onChange={(e) =>
                setInterviewForm({ ...interviewForm, scheduledAt: e.target.value })
              }
            />
          </Field>
          <Field label="Durasi (menit)">
            <Input
              type="number"
              value={interviewForm.durationMinutes}
              onChange={(e) =>
                setInterviewForm({
                  ...interviewForm,
                  durationMinutes: e.target.value,
                })
              }
            />
          </Field>
          <Field label="Status">
            <Select
              value={interviewForm.status}
              onChange={(e) =>
                setInterviewForm({ ...interviewForm, status: e.target.value })
              }
            >
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </Field>
          <Field label="Lokasi">
            <Input
              value={interviewForm.location}
              onChange={(e) =>
                setInterviewForm({ ...interviewForm, location: e.target.value })
              }
            />
          </Field>
          <Field label="Nama Interviewer">
            <Input
              value={interviewForm.interviewerName}
              onChange={(e) =>
                setInterviewForm({
                  ...interviewForm,
                  interviewerName: e.target.value,
                })
              }
            />
          </Field>
          <Field label="Email Interviewer">
            <Input
              type="email"
              value={interviewForm.interviewerEmail}
              onChange={(e) =>
                setInterviewForm({
                  ...interviewForm,
                  interviewerEmail: e.target.value,
                })
              }
            />
          </Field>
          <Field label="Link Meeting" className="span-2">
            <Input
              type="url"
              value={interviewForm.meetingUrl}
              onChange={(e) =>
                setInterviewForm({ ...interviewForm, meetingUrl: e.target.value })
              }
            />
          </Field>
          <Field label="Catatan" className="span-2">
            <TextArea
              value={interviewForm.notes}
              onChange={(e) =>
                setInterviewForm({ ...interviewForm, notes: e.target.value })
              }
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Tambah Kontak"
        wide
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setContactOpen(false)}
            >
              Batal
            </button>
            <button
              className="btn btn-primary"
              onClick={saveContact}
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
              value={contactForm.name}
              onChange={(e) =>
                setContactForm({ ...contactForm, name: e.target.value })
              }
            />
          </Field>
          <Field label="Peran">
            <Input
              value={contactForm.role}
              onChange={(e) =>
                setContactForm({ ...contactForm, role: e.target.value })
              }
              placeholder="Tech Recruiter"
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={contactForm.email}
              onChange={(e) =>
                setContactForm({ ...contactForm, email: e.target.value })
              }
            />
          </Field>
          <Field label="Telepon">
            <Input
              value={contactForm.phone}
              onChange={(e) =>
                setContactForm({ ...contactForm, phone: e.target.value })
              }
            />
          </Field>
          <Field label="LinkedIn URL" className="span-2">
            <Input
              type="url"
              value={contactForm.linkedinUrl}
              onChange={(e) =>
                setContactForm({ ...contactForm, linkedinUrl: e.target.value })
              }
            />
          </Field>
          <Field label="Catatan" className="span-2">
            <TextArea
              value={contactForm.notes}
              onChange={(e) =>
                setContactForm({ ...contactForm, notes: e.target.value })
              }
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
