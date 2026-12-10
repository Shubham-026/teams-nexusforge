"use client";

import React, { useState, useEffect } from "react";
import { CRMLead, LeadStatus, TeamMember } from "@/lib/types";
import {
  getCRMLeads,
  createCRMLead,
  updateCRMLeadStatus,
  deleteCRMLead,
  getTeamMembers,
} from "@/lib/supabase";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  Briefcase,
  Plus,
  Mail,
  Phone,
  Trash2,
  Kanban,
  List,
} from "lucide-react";

const PIPELINE_COLUMNS: { id: LeadStatus; title: string; badgeStyle: string }[] = [
  {
    id: "new",
    title: "New Inquiries",
    badgeStyle: "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink",
  },
  {
    id: "contacted",
    title: "Discovery",
    badgeStyle: "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink",
  },
  {
    id: "proposal_sent",
    title: "Proposal Sent",
    badgeStyle: "border-pastel-peach-border bg-pastel-peach-bg text-pastel-peach-ink",
  },
  {
    id: "negotiation",
    title: "Negotiation",
    badgeStyle: "border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink",
  },
  {
    id: "won",
    title: "Closed Won",
    badgeStyle: "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink",
  },
];

export const CRMBoard: React.FC = () => {
  useAuth();
  const { success, error: toastError, info } = useToast();
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"board" | "table">("board");
  const [mobileStage, setMobileStage] = useState<"all" | LeadStatus>("all");

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [value, setValue] = useState<string>("5000");
  const [assignedTo, setAssignedTo] = useState("");
  const [notes, setNotes] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [leadsData, membersData] = await Promise.all([getCRMLeads(), getTeamMembers()]);
      setLeads(leadsData);
      setMembers(membersData);
    } catch (err: any) {
      toastError("Failed to load CRM data", err?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createCRMLead({
        company_name: companyName,
        contact_person: contactPerson,
        email,
        phone: phone || null,
        value: parseFloat(value) || 0,
        status: "new",
        assigned_to: assignedTo || null,
        notes: notes || null,
      });

      success("New lead added", "Opportunity created in sales pipeline.");
      setIsDrawerOpen(false);
      setCompanyName("");
      setContactPerson("");
      setEmail("");
      setPhone("");
      setValue("5000");
      setNotes("");
      await fetchData();
    } catch (err: any) {
      toastError("Failed to create lead", err?.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveStatus = async (leadId: string, nextStatus: LeadStatus) => {
    try {
      await updateCRMLeadStatus(leadId, nextStatus);
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status: nextStatus } : l))
      );
      success("Stage updated", `Moved to ${nextStatus.replace("_", " ")}`);
    } catch (err: any) {
      toastError("Stage update failed", err?.message);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    try {
      await deleteCRMLead(leadId);
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      info("Lead removed", "Opportunity deleted from CRM.");
    } catch (err: any) {
      toastError("Delete failed", err?.message);
    }
  };

  const totalPipelineValue = leads.reduce((acc, l) => acc + (Number(l.value) || 0), 0);
  const wonDeals = leads.filter((l) => l.status === "won");
  const wonValue = wonDeals.reduce((acc, l) => acc + (Number(l.value) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Sales Pipeline
          </h2>
          <p className="text-xs text-ink-2">
            Track opportunities from discovery through closed revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                viewMode === "board"
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Stages</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                viewMode === "table"
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Ledger</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="nf-btn-sky"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New lead</span>
          </button>
        </div>
      </div>

      {/* Telemetry Strip */}
      <div className="grid grid-cols-3 border-y border-hairline divide-x divide-hairline">
        <div className="py-3.5 pr-4">
          <p className="text-xs text-ink-muted">Pipeline Value</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-ink">
            ₹{totalPipelineValue.toLocaleString()}
          </p>
        </div>
        <div className="py-3.5 px-4 sm:px-5">
          <p className="text-xs text-ink-muted">Active Deals</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-pastel-sky-ink">
            {leads.length}
          </p>
        </div>
        <div className="py-3.5 pl-4 sm:pl-5">
          <p className="text-xs text-ink-muted">Closed Revenue</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-pastel-mint-ink">
            ₹{wonValue.toLocaleString()}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 w-full rounded bg-surface-subtle" />
          ))}
        </div>
      ) : leads.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No deals in pipeline"
          description="Add a prospective client or push leads directly from Outreach."
          actionLabel="New lead"
          onAction={() => setIsDrawerOpen(true)}
          accent="sky"
        />
      ) : viewMode === "table" ? (
        <div className="overflow-x-auto">
          <table className="nf-table">
            <thead>
              <tr>
                <th>Company &amp; Contact</th>
                <th>Contact Details</th>
                <th>Value</th>
                <th>Stage</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id}>
                  <td>
                    <p className="font-medium text-ink">{lead.company_name}</p>
                    <p className="text-[11px] text-ink-muted">{lead.contact_person}</p>
                  </td>
                  <td className="text-xs text-ink-2">
                    <div className="space-y-0.5">
                      <a href={`mailto:${lead.email}`} className="block hover:text-ink">
                        {lead.email}
                      </a>
                      {lead.phone && (
                        <span className="font-mono text-[11px] text-ink-muted">
                          {lead.phone}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="font-mono text-xs font-medium text-ink tabular-nums">
                    ₹{(Number(lead.value) || 0).toLocaleString()}
                  </td>
                  <td>
                    <select
                      aria-label={`Stage for ${lead.company_name}`}
                      value={lead.status}
                      onChange={(e) => handleMoveStatus(lead.id, e.target.value as LeadStatus)}
                      className="rounded-md border border-hairline bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink focus:border-[var(--focus-ring)] focus:outline-none"
                    >
                      {PIPELINE_COLUMNS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                      <option value="lost">Lost</option>
                    </select>
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteLead(lead.id)}
                      aria-label={`Delete ${lead.company_name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-pastel-rose-bg hover:text-pastel-rose-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:hidden">
            <button
              type="button"
              onClick={() => setMobileStage("all")}
              className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium ${
                mobileStage === "all"
                  ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink"
                  : "border-hairline bg-surface-elevated text-ink-2"
              }`}
            >
              All ({leads.length})
            </button>
            {PIPELINE_COLUMNS.map((c) => {
              const count = leads.filter((l) => l.status === c.id).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setMobileStage(c.id)}
                  className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    mobileStage === c.id ? c.badgeStyle : "border-hairline bg-surface-elevated text-ink-2"
                  }`}
                >
                  {c.title} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5 items-start">
            {PIPELINE_COLUMNS.filter(
              (col) => mobileStage === "all" || col.id === mobileStage
            ).map((col) => {
              const colLeads = leads.filter((l) => l.status === col.id);
              const colTotal = colLeads.reduce((acc, l) => acc + (Number(l.value) || 0), 0);

              return (
                <div
                  key={col.id}
                  className="flex flex-col rounded-xl border border-hairline bg-surface p-3 min-h-[300px]"
                >
                  <div className="flex items-center justify-between border-b border-hairline pb-2.5 mb-3">
                    <div>
                      <h3 className="text-xs font-semibold text-ink">{col.title}</h3>
                      <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                        ₹{colTotal.toLocaleString()}
                      </p>
                    </div>
                    <span className={`nf-badge tabular-nums ${col.badgeStyle}`}>
                      {colLeads.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {colLeads.length === 0 ? (
                      <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-hairline text-[11px] text-ink-muted">
                        No leads
                      </div>
                    ) : (
                      colLeads.map((lead) => (
                        <div
                          key={lead.id}
                          className="group rounded-lg border border-hairline bg-surface-elevated p-3 transition-colors hover:border-hairline-strong"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-ink leading-snug">
                              {lead.company_name}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleDeleteLead(lead.id)}
                              aria-label={`Delete ${lead.company_name}`}
                              className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-ink-muted hover:text-pastel-rose-ink"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <p className="mt-0.5 text-[11px] text-ink-2">{lead.contact_person}</p>

                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                            <span className="font-mono font-semibold text-ink tabular-nums">
                              ₹{(Number(lead.value) || 0).toLocaleString()}
                            </span>
                            <a
                              href={`mailto:${lead.email}`}
                              aria-label={`Email ${lead.contact_person}`}
                              className="hover:text-ink"
                            >
                              <Mail className="h-3 w-3" />
                            </a>
                            {lead.phone && (
                              <a
                                href={`tel:${lead.phone}`}
                                aria-label={`Call ${lead.contact_person}`}
                                className="hover:text-ink"
                              >
                                <Phone className="h-3 w-3" />
                              </a>
                            )}
                          </div>

                          <select
                            aria-label={`Move ${lead.company_name}`}
                            value={lead.status}
                            onChange={(e) =>
                              handleMoveStatus(lead.id, e.target.value as LeadStatus)
                            }
                            className="mt-2.5 w-full rounded border border-hairline bg-surface px-2 py-1 text-[11px] font-medium text-ink focus:border-[var(--focus-ring)] focus:outline-none"
                          >
                            {PIPELINE_COLUMNS.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.title}
                              </option>
                            ))}
                            <option value="lost">Lost</option>
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Slide-over Drawer for Creating Lead */}
      <Drawer
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Add Prospective Client"
        subtitle="Create a new pipeline opportunity."
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="nf-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="crm-create-lead-form"
              disabled={submitting}
              className="nf-btn-sky"
            >
              {submitting ? "Creating…" : "Create Opportunity"}
            </button>
          </div>
        }
      >
        <form id="crm-create-lead-form" onSubmit={handleCreateLead} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="lead-company" className="mb-1 block text-xs font-medium text-ink-2">
                Company name
              </label>
              <input
                id="lead-company"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Ventures"
                className="nf-input"
              />
            </div>

            <div>
              <label htmlFor="lead-contact" className="mb-1 block text-xs font-medium text-ink-2">
                Contact person
              </label>
              <input
                id="lead-contact"
                type="text"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Jane Doe"
                className="nf-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="lead-email" className="mb-1 block text-xs font-medium text-ink-2">
                Email
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@acme.com"
                className="nf-input"
              />
            </div>

            <div>
              <label htmlFor="lead-phone" className="mb-1 block text-xs font-medium text-ink-2">
                Phone
              </label>
              <input
                id="lead-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="nf-input font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="lead-value" className="mb-1 block text-xs font-medium text-ink-2">
                Est. Deal Value (₹)
              </label>
              <input
                id="lead-value"
                type="number"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="25000"
                className="nf-input font-mono"
              />
            </div>

            <div>
              <label htmlFor="lead-owner" className="mb-1 block text-xs font-medium text-ink-2">
                Assign owner
              </label>
              <select
                id="lead-owner"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="nf-input"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="lead-notes" className="mb-1 block text-xs font-medium text-ink-2">
              Project scope &amp; notes
            </label>
            <textarea
              id="lead-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summary of client goals or required deliverables…"
              className="nf-input resize-none"
            />
          </div>
        </form>
      </Drawer>
    </div>
  );
};
