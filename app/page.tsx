"use client";

import { TemplateManager } from "../components/TemplateManager";
import { PostComposer } from "../components/PostComposer";
import { PostBoard } from "../components/PostBoard";
import { usePostWorkspace } from "../contexts/PostContext";

function WorkspaceToolbar() {
  const { templates, posts, resetWorkspace } = usePostWorkspace();

  const totalPending = posts.filter((post) => post.status === "pending").length;
  const totalApproved = posts.filter((post) => post.status === "approved").length;
  const totalScheduled = posts.filter((post) => post.status === "scheduled").length;
  const totalPublished = posts.filter((post) => post.status === "posted").length;

  return (
    <section className="card p-5 flex flex-wrap items-center gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Agentic Social Scheduler</h1>
        <p className="text-sm text-slate-400">
          Automate content workflows with enforceable approvals and reusable templates.
        </p>
      </div>
      <div className="flex flex-wrap gap-4 ml-auto">
        <Metric label="Templates" value={templates.length} accent="brand" />
        <Metric label="Pending" value={totalPending} accent="amber" />
        <Metric label="Approved" value={totalApproved} accent="emerald" />
        <Metric label="Scheduled" value={totalScheduled} accent="sky" />
        <Metric label="Published" value={totalPublished} accent="brand" />
      </div>
      <button className="btn-secondary text-xs" onClick={resetWorkspace}>
        Reset workspace
      </button>
    </section>
  );
}

function Metric({
  label,
  value,
  accent
}: {
  label: string;
  value: number;
  accent: "brand" | "amber" | "emerald" | "sky";
}) {
  const styles: Record<string, string> = {
    brand: "bg-brand-500/20 text-brand-100",
    amber: "bg-amber-500/20 text-amber-100",
    emerald: "bg-emerald-500/20 text-emerald-100",
    sky: "bg-sky-500/20 text-sky-100"
  };

  return (
    <div className="flex flex-col">
      <span className="text-[11px] uppercase tracking-wide text-slate-500">{label}</span>
      <span className={`px-3 py-1 rounded-md text-sm font-semibold ${styles[accent]}`}>{value}</span>
    </div>
  );
}

export default function Page() {
  return (
    <main className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900">
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        <WorkspaceToolbar />
        <TemplateManager />
        <PostComposer />
        <PostBoard />
      </div>
    </main>
  );
}
