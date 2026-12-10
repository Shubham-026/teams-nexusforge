"use client";

import React, { useState, useEffect } from "react";
import { CRMBoard } from "@/components/crm/CRMBoard";
import { OutreachEngine } from "@/components/outreach/OutreachEngine";
import { Briefcase, MessageSquare } from "lucide-react";

type GrowthTab = "crm" | "outreach";

export const GrowthWorkspace: React.FC<{ initialTab?: GrowthTab }> = ({
  initialTab = "crm",
}) => {
  const [activeTab, setActiveTab] = useState<GrowthTab>(initialTab);

  useEffect(() => {
    try {
      const param = new URLSearchParams(window.location.search).get("tab");
      if (param === "outreach" || param === "crm") {
        setActiveTab(param);
      }
    } catch {}
  }, []);

  const switchTab = (tab: GrowthTab) => {
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-hairline pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Growth Hub
          </h1>
          <p className="mt-1 text-xs text-ink-2">
            Unified workspace for prospect discovery, WhatsApp outreach, and revenue pipeline.
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs self-start sm:self-auto"
          role="tablist"
          aria-label="Growth workspace view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "crm"}
            onClick={() => switchTab("crm")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
              activeTab === "crm"
                ? "bg-surface-elevated text-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Sales Pipeline</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "outreach"}
            onClick={() => switchTab("outreach")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
              activeTab === "outreach"
                ? "bg-surface-elevated text-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Cold Outreach</span>
          </button>
        </div>
      </div>

      {activeTab === "crm" ? <CRMBoard /> : <OutreachEngine />}
    </div>
  );
};
