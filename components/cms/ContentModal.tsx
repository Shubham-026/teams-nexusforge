"use client";

import React, { useState, useEffect } from "react";
import { ContentItem, ContentType, ContentStatus } from "@/lib/types";
import { X, Check, AlertCircle } from "lucide-react";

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
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!initialData) {
      // auto-generate slug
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
<<<<<<< HEAD
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm transition-all duration-300">
      <div className="w-full max-w-lg rounded-lg border border-pastel-mint-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-lg transition-all duration-300">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800">
          <div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-white">
              {initialData ? "Edit Website Content" : "Create New Content"}
            </h3>
            <p className="text-xs text-slate-400 dark:text-neutral-500">
=======
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-carbon-950/70 p-3 sm:p-4 backdrop-blur-sm transition-all duration-300">
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-lg border border-pastel-mint-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-lg transition-all duration-300">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-carbon-800">
          <div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-carbon-100">
              {initialData ? "Edit Website Content" : "Create New Content"}
            </h3>
            <p className="text-xs text-slate-400 dark:text-carbon-500">
>>>>>>> main
              Publish and manage digital assets for nexusforgeagency.in
            </p>
          </div>
          <button
            onClick={onClose}
<<<<<<< HEAD
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-slate-500 dark:text-neutral-400 transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-peach-50 dark:hover:bg-pastel-peach-950/40 hover:text-pastel-peach-500"
=======
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-500 dark:text-carbon-400 transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-peach-50 dark:hover:bg-pastel-peach-500/20 hover:text-pastel-peach-500 dark:hover:text-pastel-peach-300"
>>>>>>> main
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
<<<<<<< HEAD
          <div className="mt-4 flex items-center gap-2 rounded-md border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-700 dark:text-rose-400">
=======
          <div className="mt-4 flex items-center gap-2 rounded-md border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 p-3 text-xs text-rose-700 dark:text-rose-300">
>>>>>>> main
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
<<<<<<< HEAD
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
            <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Next-Gen Web Design Systems for Enterprise"
<<<<<<< HEAD
              className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-950/40"
=======
              className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-500/20"
>>>>>>> main
            />
          </div>

          <div>
<<<<<<< HEAD
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
            <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
              URL Slug <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. web-design-systems-enterprise"
<<<<<<< HEAD
              className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm font-mono text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-950/40"
=======
              className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm font-mono text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-500/20"
>>>>>>> main
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
<<<<<<< HEAD
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                Content Category
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ContentType)}
<<<<<<< HEAD
                className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-slate-800 dark:text-neutral-100 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100"
=======
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-500/20"
>>>>>>> main
              >
                <option value="blog">Agency Blog Post</option>
                <option value="portfolio">Portfolio Showcase</option>
                <option value="case_study">Client Case Study</option>
                <option value="landing_copy">Landing Page Copy</option>
              </select>
            </div>

            <div>
<<<<<<< HEAD
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                Publishing Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
<<<<<<< HEAD
                className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-slate-800 dark:text-neutral-100 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100"
=======
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-500/20"
>>>>>>> main
              >
                <option value="draft">Draft (Private)</option>
                <option value="in_review">In Editorial Review</option>
                <option value="published">Published (Live)</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
<<<<<<< HEAD
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">
                Summary / Excerpt
              </label>
              <div className="flex items-center gap-1 rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 p-0.5">
=======
              <label className="text-xs font-semibold text-slate-700 dark:text-carbon-300">
                Summary / Excerpt
              </label>
              <div className="flex items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 p-0.5">
>>>>>>> main
                <button
                  type="button"
                  onClick={() => setActiveTab("edit")}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-all duration-300 ${
                    activeTab === "edit"
<<<<<<< HEAD
                      ? "bg-white dark:bg-neutral-700 text-slate-800 dark:text-white shadow-soft-sm"
                      : "text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200"
=======
                      ? "bg-white dark:bg-carbon-700 text-slate-800 dark:text-carbon-100 shadow-soft-sm"
                      : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-100"
>>>>>>> main
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("preview")}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-all duration-300 ${
                    activeTab === "preview"
<<<<<<< HEAD
                      ? "bg-white dark:bg-neutral-700 text-slate-800 dark:text-white shadow-soft-sm"
                      : "text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200"
=======
                      ? "bg-white dark:bg-carbon-700 text-slate-800 dark:text-carbon-100 shadow-soft-sm"
                      : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-100"
>>>>>>> main
                  }`}
                >
                  Preview
                </button>
              </div>
            </div>

            {activeTab === "edit" ? (
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief overview or teaser copy for the website..."
<<<<<<< HEAD
                className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100"
              />
            ) : (
              <div className="min-h-[86px] rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50/60 dark:bg-neutral-800/60 p-3 text-xs leading-relaxed text-slate-700 dark:text-neutral-300">
                {summary ? (
                  <p>{summary}</p>
                ) : (
                  <span className="italic text-slate-400 dark:text-neutral-500">No excerpt provided yet.</span>
=======
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-500/20"
              />
            ) : (
              <div className="min-h-[86px] rounded-md border border-slate-200 dark:border-carbon-800 bg-slate-50/60 dark:bg-carbon-950/60 p-3 text-xs leading-relaxed text-slate-700 dark:text-carbon-300">
                {summary ? (
                  <p>{summary}</p>
                ) : (
                  <span className="italic text-slate-400 dark:text-carbon-500">No excerpt provided yet.</span>
>>>>>>> main
                )}
              </div>
            )}
          </div>

<<<<<<< HEAD
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-2 text-xs font-medium text-slate-600 dark:text-neutral-300 transition-all duration-300 hover:scale-[1.02] hover:bg-slate-50 dark:hover:bg-neutral-700"
=======
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-carbon-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-4 py-2 text-xs font-medium text-slate-600 dark:text-carbon-300 transition-all duration-300 hover:scale-[1.02] hover:bg-slate-50 dark:hover:bg-carbon-700"
>>>>>>> main
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 rounded-md border border-pastel-mint-300 dark:border-pastel-mint-400/50 bg-pastel-mint-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-mint-400 hover:shadow-soft-md disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              <span>{loading ? "Saving..." : initialData ? "Save Changes" : "Create Item"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

