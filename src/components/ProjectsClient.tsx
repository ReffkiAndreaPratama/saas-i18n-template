"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Project, ProjectStatus } from "@/lib/db";

const statuses: ProjectStatus[] = ["planned", "active", "completed", "archived"];

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "server";
}

export function ProjectsClient({ initialProjects }: { initialProjects: Project[] }) {
  const t = useTranslations("Projects");
  const [projects, setProjects] = useState(initialProjects);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("active");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStatus, setEditStatus] = useState<ProjectStatus>("active");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleProjects = projects.filter((project) => {
    const matchesQuery = !normalizedQuery || `${project.name} ${project.description}`.toLowerCase().includes(normalizedQuery);
    const matchesStatus = statusFilter === "all" || project.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  function translateError(key: string) {
    return t.has(`errors.${key}`) ? t(`errors.${key}` as any) : t("errors.server" as any);
  }

  async function refresh() {
    const response = await fetch("/api/projects");
    if (!response.ok) throw new Error("server");
    const data = await response.json();
    setProjects(data.projects ?? []);
  }

  async function createProject(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, description, status }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "server");
      await refresh();
      setName("");
      setDescription("");
      setStatus("active");
    } catch (err) {
      setError(translateError(messageFrom(err)));
    } finally {
      setPending(false);
    }
  }

  async function updateProject(id: string, patch: Partial<Project>) {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/projects/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "server");
      await refresh();
      setEditingId(null);
    } catch (err) {
      setError(translateError(messageFrom(err)));
    } finally {
      setPending(false);
    }
  }

  async function removeProject(id: string) {
    if (!window.confirm(t("confirmDelete"))) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "server");
      }
      await refresh();
    } catch (err) {
      setError(translateError(messageFrom(err)));
    } finally {
      setPending(false);
    }
  }

  function startEdit(project: Project) {
    setEditingId(project.id);
    setEditName(project.name);
    setEditDescription(project.description);
    setEditStatus(project.status);
    setError("");
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">{t("addTitle")}</h2>
        <form onSubmit={createProject} className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="project-name" className="block text-sm font-medium text-slate-700">{t("name")}</label>
            <input id="project-name" name="name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="project-status" className="block text-sm font-medium text-slate-700">{t("status")}</label>
            <select id="project-status" value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              {statuses.map((value) => <option key={value} value={value}>{t(`statuses.${value}` as any)}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="project-description" className="block text-sm font-medium text-slate-700">{t("description")}</label>
            <textarea id="project-description" maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={pending} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
              {pending ? t("saving") : t("addButton")}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <div>
            <label htmlFor="project-search" className="block text-sm font-medium text-slate-700">{t("search")}</label>
            <input id="project-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder" as any)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="project-status-filter" className="block text-sm font-medium text-slate-700">{t("filterStatus" as any)}</label>
            <select id="project-status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | "all")} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="all">{t("allStatuses" as any)}</option>
              {statuses.map((value) => <option key={value} value={value}>{t(`statuses.${value}` as any)}</option>)}
            </select>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {projects.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{t("empty")}</p>
      ) : visibleProjects.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{t("noResults" as any)}</p>
      ) : (
        <div className="grid gap-4">
          {visibleProjects.map((project) => (
            <article key={project.id} className="rounded-xl border border-slate-200 bg-white p-5">
              {editingId === project.id ? (
                <form
                  className="grid gap-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void updateProject(project.id, { name: editName, description: editDescription, status: editStatus });
                  }}
                >
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} required maxLength={120} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label={t("name")} />
                  <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} maxLength={2000} className="min-h-20 rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label={t("description")} />
                  <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as ProjectStatus)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label={t("status")}>
                    {statuses.map((value) => <option key={value} value={value}>{t(`statuses.${value}` as any)}</option>)}
                  </select>
                  <div className="flex gap-2">
                    <button type="submit" disabled={pending} className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{t("save")}</button>
                    <button type="button" onClick={() => setEditingId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{t("cancel")}</button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{project.name}</h3>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t(`statuses.${project.status}` as any)}</span>
                    </div>
                    {project.description && <p className="mt-2 text-sm text-slate-600">{project.description}</p>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => startEdit(project)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">{t("edit")}</button>
                    <button type="button" onClick={() => void removeProject(project.id)} disabled={pending} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50">{t("delete")}</button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
