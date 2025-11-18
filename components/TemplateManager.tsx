'use client';

import { FormEvent, useMemo, useState } from "react";
import { Template, usePostWorkspace } from "../contexts/PostContext";
import { extractVariables } from "../lib/template";
import clsx from "clsx";

type TemplateFormState = {
  name: string;
  platform: string;
  summary: string;
  body: string;
};

const emptyState: TemplateFormState = {
  name: "",
  platform: "",
  summary: "",
  body: ""
};

function TemplateCard({
  template,
  onEdit,
  onDelete
}: {
  template: Template;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <article className="card p-5 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-100">{template.name}</h3>
          <p className="text-sm text-slate-400">{template.platform}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => onEdit(template.id)}>
            Edit
          </button>
          <button
            className="btn-secondary text-red-300 hover:text-red-200 hover:bg-slate-800/70"
            onClick={() => onDelete(template.id)}
          >
            Delete
          </button>
        </div>
      </header>
      <p className="text-sm text-slate-300 leading-relaxed">{template.summary}</p>
      <section className="bg-slate-950/70 border border-slate-800 rounded-lg p-4 text-sm text-slate-200 whitespace-pre-wrap">
        {template.body}
      </section>
      <footer>
        <h4 className="text-xs uppercase tracking-wide text-slate-500 mb-2">
          Variables
        </h4>
        <div className="flex flex-wrap gap-2">
          {template.variables.length ? (
            template.variables.map((variable) => (
              <span
                key={variable}
                className="px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-xs text-slate-200"
              >
                {`{{${variable}}}`}
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-500">None</span>
          )}
        </div>
      </footer>
    </article>
  );
}

export function TemplateManager() {
  const {
    templates,
    posts,
    createTemplate,
    updateTemplate,
    removeTemplate
  } = usePostWorkspace();
  const [formState, setFormState] = useState<TemplateFormState>(emptyState);
  const [editingId, setEditingId] = useState<string | null>(null);
  const variablesPreview = useMemo(() => extractVariables(formState.body), [formState.body]);

  const resetForm = () => {
    setFormState(emptyState);
    setEditingId(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formState.name.trim() || !formState.body.trim()) {
      return;
    }

    if (editingId) {
      updateTemplate(editingId, formState);
    } else {
      createTemplate(formState);
    }
    resetForm();
  };

  const handleEdit = (id: string) => {
    const template = templates.find((tpl) => tpl.id === id);
    if (!template) return;
    setEditingId(id);
    setFormState({
      name: template.name,
      platform: template.platform,
      summary: template.summary,
      body: template.body
    });
  };

  const handleDelete = (id: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Deleting this template removes related drafts. Continue?")
    ) {
      return;
    }
    removeTemplate(id);
    if (editingId === id) {
      resetForm();
    }
  };

  const templateUsage = useMemo(() => {
    return templates.reduce<Record<string, number>>((acc, template) => {
      acc[template.id] = posts.filter((post) => post.templateId === template.id).length;
      return acc;
    }, {});
  }, [templates, posts]);

  return (
    <section className="grid lg:grid-cols-3 gap-8">
      <form onSubmit={handleSubmit} className="card p-6 space-y-5 lg:col-span-1">
        <header>
          <h2 className="text-xl font-semibold text-slate-100">
            {editingId ? "Update Template" : "Create Template"}
          </h2>
          <p className="text-sm text-slate-400">
            Craft reusable blueprints with variables. Posts must be approved before publishing.
          </p>
        </header>

        <div className="space-y-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm text-slate-300">Template name</span>
            <input
              value={formState.name}
              onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Launch Teaser"
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-slate-300">Primary platform</span>
            <input
              value={formState.platform}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, platform: event.target.value }))
              }
              placeholder="LinkedIn"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-slate-300">Summary</span>
            <textarea
              value={formState.summary}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, summary: event.target.value }))
              }
              placeholder="Short teaser for new releases."
              rows={2}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-slate-300">Template body</span>
            <textarea
              value={formState.body}
              onChange={(event) => setFormState((prev) => ({ ...prev, body: event.target.value }))}
              placeholder="We just shipped {{feature}}..."
              rows={8}
              required
            />
          </label>
        </div>

        <footer className="flex flex-col gap-4">
          <div>
            <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Variables</h3>
            <div className="flex flex-wrap gap-2">
              {variablesPreview.length ? (
                variablesPreview.map((variable) => (
                  <span
                    key={variable}
                    className="px-3 py-1 rounded-full border border-slate-700 text-xs text-slate-200"
                  >
                    {`{{${variable}}}`}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">Add placeholders like &#123;&#123;cta_url&#125;&#125; inside the body.</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" className={clsx("btn-primary", { "w-full": true })}>
              {editingId ? "Save changes" : "Create template"}
            </button>
            {editingId ? (
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            ) : null}
          </div>
        </footer>
      </form>

      <div className="lg:col-span-2 space-y-4">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-100">Template library</h2>
          <span className="text-xs uppercase tracking-wide text-slate-500">
            {templates.length} saved
          </span>
        </header>
        <div className="grid md:grid-cols-2 gap-4">
          {templates.map((template) => (
            <div key={template.id} className="relative">
              {templateUsage[template.id] ? (
                <span className="absolute top-3 right-3 bg-brand-500/20 text-brand-200 text-[11px] px-2 py-1 rounded-full">
                  {templateUsage[template.id]} draft
                  {templateUsage[template.id] > 1 ? "s" : ""} linked
                </span>
              ) : null}
              <TemplateCard template={template} onEdit={handleEdit} onDelete={handleDelete} />
            </div>
          ))}
          {!templates.length ? (
            <div className="card p-6 text-sm text-slate-400">
              No templates yet. Start by crafting your first blueprint on the left.
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
