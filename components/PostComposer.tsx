'use client';

import { FormEvent, useEffect, useMemo, useState } from "react";
import { usePostWorkspace } from "../contexts/PostContext";
import { renderTemplate } from "../lib/template";

type VariableBag = Record<string, string>;

const initialBag: VariableBag = {};

export function PostComposer() {
  const { templates, createPostDraft } = usePostWorkspace();
  const [templateId, setTemplateId] = useState<string>(templates[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [notes, setNotes] = useState("");
  const [variables, setVariables] = useState<VariableBag>(initialBag);

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === templateId),
    [templates, templateId]
  );

  useEffect(() => {
    if (!templates.length) return;
    if (!templateId) {
      setTemplateId(templates[0].id);
      return;
    }
    const template = templates.find((tpl) => tpl.id === templateId);
    if (!template) {
      setTemplateId(templates[0].id);
    } else {
      const bag: VariableBag = {};
      template.variables.forEach((variable) => {
        bag[variable] = variables[variable] ?? "";
      });
      setVariables(bag);
    }
  }, [templates, templateId]);

  const handleVariableChange = (key: string, value: string) => {
    setVariables((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!templateId || !selectedTemplate) return;
    if (!title.trim()) return;

    createPostDraft({
      templateId,
      title,
      variables,
      scheduledFor: scheduledFor || undefined,
      notes: notes || undefined
    });

    setTitle("");
    setNotes("");
    setScheduledFor("");
    setVariables(
      selectedTemplate.variables.reduce<VariableBag>((acc, key) => {
        acc[key] = "";
        return acc;
      }, {})
    );
  };

  const preview = selectedTemplate
    ? renderTemplate(selectedTemplate.body, variables, "___")
    : "";

  return (
    <section className="card p-6 space-y-6">
      <header className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold text-slate-100">Create approval draft</h2>
        <p className="text-sm text-slate-400">
          Every submission enters the approval queue. You choose when to promote posts to published.
        </p>
      </header>

      {templates.length ? (
        <div className="grid lg:grid-cols-[2fr,1fr] gap-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="flex flex-col gap-2">
              <span className="text-sm text-slate-300">Template</span>
              <select
                value={templateId}
                onChange={(event) => setTemplateId(event.target.value)}
                className="bg-slate-900"
              >
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name} • {template.platform}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm text-slate-300">Campaign title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Spring launch teaser"
                required
              />
            </label>

            <div className="grid md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-2">
                <span className="text-sm text-slate-300">Schedule (optional)</span>
                <input
                  value={scheduledFor}
                  onChange={(event) => setScheduledFor(event.target.value)}
                  type="datetime-local"
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-sm text-slate-300">Internal notes</span>
                <input
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Context for approver"
                />
              </label>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm text-slate-300">Variables</h3>
              <div className="grid md:grid-cols-2 gap-3">
                {selectedTemplate?.variables.map((variable) => (
                  <label key={variable} className="flex flex-col gap-2 text-sm">
                    <span className="text-slate-400">{`{{${variable}}}`}</span>
                    <textarea
                      rows={2}
                      value={variables[variable] ?? ""}
                      onChange={(event) => handleVariableChange(variable, event.target.value)}
                      placeholder={`Text for ${variable}`}
                    />
                  </label>
                ))}
                {!selectedTemplate?.variables.length ? (
                  <p className="text-sm text-slate-500">
                    This template has no placeholders. Use the summary to brief your approver.
                  </p>
                ) : null}
              </div>
            </div>

            <button type="submit" className="btn-primary">
              Submit for approval
            </button>
          </form>

          <aside className="bg-slate-950 border border-slate-900 rounded-xl p-5 space-y-4">
            <header>
              <span className="text-xs uppercase tracking-wide text-brand-300">
                Live preview
              </span>
              <h3 className="text-lg font-semibold text-slate-100 mt-2">
                {selectedTemplate?.platform ?? "Select a template"}
              </h3>
            </header>
            <div className="bg-slate-900/60 rounded-lg p-4 text-sm text-slate-200 whitespace-pre-wrap min-h-[160px]">
              {preview || "Fill in the variables to generate your social post."}
            </div>
            {notes ? (
              <section>
                <h4 className="text-xs uppercase tracking-wide text-slate-500 mb-2">
                  Approver notes
                </h4>
                <p className="text-sm text-slate-300">{notes}</p>
              </section>
            ) : null}
          </aside>
        </div>
      ) : (
        <p className="text-sm text-slate-400">
          Add a template first to start drafting content for approval.
        </p>
      )}
    </section>
  );
}
