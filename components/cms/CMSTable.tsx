"use client";

import React, { useState, useEffect } from "react";
import { ContentItem, ContentType, ContentStatus } from "@/lib/types";
import { ContentModal } from "./ContentModal";
import { CMSTableSkeleton } from "./CMSTableSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/context/ToastContext";
import {
  getContentItems,
  createContentItem,
  updateContentItem,
  deleteContentItem,
} from "@/lib/supabase";
import { FileText, Plus, Search, Edit2, Trash2, Eye } from "lucide-react";

const typeBadges: Record<ContentType, { label: string; style: string }> = {
  blog: {
    label: "Blog Post",
    style: "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink",
  },
  portfolio: {
    label: "Portfolio",
    style: "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink",
  },
  case_study: {
    label: "Case Study",
    style: "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink",
  },
  landing_copy: {
    label: "Landing Copy",
    style: "border-pastel-peach-border bg-pastel-peach-bg text-pastel-peach-ink",
  },
};

const statusBadges: Record<ContentStatus, { label: string; style: string }> = {
  published: {
    label: "Published",
    style: "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink",
  },
  in_review: {
    label: "In Review",
    style: "border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink",
  },
  draft: {
    label: "Draft",
    style: "border-hairline bg-surface text-ink-2",
  },
};

export const CMSTable: React.FC = () => {
  const toast = useToast();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const saveToLocal = (newItems: ContentItem[]) => {
    try {
      localStorage.setItem("nexusforge_cms_items", JSON.stringify(newItems));
    } catch (e) {
      console.warn("Could not save to localStorage:", e);
    }
  };

  useEffect(() => {
    let mounted = true;

    try {
      const cached = localStorage.getItem("nexusforge_cms_items");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          const userOnly = parsed.filter(
            (i) => !["content-01", "content-02", "content-03", "content-04"].includes(i.id)
          );
          setItems(userOnly);
        }
      }
    } catch {}

    async function loadContent() {
      try {
        const remote = await getContentItems();
        if (mounted) {
          setItems(remote || []);
          saveToLocal(remote || []);
        }
      } catch (err) {
        console.warn("Supabase content load error:", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    loadContent();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCreateOrUpdate = async (itemData: Partial<ContentItem>) => {
    if (editingItem) {
      const updated = {
        ...editingItem,
        ...itemData,
        updated_at: new Date().toISOString(),
      } as ContentItem;

      const newItems = items.map((i) => (i.id === editingItem.id ? updated : i));
      setItems(newItems);
      saveToLocal(newItems);
      toast.success("Content updated", `"${itemData.title || editingItem.title}" saved`);

      try {
        await updateContentItem(editingItem.id, itemData);
      } catch (err) {
        console.warn("Updated locally:", err);
      }
    } else {
      const tempId = `content-${Date.now()}`;
      const newItem: ContentItem = {
        id: tempId,
        title: itemData.title || "",
        slug: itemData.slug || "",
        type: itemData.type || "blog",
        status: itemData.status || "draft",
        summary: itemData.summary || null,
        author_id: "agency-admin",
        author_name: "Agency Staff",
        views_count: 0,
        published_at: itemData.status === "published" ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      };

      const newItems = [newItem, ...items];
      setItems(newItems);
      saveToLocal(newItems);
      toast.success("Content created", `"${itemData.title}" added to catalog`);

      try {
        const created = await createContentItem(itemData);
        if (created && created.id) {
          const finalized = newItems.map((i) => (i.id === tempId ? created : i));
          setItems(finalized);
          saveToLocal(finalized);
        }
      } catch (err) {
        console.warn("Created locally:", err);
      }
    }
    setEditingItem(null);
  };

  const handleDelete = async (id: string) => {
    const previous = [...items];
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    saveToLocal(updated);

    try {
      await deleteContentItem(id);
      toast.success("Content removed", "Deleted from CMS catalog");
    } catch (err: any) {
      setItems(previous);
      saveToLocal(previous);
      toast.error("Delete failed", err?.message || "Could not delete content");
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.slug.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType ? item.type === selectedType : true;
    const matchesStatus = selectedStatus ? item.status === selectedStatus : true;
    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Website Content CMS
          </h1>
          <p className="mt-1 text-xs text-ink-2">
            Publish blog articles, portfolio work, and landing copy for nexusforgeagency.in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setIsModalOpen(true);
          }}
          className="nf-btn-primary self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New content</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center border-y border-hairline py-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
          <input
            type="text"
            placeholder="Search title or slug…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="nf-input pl-9"
          />
        </div>

        <select
          aria-label="Filter content type"
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="nf-input sm:w-44"
        >
          <option value="">All types</option>
          <option value="blog">Blog Post</option>
          <option value="portfolio">Portfolio</option>
          <option value="case_study">Case Study</option>
          <option value="landing_copy">Landing Copy</option>
        </select>

        <select
          aria-label="Filter content status"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="nf-input sm:w-40"
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="in_review">In Review</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {isLoading ? (
        <CMSTableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No content entries"
          description="Create your first blog article, case study, or portfolio entry."
          actionLabel="New content"
          onAction={() => {
            setEditingItem(null);
            setIsModalOpen(true);
          }}
          accent="lavender"
        />
      ) : filteredItems.length === 0 ? (
        <div className="border-y border-hairline py-10 text-center text-xs text-ink-muted">
          No entries match the active filters.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="nf-table">
            <thead>
              <tr>
                <th>Title &amp; Slug</th>
                <th>Type</th>
                <th>Status</th>
                <th>Author</th>
                <th>Views</th>
                <th>Updated</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const tBadge = typeBadges[item.type] || typeBadges.blog;
                const sBadge = statusBadges[item.status] || statusBadges.draft;

                return (
                  <tr key={item.id}>
                    <td className="max-w-xs">
                      <p className="font-medium text-ink truncate">{item.title}</p>
                      <p className="font-mono text-[11px] text-ink-muted truncate">/{item.slug}</p>
                    </td>
                    <td>
                      <span className={`nf-badge ${tBadge.style}`}>{tBadge.label}</span>
                    </td>
                    <td>
                      <span className={`nf-badge ${sBadge.style}`}>{sBadge.label}</span>
                    </td>
                    <td className="text-ink-2">{item.author_name || "Agency Staff"}</td>
                    <td className="font-mono text-xs text-ink-2 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3 text-ink-muted" />
                        {Number(item.views_count || 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {new Date(item.updated_at).toLocaleDateString()}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setIsModalOpen(true);
                          }}
                          aria-label={`Edit ${item.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-2 hover:bg-surface hover:text-ink"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-pastel-rose-bg hover:text-pastel-rose-ink"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ContentModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleCreateOrUpdate}
        initialData={editingItem}
      />
    </div>
  );
};
