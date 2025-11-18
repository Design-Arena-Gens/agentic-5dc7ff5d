'use client';

import { useMemo, useState } from "react";
import { Post, PostStatus, usePostWorkspace } from "../contexts/PostContext";
import clsx from "clsx";

const statusMeta: Record<
  PostStatus,
  { title: string; accent: string; description: string }
> = {
  draft: {
    title: "Draft",
    accent: "bg-slate-800 text-slate-200",
    description: "Needs details before entering the queue."
  },
  pending: {
    title: "Awaiting approval",
    accent: "bg-amber-500/20 text-amber-200 border border-amber-500/40",
    description: "Ready for sign-off."
  },
  approved: {
    title: "Approved",
    accent: "bg-emerald-500/20 text-emerald-200 border border-emerald-500/30",
    description: "Schedule or publish when ready."
  },
  scheduled: {
    title: "Scheduled",
    accent: "bg-sky-500/20 text-sky-200 border border-sky-500/30",
    description: "Will auto-publish at the scheduled time."
  },
  posted: {
    title: "Published",
    accent: "bg-brand-500/20 text-brand-100 border border-brand-500/40",
    description: "Completed posts ready for reporting."
  }
};

function formatDate(value?: string) {
  if (!value) return "Not scheduled";
  try {
    const date = new Date(value);
    return `${date.toLocaleDateString()} • ${date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })}`;
  } catch {
    return value;
  }
}

function PostCard({
  post,
  onApprove,
  onSchedule,
  onPostNow,
  onRevert,
  onDelete,
  renderPreview
}: {
  post: Post;
  onApprove: (id: string) => void;
  onSchedule: (id: string, scheduledFor: string) => void;
  onPostNow: (id: string) => void;
  onRevert: (id: string, status?: PostStatus) => void;
  onDelete: (id: string) => void;
  renderPreview: (post: Post) => string;
}) {
  const [scheduleValue, setScheduleValue] = useState(post.scheduledFor ?? "");
  const preview = renderPreview(post);
  const meta = statusMeta[post.status];

  return (
    <article className="card p-4 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-100">{post.title}</h3>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            {post.platform} • {post.templateName}
          </p>
        </div>
        <span className={clsx("px-3 py-1 rounded-full text-xs", meta.accent)}>{meta.title}</span>
      </header>
      <div className="bg-slate-950/60 rounded-md border border-slate-800 p-3 text-sm text-slate-200 whitespace-pre-wrap min-h-[120px]">
        {preview}
      </div>
      {post.notes ? (
        <div className="text-xs text-slate-400 bg-slate-900/50 border border-slate-800 rounded-md p-3">
          Approver notes: {post.notes}
        </div>
      ) : null}
      <footer className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span>Created {formatDate(post.createdAt)}</span>
          {post.approvedAt ? <span>Approved {formatDate(post.approvedAt)}</span> : null}
          {post.postedAt ? <span>Published {formatDate(post.postedAt)}</span> : null}
          <span>Scheduled • {formatDate(post.scheduledFor)}</span>
        </div>

        <div className="flex flex-col gap-2">
          {["approved", "scheduled"].includes(post.status) ? (
            <label className="flex items-center gap-3 text-xs text-slate-400 bg-slate-900/40 border border-slate-800 rounded-md p-3">
              <input
                type="datetime-local"
                value={scheduleValue}
                onChange={(event) => setScheduleValue(event.target.value)}
                className="bg-transparent border-none text-slate-100"
              />
              <button
                className="btn-secondary text-xs px-2 py-1"
                onClick={() => scheduleValue && onSchedule(post.id, scheduleValue)}
              >
                Save schedule
              </button>
            </label>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {post.status === "pending" ? (
              <>
                <button className="btn-primary text-xs" onClick={() => onApprove(post.id)}>
                  Approve
                </button>
                <button className="btn-secondary text-xs" onClick={() => onRevert(post.id, "draft")}>
                  Needs revision
                </button>
              </>
            ) : null}

            {post.status === "approved" ? (
              <>
                <button className="btn-primary text-xs" onClick={() => onPostNow(post.id)}>
                  Publish now
                </button>
                <button
                  className="btn-secondary text-xs"
                  onClick={() => (scheduleValue ? onSchedule(post.id, scheduleValue) : null)}
                >
                  Schedule
                </button>
                <button className="btn-secondary text-xs" onClick={() => onRevert(post.id, "pending")}>
                  Back to review
                </button>
              </>
            ) : null}

            {post.status === "scheduled" ? (
              <>
                <button className="btn-primary text-xs" onClick={() => onPostNow(post.id)}>
                  Publish now
                </button>
                <button className="btn-secondary text-xs" onClick={() => onRevert(post.id, "approved")}>
                  Unschedule
                </button>
              </>
            ) : null}

            {post.status === "draft" ? (
              <>
                <button className="btn-primary text-xs" onClick={() => onRevert(post.id, "pending")}>
                  Submit for approval
                </button>
              </>
            ) : null}

            {post.status === "posted" ? (
              <button className="btn-secondary text-xs" onClick={() => onRevert(post.id, "approved")}>
                Reopen
              </button>
            ) : null}

            <button
              className="btn-secondary text-xs text-red-300 hover:text-red-200"
              onClick={() => onDelete(post.id)}
            >
              Delete
            </button>
          </div>
        </div>
      </footer>
    </article>
  );
}

export function PostBoard() {
  const { posts, approvePost, schedulePost, postNow, revertPost, deletePost, renderPreview } =
    usePostWorkspace();

  const grouped = useMemo(() => {
    return posts.reduce<Record<PostStatus, Post[]>>(
      (acc, post) => {
        acc[post.status] = [...acc[post.status], post];
        return acc;
      },
      { draft: [], pending: [], approved: [], scheduled: [], posted: [] }
    );
  }, [posts]);

  return (
    <section className="space-y-5">
      <header className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold text-slate-100">Operational board</h2>
        <p className="text-sm text-slate-400">
          Track every post from draft to published. Approval is enforced before anything goes live.
        </p>
      </header>

      <div className="grid xl:grid-cols-5 lg:grid-cols-3 gap-4">
        {Object.entries(grouped).map(([status, items]) => {
          const meta = statusMeta[status as PostStatus];
          return (
            <section key={status} className="space-y-3">
              <header className="flex flex-col">
                <span className={clsx("text-xs uppercase tracking-wide", "text-slate-400")}>
                  {meta.title}
                </span>
                <span className="text-[11px] text-slate-500">{meta.description}</span>
              </header>
              <div className="space-y-3">
                {items.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    renderPreview={renderPreview}
                    onApprove={approvePost}
                    onSchedule={schedulePost}
                    onPostNow={postNow}
                    onRevert={revertPost}
                    onDelete={deletePost}
                  />
                ))}
                {!items.length ? (
                  <div className="card p-4 text-xs text-slate-500 border-dashed border-slate-800 text-center">
                    Nothing here yet.
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
