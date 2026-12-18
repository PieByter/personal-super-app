"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Circle,
  ListChecks,
  Milestone as MilestoneIcon,
  Plus,
} from "lucide-react";
import { apiPost, apiPut } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDate, titleCase } from "@/lib/format";
import { errorMessage, showToast } from "@/lib/toast";
import type {
  Milestone,
  Project,
  ProjectTask,
} from "@/lib/types";
import {
  Badge,
  EmptyState,
  ErrorBox,
  Input,
  Loading,
  PageHeader,
  ProgressBar,
  Select,
} from "@/components/ui";

const TASK_STATUS_COLOR: Record<string, string> = {
  todo: "#64748b",
  in_progress: "#f59e0b",
  review: "#8b5cf6",
  done: "#10b981",
};

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;

  const { data: projects, loading, error } = useApi<Project[]>("/projects");
  const {
    data: tasks,
    reload: reloadTasks,
  } = useApi<ProjectTask[]>(`/projects/tasks?projectId=${projectId}`);
  const {
    data: milestones,
    reload: reloadMilestones,
  } = useApi<Milestone[]>(`/projects/milestones?projectId=${projectId}`);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState("medium");
  const [taskDue, setTaskDue] = useState("");
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDue, setMilestoneDue] = useState("");
  const [saving, setSaving] = useState(false);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  const project = (projects ?? []).find((p) => p.id === projectId);
  if (!project) {
    return (
      <EmptyState
        title="Proyek tidak ditemukan"
        description="Data mungkin sudah dihapus."
        action={
          <Link href="/projects" className="btn btn-primary">
            <ArrowLeft size={15} /> Kembali ke Projects
          </Link>
        }
      />
    );
  }

  const progress = Math.max(0, Math.min(100, Number(project.progress) || 0));
  const taskList = tasks ?? [];
  const milestoneList = milestones ?? [];

  async function addTask() {
    if (!taskTitle.trim()) return;
    setSaving(true);
    try {
      await apiPost("/projects/tasks", {
        projectId,
        title: taskTitle.trim(),
        status: "todo",
        priority: taskPriority,
        dueDate: taskDue || null,
      });
      setTaskTitle("");
      setTaskDue("");
      showToast("Task ditambahkan.");
      await reloadTasks();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(task: ProjectTask) {
    const nextStatus = task.status === "done" ? "todo" : "done";
    try {
      await apiPut(`/projects/tasks?id=${task.id}`, {
        projectId: task.projectId,
        milestoneId: task.milestoneId,
        title: task.title,
        description: task.description,
        status: nextStatus,
        priority: task.priority,
        dueDate: task.dueDate,
        tags: task.tags,
      });
      await reloadTasks();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  async function addMilestone() {
    if (!milestoneTitle.trim()) return;
    setSaving(true);
    try {
      await apiPost("/projects/milestones", {
        projectId,
        title: milestoneTitle.trim(),
        dueDate: milestoneDue || null,
      });
      setMilestoneTitle("");
      setMilestoneDue("");
      showToast("Milestone ditambahkan.");
      await reloadMilestones();
    } catch (e) {
      showToast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleMilestone(m: Milestone) {
    try {
      await apiPut(`/projects/milestones?id=${m.id}`, {
        projectId: m.projectId,
        title: m.title,
        description: m.description,
        dueDate: m.dueDate,
        isCompleted: !m.isCompleted,
      });
      await reloadMilestones();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  }

  return (
    <>
      <Link href="/projects" className="btn btn-ghost btn-sm mb-12">
        <ArrowLeft size={15} /> Kembali ke Projects
      </Link>
      <PageHeader
        title={project.name}
        subtitle={project.description ?? "Detail proyek, task, dan milestone."}
        actions={
          <>
            <Badge color="#8b5cf6">{titleCase(project.status)}</Badge>
            <Badge color={project.priority === "high" ? "#ef4444" : project.priority === "medium" ? "#f59e0b" : "#10b981"}>
              {titleCase(project.priority)}
            </Badge>
          </>
        }
      />

      <div className="card card-pad mb-24">
        <div className="row-between mb-12">
          <span className="muted small">Progres proyek</span>
          <strong>{progress.toFixed(0)}%</strong>
        </div>
        <ProgressBar value={progress} color={project.color} />
        <div className="grid grid-2 mt-16" style={{ gap: 16 }}>
          <dl className="kv">
            {project.goal ? (
              <>
                <dt>Goal</dt>
                <dd>{project.goal}</dd>
              </>
            ) : null}
            <dt>Mulai</dt>
            <dd>{formatDate(project.startDate)}</dd>
            <dt>Target</dt>
            <dd>{formatDate(project.targetDate)}</dd>
          </dl>
          <dl className="kv">
            <dt>Tech Stack</dt>
            <dd>
              {project.techStack && project.techStack.length > 0 ? (
                <span className="tag-list">
                  {project.techStack.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </span>
              ) : (
                "—"
              )}
            </dd>
            <dt>Repository</dt>
            <dd>
              {project.gitRepository ? (
                <a
                  href={project.gitRepository}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "var(--primary)" }}
                >
                  {project.gitRepository}
                </a>
              ) : (
                "—"
              )}
            </dd>
            <dt>Dokumentasi</dt>
            <dd>
              {project.documentationUrl ? (
                <a
                  href={project.documentationUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "var(--primary)" }}
                >
                  {project.documentationUrl}
                </a>
              ) : (
                "—"
              )}
            </dd>
          </dl>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card card-pad">
          <div className="section-head">
            <h2 className="row" style={{ gap: 8 }}>
              <ListChecks size={18} /> Tasks ({taskList.length})
            </h2>
          </div>

          <div className="row wrap mb-16" style={{ gap: 8 }}>
            <Input
              className="grow"
              placeholder="Tambah task baru..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void addTask();
              }}
            />
            <Select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value)}
              style={{ width: 118 }}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
            <Input
              type="date"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
              style={{ width: 150 }}
            />
            <button
              className="btn btn-primary"
              onClick={addTask}
              disabled={saving || !taskTitle.trim()}
            >
              <Plus size={16} />
            </button>
          </div>

          {taskList.length === 0 ? (
            <p className="muted small">Belum ada task.</p>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {taskList.map((task) => {
                const done = task.status === "done";
                return (
                  <div
                    key={task.id}
                    className="row"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: "var(--surface-2)",
                      border: "1px solid var(--border)",
                      alignItems: "flex-start",
                    }}
                  >
                    <button
                      className="icon-btn"
                      onClick={() => toggleTask(task)}
                      aria-label="Toggle selesai"
                      style={{ marginTop: -2 }}
                    >
                      {done ? (
                        <Check size={17} color="#10b981" />
                      ) : (
                        <Circle size={17} />
                      )}
                    </button>
                    <div className="grow">
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.88rem",
                          textDecoration: done ? "line-through" : "none",
                          opacity: done ? 0.65 : 1,
                        }}
                      >
                        {task.title}
                      </div>
                      <div className="item-meta" style={{ marginTop: 4 }}>
                        <Badge color={TASK_STATUS_COLOR[task.status]}>
                          {titleCase(task.status)}
                        </Badge>
                        <Badge>{titleCase(task.priority)}</Badge>
                        {task.dueDate ? (
                          <span>Due {formatDate(task.dueDate)}</span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <div className="section-head">
            <h2 className="row" style={{ gap: 8 }}>
              <MilestoneIcon size={18} /> Milestones ({milestoneList.length})
            </h2>
          </div>

          <div className="row wrap mb-16" style={{ gap: 8 }}>
            <Input
              className="grow"
              placeholder="Tambah milestone..."
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void addMilestone();
              }}
            />
            <Input
              type="date"
              value={milestoneDue}
              onChange={(e) => setMilestoneDue(e.target.value)}
              style={{ width: 150 }}
            />
            <button
              className="btn btn-primary"
              onClick={addMilestone}
              disabled={saving || !milestoneTitle.trim()}
            >
              <Plus size={16} />
            </button>
          </div>

          {milestoneList.length === 0 ? (
            <p className="muted small">Belum ada milestone.</p>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {milestoneList.map((m) => (
                <div
                  key={m.id}
                  className="row"
                  style={{
                    padding: "10px 12px",
                    borderRadius: 12,
                    background: "var(--surface-2)",
                    border: "1px solid var(--border)",
                    alignItems: "flex-start",
                  }}
                >
                  <button
                    className="icon-btn"
                    onClick={() => toggleMilestone(m)}
                    aria-label="Toggle milestone"
                    style={{ marginTop: -2 }}
                  >
                    {m.isCompleted ? (
                      <Check size={17} color="#10b981" />
                    ) : (
                      <Circle size={17} />
                    )}
                  </button>
                  <div className="grow">
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "0.88rem",
                        textDecoration: m.isCompleted ? "line-through" : "none",
                        opacity: m.isCompleted ? 0.65 : 1,
                      }}
                    >
                      {m.title}
                    </div>
                    <div className="item-meta" style={{ marginTop: 4 }}>
                      {m.isCompleted ? (
                        <Badge color="#10b981">
                          Selesai {formatDate(m.completedAt)}
                        </Badge>
                      ) : (
                        <Badge>Target {formatDate(m.dueDate)}</Badge>
                      )}
                    </div>
                    {m.description ? (
                      <div className="muted small mt-4">{m.description}</div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
