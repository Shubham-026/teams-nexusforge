"use client";

import React, { useState, useEffect } from "react";
import { CRMLead, LeadStatus, TeamMember } from "@/lib/types";
import { getCRMLeads, createCRMLead, updateCRMLeadStatus, deleteCRMLead, getTeamMembers } from "@/lib/supabase";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  Briefcase,
  Plus,
  Mail,
  Phone,
  IndianRupee,
  Building,
  User as UserIcon,
  X,
  Trash2,
  ArrowRight,
  TrendingUp,
  Target,
  CheckCircle,
} from "lucide-react";

const PIPELINE_COLUMNS: { id: LeadStatus; title: string; color: string; badgeBg: string }[] = [
<<<<<<< HEAD
  { id: "new", title: "New Inquiries", color: "border-pastel-lavender-300", badgeBg: "bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-600 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-800/60" },
  { id: "contacted", title: "Outreach & Discovery", color: "border-pastel-sky-300", badgeBg: "bg-pastel-sky-50 dark:bg-pastel-sky-950/50 text-pastel-sky-600 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-800/60" },
  { id: "proposal_sent", title: "Proposal Sent", color: "border-pastel-peach-300", badgeBg: "bg-pastel-peach-50 dark:bg-pastel-peach-950/50 text-pastel-peach-600 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-800/60" },
  { id: "negotiation", title: "Negotiation", color: "border-amber-300", badgeBg: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60" },
  { id: "won", title: "Closed Won 🎉", color: "border-pastel-mint-300", badgeBg: "bg-pastel-mint-50 dark:bg-pastel-mint-950/50 text-pastel-mint-600 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-800/60" },
=======
  { id: "new", title: "New Inquiries", color: "border-pastel-lavender-300", badgeBg: "bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-600 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-400/30" },
  { id: "contacted", title: "Outreach & Discovery", color: "border-pastel-sky-300", badgeBg: "bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-pastel-sky-600 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-400/30" },
  { id: "proposal_sent", title: "Proposal Sent", color: "border-pastel-peach-300", badgeBg: "bg-pastel-peach-50 dark:bg-pastel-peach-500/15 text-pastel-peach-600 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-400/30" },
  { id: "negotiation", title: "Negotiation", color: "border-amber-300", badgeBg: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-400/30" },
  { id: "won", title: "Closed Won", color: "border-pastel-mint-300", badgeBg: "bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-600 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-400/30" },
>>>>>>> main
];

export const CRMBoard: React.FC = () => {
  const { role } = useAuth();
  const { success, error: toastError, info } = useToast();
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileStage, setMobileStage] = useState<"all" | LeadStatus>("all");

  // New Lead Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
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
      const [leadsData, membersData] = await Promise.all([
        getCRMLeads(),
        getTeamMembers(),
      ]);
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

      success("New Lead Added", "Opportunity created in sales pipeline.");
      setIsModalOpen(false);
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
      success("Stage Updated", `Lead moved to ${nextStatus.replace("_", " ")}`);
    } catch (err: any) {
      toastError("Stage Update Failed", err?.message);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    try {
      await deleteCRMLead(leadId);
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      info("Lead Removed", "Opportunity deleted from CRM.");
    } catch (err: any) {
      toastError("Delete Failed", err?.message);
    }
  };

  // Pipeline metrics
  const totalPipelineValue = leads.reduce((acc, l) => acc + (Number(l.value) || 0), 0);
  const wonDeals = leads.filter((l) => l.status === "won");
  const wonValue = wonDeals.reduce((acc, l) => acc + (Number(l.value) || 0), 0);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
<<<<<<< HEAD
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Sales CRM & Lead Pipeline
            </h1>
            <span className="rounded-md border border-pastel-sky-200 bg-pastel-sky-50 dark:bg-pastel-sky-950/40 dark:border-pastel-sky-800/50 px-2 py-0.5 text-xs font-semibold text-pastel-sky-600 dark:text-pastel-sky-300">
              Sales / Executive Access
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
=======
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-carbon-100">
              Sales CRM & Lead Pipeline
            </h1>
            <span className="rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 px-2 py-0.5 text-xs font-semibold text-pastel-sky-600 dark:text-pastel-sky-300">
              Sales / Executive Access
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-carbon-400">
>>>>>>> main
            Client acquisition tracking, project proposals, and revenue pipeline for NexusForge Agency.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-pastel-sky-300 dark:border-pastel-sky-400/50 bg-pastel-sky-500 px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-sky-400 hover:shadow-md active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>Add Prospective Client</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
<<<<<<< HEAD
        <div className="rounded-lg border border-pastel-sky-200 dark:border-pastel-sky-900/50 bg-pastel-sky-50/70 dark:bg-neutral-900/60 p-4 shadow-soft-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-neutral-300">
=======
        <div className="rounded-lg border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50/70 dark:bg-carbon-900 p-4 shadow-soft-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-carbon-300">
>>>>>>> main
            <span>Total Pipeline Value</span>
            <TrendingUp className="h-4 w-4 text-pastel-sky-500 dark:text-pastel-sky-300" />
          </div>
<<<<<<< HEAD
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            ₹{totalPipelineValue.toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-neutral-400 font-medium">
=======
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-carbon-100">
            ₹{totalPipelineValue.toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-carbon-400 font-medium">
>>>>>>> main
            Across {leads.length} active opportunities
          </p>
        </div>

<<<<<<< HEAD
        <div className="rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-900/50 bg-pastel-mint-50/70 dark:bg-neutral-900/60 p-4 shadow-soft-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-neutral-300">
=======
        <div className="rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50/70 dark:bg-carbon-900 p-4 shadow-soft-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-carbon-300">
>>>>>>> main
            <span>Closed Won Revenue</span>
            <CheckCircle className="h-4 w-4 text-pastel-mint-500 dark:text-pastel-mint-300" />
          </div>
<<<<<<< HEAD
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            ₹{wonValue.toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11px] text-pastel-mint-600 dark:text-pastel-mint-400 font-medium">
=======
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-carbon-100">
            ₹{wonValue.toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11px] text-pastel-mint-600 dark:text-pastel-mint-300 font-medium">
>>>>>>> main
            {wonDeals.length} contracts signed
          </p>
        </div>

<<<<<<< HEAD
        <div className="rounded-lg border border-pastel-lavender-200 dark:border-pastel-lavender-900/50 bg-pastel-lavender-50/70 dark:bg-neutral-900/60 p-4 shadow-soft-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-neutral-300">
=======
        <div className="rounded-lg border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50/70 dark:bg-carbon-900 p-4 shadow-soft-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-carbon-300">
>>>>>>> main
            <span>Active Prospects</span>
            <Target className="h-4 w-4 text-pastel-lavender-500 dark:text-pastel-lavender-300" />
          </div>
<<<<<<< HEAD
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {leads.filter((l) => l.status !== "won" && l.status !== "lost").length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-neutral-400 font-medium">
=======
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-carbon-100">
            {leads.filter((l) => l.status !== "won" && l.status !== "lost").length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-carbon-400 font-medium">
>>>>>>> main
            Currently in negotiation / outreach
          </p>
        </div>
      </div>

      {/* Mobile Stage Switcher Pills */}
      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setMobileStage("all")}
          className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-all ${
            mobileStage === "all"
              ? "border-pastel-sky-400 bg-pastel-sky-50 dark:bg-pastel-sky-500/20 text-pastel-sky-600 dark:text-pastel-sky-200 shadow-soft-sm"
              : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 text-slate-600 dark:text-carbon-300"
          }`}
        >
          All Stages ({leads.length})
        </button>
        {PIPELINE_COLUMNS.map((col) => {
          const count = leads.filter((l) => l.status === col.id).length;
          return (
            <button
              type="button"
              key={col.id}
              onClick={() => setMobileStage(col.id)}
              className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-all ${
                mobileStage === col.id
                  ? "border-pastel-sky-400 bg-pastel-sky-50 dark:bg-pastel-sky-500/20 text-pastel-sky-600 dark:text-pastel-sky-200 shadow-soft-sm"
                  : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 text-slate-600 dark:text-carbon-300"
              }`}
            >
              {col.title} ({count})
            </button>
          );
        })}
      </div>

      {/* Pipeline Columns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {PIPELINE_COLUMNS.map((col) => {
          const colLeads = leads.filter((l) => l.status === col.id);
          const colValue = colLeads.reduce((acc, l) => acc + (Number(l.value) || 0), 0);
          const isHiddenOnMobile = mobileStage !== "all" && mobileStage !== col.id;

          return (
            <div
              key={col.id}
<<<<<<< HEAD
              className="flex flex-col rounded-lg border border-slate-200/80 dark:border-neutral-800 bg-slate-50/60 dark:bg-neutral-900/40 p-3 shadow-soft-sm min-h-[500px]"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-neutral-800 pb-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-neutral-200">{col.title}</h3>
=======
              className={`${isHiddenOnMobile ? "hidden lg:flex" : "flex"} flex-col rounded-lg border border-slate-200/80 dark:border-carbon-800 bg-slate-50/60 dark:bg-carbon-900/60 p-3 shadow-soft-sm min-h-[150px] lg:min-h-[500px]`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-carbon-800 pb-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-carbon-100">{col.title}</h3>
>>>>>>> main
                  <span className={`rounded border px-1.5 py-0.2 text-[10px] font-semibold ${col.badgeBg}`}>
                    {colLeads.length}
                  </span>
                </div>
<<<<<<< HEAD
                <span className="text-[10px] font-mono font-medium text-slate-500 dark:text-neutral-400">
=======
                <span className="text-[10px] font-mono font-medium text-slate-500 dark:text-carbon-400">
>>>>>>> main
                  ₹{colValue.toLocaleString()}
                </span>
              </div>

              {/* Cards List */}
              <div className="flex-1 space-y-2.5 overflow-y-auto">
                {colLeads.length === 0 ? (
<<<<<<< HEAD
                  <div className="flex h-32 items-center justify-center rounded-md border border-dashed border-slate-200 dark:border-neutral-800 text-[11px] text-slate-400 dark:text-neutral-500">
=======
                  <div className="flex h-32 items-center justify-center rounded-md border border-dashed border-slate-200 dark:border-carbon-800 text-[11px] text-slate-400 dark:text-carbon-500">
>>>>>>> main
                    No leads in this stage
                  </div>
                ) : (
                  colLeads.map((lead) => (
                    <div
                      key={lead.id}
<<<<<<< HEAD
                      className="rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-soft-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 dark:text-neutral-100 leading-tight">
                            {lead.company_name}
                          </h4>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-neutral-400">
                            {lead.contact_person}
                          </p>
                        </div>
                        <span className="rounded-md border border-pastel-mint-200 dark:border-pastel-mint-900/50 bg-pastel-mint-50 dark:bg-pastel-mint-950/40 px-2 py-0.5 font-mono text-[11px] font-bold text-pastel-mint-600 dark:text-pastel-mint-400">
=======
                      className="rounded-lg border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-3.5 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.02] hover:shadow-soft-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 dark:text-carbon-100 leading-tight">
                            {lead.company_name}
                          </h4>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-carbon-400">
                            {lead.contact_person}
                          </p>
                        </div>
                        <span className="rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-pastel-mint-600 dark:text-pastel-mint-300">
>>>>>>> main
                          ₹{Number(lead.value).toLocaleString()}
                        </span>
                      </div>

                      {/* Contact Details */}
<<<<<<< HEAD
                      <div className="mt-2.5 space-y-1 text-[11px] text-slate-500 dark:text-neutral-400">
=======
                      <div className="mt-2.5 space-y-1 text-[11px] text-slate-500 dark:text-carbon-400">
>>>>>>> main
                        <div className="flex items-center gap-1.5 truncate">
                          <Mail className="h-3 w-3 text-slate-400 dark:text-carbon-500 shrink-0" />
                          <span className="truncate">{lead.email}</span>
                        </div>
                        {lead.phone && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Phone className="h-3 w-3 text-slate-400 dark:text-carbon-500 shrink-0" />
                            <span>{lead.phone}</span>
                          </div>
                        )}
                      </div>

                      {lead.notes && (
<<<<<<< HEAD
                        <p className="mt-2 rounded bg-slate-50 dark:bg-neutral-800/60 p-1.5 text-[10px] text-slate-500 dark:text-neutral-300 italic line-clamp-2">
=======
                        <p className="mt-2 rounded bg-slate-50 dark:bg-carbon-800/70 p-1.5 text-[10px] text-slate-500 dark:text-carbon-400 italic line-clamp-2">
>>>>>>> main
                          "{lead.notes}"
                        </p>
                      )}

                      {/* Actions */}
<<<<<<< HEAD
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 dark:border-neutral-800 pt-2 text-[10px]">
=======
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 dark:border-carbon-800 pt-2 text-[10px]">
>>>>>>> main
                        <button
                          onClick={() => handleDeleteLead(lead.id)}
                          title="Delete opportunity"
                          className="text-slate-400 dark:text-carbon-500 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>

                        {/* Move next stage */}
                        {col.id !== "won" && (
                          <button
                            onClick={() => {
                              const order: LeadStatus[] = ["new", "contacted", "proposal_sent", "negotiation", "won"];
                              const currIdx = order.indexOf(col.id);
                              if (currIdx !== -1 && currIdx < order.length - 1) {
                                handleMoveStatus(lead.id, order[currIdx + 1]);
                              }
                            }}
<<<<<<< HEAD
                            className="flex items-center gap-1 font-semibold text-pastel-sky-600 dark:text-pastel-sky-400 hover:text-pastel-sky-700 hover:underline"
=======
                            className="flex items-center gap-1 font-semibold text-pastel-sky-600 dark:text-pastel-sky-300 hover:text-pastel-sky-700 dark:hover:text-pastel-sky-200 hover:underline"
>>>>>>> main
                          >
                            <span>Next Stage</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Lead Modal */}
      {isModalOpen && (
<<<<<<< HEAD
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-lg">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-sky-200 dark:border-pastel-sky-800/50 bg-pastel-sky-100 dark:bg-pastel-sky-950/40 text-pastel-sky-500 shadow-soft-sm">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-white">
                    Add Prospective Client
                  </h3>
                  <p className="text-[11px] text-slate-400 dark:text-neutral-500">
=======
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-carbon-950/70 p-3 sm:p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-lg border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-lg">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-carbon-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-100 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 shadow-soft-sm">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-carbon-100">
                    Add Prospective Client
                  </h3>
                  <p className="text-[11px] text-slate-400 dark:text-carbon-500">
>>>>>>> main
                    Track client acquisition in sales pipeline
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
<<<<<<< HEAD
                className="rounded-md border border-slate-200 dark:border-neutral-800 p-1 text-slate-400 hover:bg-slate-50 dark:hover:bg-neutral-800 hover:text-slate-600 dark:hover:text-neutral-200"
=======
                className="rounded-md border border-slate-200 dark:border-carbon-700 p-1 text-slate-400 dark:text-carbon-500 hover:bg-slate-50 dark:hover:bg-carbon-800 hover:text-slate-600 dark:hover:text-carbon-200"
>>>>>>> main
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="mt-4 space-y-3.5">
              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Company / Organization Name
                </label>
                <div className="relative">
                  <Building className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme FinTech Corp"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none focus:ring-2 focus:ring-pastel-sky-100 dark:focus:ring-pastel-sky-900/30"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-9 pr-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none focus:ring-2 focus:ring-pastel-sky-100 dark:focus:ring-pastel-sky-500/20"
>>>>>>> main
                  />
                </div>
              </div>

              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Key Contact Person
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
                  <input
                    type="text"
                    required
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="e.g. Sarah Jenkins (Head of Marketing)"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none focus:ring-2 focus:ring-pastel-sky-100 dark:focus:ring-pastel-sky-900/30"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-9 pr-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none focus:ring-2 focus:ring-pastel-sky-100 dark:focus:ring-pastel-sky-500/20"
>>>>>>> main
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
<<<<<<< HEAD
                  <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                  <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sarah@acme.com"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
>>>>>>> main
                  />
                </div>

                <div>
<<<<<<< HEAD
                  <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                  <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                    Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555-0192"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
>>>>>>> main
                  />
                </div>
              </div>

              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Estimated Deal Value (₹)
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
                  <input
                    type="number"
                    min={0}
                    step={100}
                    required
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="5000"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-9 pr-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
>>>>>>> main
                  />
                </div>
              </div>

              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Assigned Sales Lead
                </label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
<<<<<<< HEAD
                  className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
=======
                  className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
>>>>>>> main
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Scope & Project Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Website redesign and custom CRM automation scope..."
<<<<<<< HEAD
                  className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
                />
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-700"
=======
                  className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
                />
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-carbon-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-carbon-300 hover:bg-slate-50 dark:hover:bg-carbon-700"
>>>>>>> main
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md border border-pastel-sky-300 dark:border-pastel-sky-400/50 bg-pastel-sky-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm hover:bg-pastel-sky-400 disabled:opacity-50"
                >
                  {submitting ? "Adding..." : "Add to Pipeline"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
