"use client";

import React, { useState, useEffect } from "react";
import { ContentItem, ContentType, ContentStatus } from "@/lib/types";
import { Drawer } from "@/components/ui/Drawer";
import { Check, AlertCircle } from "lucide-react";

interface ContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<ContentItem>) => Promise<void>;
  initialData?: ContentItem | null;
}

export const ContentModal: React.FC<ContentModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState<ContentType>("blog");
  const [status, setStatus] = useState<ContentStatus>("draft");
  const [summary, setSummary] = useState("");
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setSlug(initialData.slug);
      setType(initialData.type);
      setStatus(initialData.status);
      setSummary(initialData.summary || "");
    } else {
      setTitle("");
      setSlug("");
      setType("blog");
      setStatus("draft");
      setSummary("");
    }
    setActiveTab("edit");
    setError(null);
  }, [initialData, isOpen]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!initialData) {
      const generatedSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      setSlug(generatedSlug);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !slug.trim()) {
      setError("Title and slug are required");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onSubmit({
        title,
        slug,
        type,
        status,
        summary: summary.trim() ? summary : null,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to save content item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Drawer
      open={isOpen}
      onClose={onClose}
      title={initialData ? "Edit Website Content" : "New Website Content"}
      subtitle="Admin/CTO content pipeline for nexusforgeagency.in"
      widthClass="max-w-xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="nf-btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            form="cms-content-form"
            disabled={loading}
            className="nf-btn-primary"
          >
            {loading ? (
              <span>Saving…</span>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{initialData ? "Save changes" : "Publish entry"}</span>
              </>
            )}
          </button>
        </div>
      }
    >
      <div className="mb-4 inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab("edit")}
          className={`rounded-md px-3 py-1 font-medium transition-colors ${
            activeTab === "edit" ? "bg-surface-elevated text-ink" : "text-ink-muted hover:text-ink"
          }`}
        >
          Write
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("preview")}
          className={`rounded-md px-3 py-1 font-medium transition-colors ${
            activeTab === "preview"
              ? "bg-surface-elevated text-ink"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Preview
        </button>
      </div>

      <form id="cms-content-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-pastel-rose-border bg-pastel-rose-bg p-3 text-xs text-pastel-rose-ink">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {activeTab === "edit" ? (
          <>
            <div>
              <label htmlFor="cms-title" className="mb-1 block text-xs font-medium text-ink-2">
                Title
              </label>
              <input
                id="cms-title"
                type="text"
                placeholder="e.g., Designing Modern Operations Portals"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                required
                className="nf-input"
              />
            </div>

            <div>
              <label htmlFor="cms-slug" className="mb-1 block text-xs font-medium text-ink-2">
                URL Slug
              </label>
              <div className="flex items-center overflow-hidden rounded-lg border border-hairline bg-surface-elevated focus-within:border-[var(--focus-ring)]">
                <span className="border-r border-hairline bg-surface px-3 py-2 font-mono text-xs text-ink-muted">
                  /
                </span>
                <input
                  id="cms-slug"
                  type="text"
                  placeholder="designing-operations-portals"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                  className="w-full bg-transparent px-3 py-2 font-mono text-xs text-ink focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cms-type" className="mb-1 block text-xs font-medium text-ink-2">
                  Type
                </label>
                <select
                  id="cms-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as ContentType)}
                  className="nf-input"
                >
                  <option value="blog">Blog Post</option>
                  <option value="portfolio">Portfolio</option>
                  <option value="case_study">Case Study</option>
                  <option value="landing_copy">Landing Copy</option>
                </select>
              </div>

              <div>
                <label htmlFor="cms-status" className="mb-1 block text-xs font-medium text-ink-2">
                  Status
                </label>
                <select
                  id="cms-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ContentStatus)}
                  className="nf-input"
                >
                  <option value="draft">Draft</option>
                  <option value="in_review">In Review</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="cms-summary" className="mb-1 block text-xs font-medium text-ink-2">
                Summary &amp; Markdown Body
              </label>
              <textarea
                id="cms-summary"
                rows={8}
                placeholder="Write article excerpt or content body…"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="nf-input resize-y font-mono text-xs"
              />
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-hairline bg-surface p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="nf-badge border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink capitalize">
                {type.replace("_", " ")}
              </span>
              <span className="font-mono">/{slug || "untitled"}</span>
            </div>
            <h3 className="text-lg font-semibold text-ink">{title || "Untitled entry"}</h3>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-ink-2">
              {summary || "No content body provided yet."}
            </p>
          </div>
        )}
      </form>
    </Drawer>
  );
};
