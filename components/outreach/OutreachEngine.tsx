"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Drawer } from "@/components/ui/Drawer";
import {
  clearAllOutreachLeads,
  deleteOutreachLeadById,
  getCRMLeads,
  getOutreachLeads,
  patchOutreachLead,
  syncOutreachLeadToCRM,
  upsertOutreachLeads,
} from "@/lib/supabase";
import {
  buildGoogleMapsLeadsCsv,
  buildOutreachCsv,
  buildOutreachJsonPayload,
  buildWhatsAppUrl,
  calculateOutreachStats,
  DEFAULT_OUTREACH_MODEL,
  downloadTextFile,
  formatOutreachDateShort,
  generateOutreachId,
  isValidTenDigitPhone,
  loadLocalOutreachLeads,
  mapLeadsToSpreadsheetCandidates,
  OUTREACH_STORAGE_KEYS,
  OutreachJsonSource,
  parseCoordinatesInput,
  parseSpreadsheetRowsToCandidates,
  SAMPLE_OUTREACH_TEMPLATE_CSV,
  sanitizeIndianPhone,
  saveLocalOutreachLeads,
  SpreadsheetLeadCandidate,
} from "@/lib/outreach";
import {
  CRMLead,
  GoogleMapsLead,
  OutreachLead,
  OutreachServiceSelection,
  OutreachStatus,
  OutreachTone,
} from "@/lib/types";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  Check,
  CheckCircle2,
  Clipboard,
  ClipboardPaste,
  Cloud,
  CloudOff,
  Compass,
  Copy,
  Crosshair,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Flame,
  Globe,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  Play,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  Square,
  Star,
  Trash2,
  TrendingUp,
  Upload,
  X,
  Zap,
} from "lucide-react";

type SyncState = "syncing" | "synced" | "local" | "error";

export const OutreachEngine: React.FC = () => {
  const { user, teamMember, getIdToken } = useAuth();
  const { success, error: toastError, info } = useToast();

  // Settings state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [model, setModel] = useState(DEFAULT_OUTREACH_MODEL);
  const [senderName, setSenderName] = useState("Atul");
  const [autoSyncCRM, setAutoSyncCRM] = useState(true);
  const [serverKeyConfigured, setServerKeyConfigured] = useState<boolean | null>(null);
  const [serverApiError, setServerApiError] = useState<string | null>(null);
  const [mapsKeyConfigured, setMapsKeyConfigured] = useState<boolean | null>(null);
  const [serverEnvDiagnostics, setServerEnvDiagnostics] = useState<{
    vercelEnv: string | null;
    gitBranch: string | null;
  } | null>(null);

  // Sync & storage state
  const [leads, setLeads] = useState<OutreachLead[]>([]);
  const [crmLeads, setCrmLeads] = useState<CRMLead[]>([]);
  const [syncState, setSyncState] = useState<SyncState>("syncing");
  const [tableMissing, setTableMissing] = useState(false);

  // Generator input state
  const [inputMode, setInputMode] = useState<"paste" | "sheet" | "maps">("paste");
  const [rawText, setRawText] = useState("");
  const [service, setService] = useState<OutreachServiceSelection>(
    "Auto-Detect Best Pitch (Smart)"
  );
  const [tone, setTone] = useState<OutreachTone>("Short English");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Google Maps Coordinate + Radius Finder state
  const [mapsCoordInput, setMapsCoordInput] = useState("");
  const [mapsRadiusKm, setMapsRadiusKm] = useState("5");
  const [mapsKeyword, setMapsKeyword] = useState("");
  const [mapsMaxResults, setMapsMaxResults] = useState(20);
  const [mapsAiFilter, setMapsAiFilter] = useState(true);
  const [mapsAiFilteredApplied, setMapsAiFilteredApplied] = useState(false);
  const [mapsViewFilter, setMapsViewFilter] = useState<"qualified" | "excluded" | "all">("qualified");
  const [mapsScanning, setMapsScanning] = useState(false);
  const [mapsQualifying, setMapsQualifying] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapsLeads, setMapsLeads] = useState<GoogleMapsLead[]>([]);
  const [mapsProvider, setMapsProvider] = useState<"google_places" | "gemini_google_maps" | null>(null);
  const [selectedMapLeadIds, setSelectedMapLeadIds] = useState<string[]>([]);
  const [mapsMeta, setMapsMeta] = useState<{ latitude: number; longitude: number; radiusKm: number } | null>(null);

  // Bulk Excel / CSV import state
  const [sheetFileName, setSheetFileName] = useState<string | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [workbookRefData, setWorkbookRefData] = useState<{
    XLSX: typeof import("xlsx");
    workbook: import("xlsx").WorkBook;
  } | null>(null);
  const [sheetRows, setSheetRows] = useState<SpreadsheetLeadCandidate[]>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [autoStartBulk, setAutoStartBulk] = useState(true);
  const [autoDownloadJson, setAutoDownloadJson] = useState(true);
  const [lastBatchJson, setLastBatchJson] = useState<{
    source: OutreachJsonSource;
    leads: OutreachLead[];
  } | null>(null);
  const [bulkRunning, setBulkRunning] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const sheetInputRef = useRef<HTMLInputElement>(null);
  const bulkRunningRef = useRef(false);
  const bulkStopRef = useRef(false);
  const leadsRef = useRef<OutreachLead[]>([]);
  const crmLeadsRef = useRef<CRMLead[]>([]);

  // Active editor state
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [editorPhone, setEditorPhone] = useState("");
  const [editorMessage, setEditorMessage] = useState("");
  const [pushingToCrmId, setPushingToCrmId] = useState<string | null>(null);
  const [retryingLeadId, setRetryingLeadId] = useState<string | null>(null);

  // Log filtering state
  const [logFilter, setLogFilter] = useState<"all" | OutreachStatus>("all");
  const [logSearch, setLogSearch] = useState("");
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const rawTextareaRef = useRef<HTMLTextAreaElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const msgTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    leadsRef.current = leads;
  }, [leads]);

  useEffect(() => {
    crmLeadsRef.current = crmLeads;
  }, [crmLeads]);

  // Initialize local settings + fetch Supabase outreach & CRM leads
  const syncFromBackend = useCallback(async () => {
    setSyncState("syncing");
    const localLeads = loadLocalOutreachLeads();
    setLeads(localLeads);

    try {
      const [outreachRes, crmData] = await Promise.all([
        getOutreachLeads(),
        getCRMLeads().catch(() => [] as CRMLead[]),
      ]);
      crmLeadsRef.current = crmData;
      setCrmLeads(crmData);

      if (outreachRes.tableMissing) {
        setTableMissing(true);
        setSyncState("local");
        return;
      }

      setTableMissing(false);
      const validCrmIds = new Set(crmData.map((c) => c.id));
      const sanitizedLocalLeads = localLeads.map((l) =>
        l?.crmLeadId && !validCrmIds.has(l.crmLeadId)
          ? { ...l, crmLeadId: null }
          : l
      );

      const cloudLeads = outreachRes.leads;
      const cloudIds = new Set(cloudLeads.map((l) => l.id));
      const missingFromCloud = sanitizedLocalLeads.filter(
        (l) => l?.id && !cloudIds.has(l.id)
      );

      if (missingFromCloud.length > 0) {
        await upsertOutreachLeads(missingFromCloud);
      }

      const merged = [...cloudLeads, ...missingFromCloud].sort((a, b) => {
        const ta = Date.parse(a.createdAt || "") || 0;
        const tb = Date.parse(b.createdAt || "") || 0;
        return tb - ta;
      });

      setLeads(merged);
      leadsRef.current = merged;
      saveLocalOutreachLeads(merged);
      setSyncState("synced");
    } catch (err) {
      console.warn("Outreach sync error:", err);
      setSyncState("error");
    }
  }, []);

  useEffect(() => {
    try {
      const rawSavedModel = (localStorage.getItem(OUTREACH_STORAGE_KEYS.MODEL) || "").trim();
      const deprecatedModels = new Set(["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"]);
      const savedModel =
        !rawSavedModel || deprecatedModels.has(rawSavedModel)
          ? DEFAULT_OUTREACH_MODEL
          : rawSavedModel;
      if (rawSavedModel && deprecatedModels.has(rawSavedModel)) {
        localStorage.setItem(OUTREACH_STORAGE_KEYS.MODEL, DEFAULT_OUTREACH_MODEL);
      }
      const savedSender =
        (localStorage.getItem(OUTREACH_STORAGE_KEYS.SENDER_NAME) || "").trim() || "Atul";
      const savedAutoCrm = localStorage.getItem(OUTREACH_STORAGE_KEYS.AUTO_SYNC_CRM);

      setModel(savedModel);
      setSenderName(savedSender);
      if (savedAutoCrm !== null) {
        setAutoSyncCRM(savedAutoCrm !== "false");
      }
    } catch {
      // ignore storage errors
    }

    fetch("/api/outreach/generate", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || typeof data.serverKeyConfigured !== "boolean") {
          setServerApiError(
            data?.error ||
              `/api/outreach/generate returned HTTP ${res.status}. Check Vercel Function logs or redeploy latest commit.`
          );
          return;
        }
        setServerApiError(null);
        setServerKeyConfigured(Boolean(data.serverKeyConfigured));
        setServerEnvDiagnostics({
          vercelEnv: data?.vercelEnv || null,
          gitBranch: data?.gitBranch || null,
        });
      })
      .catch((err) => {
        setServerApiError(err?.message || "Could not reach /api/outreach/generate.");
      });

    fetch("/api/outreach/maps-leads", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (res.ok && data && typeof data.placesKeyConfigured === "boolean") {
          setMapsKeyConfigured(Boolean(data.placesKeyConfigured));
        }
      })
      .catch(() => {});

    syncFromBackend();

    return () => {
      if (editSyncTimerRef.current) {
        clearTimeout(editSyncTimerRef.current);
      }
    };
  }, [syncFromBackend]);

  const activeLead = useMemo(
    () => leads.find((l) => l.id === activeLeadId) || null,
    [leads, activeLeadId]
  );

  const stats = useMemo(() => calculateOutreachStats(leads), [leads]);

  const filteredLeads = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return leads.filter((lead) => {
      if (logFilter !== "all" && lead.status !== logFilter) return false;
      if (!q) return true;
      return (
        lead.businessName.toLowerCase().includes(q) ||
        lead.phoneNumber.includes(q) ||
        lead.detectedGap.toLowerCase().includes(q) ||
        lead.recommendedService.toLowerCase().includes(q) ||
        (lead.statusReason || "").toLowerCase().includes(q)
      );
    });
  }, [leads, logFilter, logSearch]);

  // Check duplicate in outreach log OR CRM pipeline
  const duplicateNotice = useMemo(() => {
    if (!activeLead) return null;
    const normName = activeLead.businessName.trim().toLowerCase();
    const normPhone = sanitizeIndianPhone(editorPhone || activeLead.phoneNumber);

    const outreachMatch = leads.find((item) => {
      if (item.id === activeLead.id) return false;
      const phoneMatch = normPhone && item.phoneNumber === normPhone;
      const nameMatch = normName && item.businessName.trim().toLowerCase() === normName;
      return phoneMatch || nameMatch;
    });

    if (outreachMatch) {
      const when = formatOutreachDateShort(outreachMatch.createdAt);
      return `"${outreachMatch.businessName}" is already in the Outreach Log (${outreachMatch.status}${
        when ? ` on ${when}` : ""
      }). Double-check before messaging again.`;
    }

    const crmMatch = crmLeads.find((c) => {
      const crmPhone = sanitizeIndianPhone(c.phone || "");
      const phoneMatch = normPhone && crmPhone && crmPhone === normPhone;
      const nameMatch = normName && c.company_name.trim().toLowerCase() === normName;
      return phoneMatch || nameMatch;
    });

    if (crmMatch && crmMatch.id !== activeLead.crmLeadId) {
      return `"${crmMatch.company_name}" already exists in Sales CRM (Stage: ${crmMatch.status.replace(
        "_",
        " "
      )}).`;
    }

    return null;
  }, [activeLead, editorPhone, leads, crmLeads]);

  const messageStats = useMemo(() => {
    const clean = editorMessage.replace(/\r\n/g, "\n").trim();
    const lines = clean
      ? clean.split(/\r?\n/).filter((l) => l.trim().length > 0).length
      : 0;
    const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
    return { words, lines };
  }, [editorMessage]);

  const validPhone = isValidTenDigitPhone(sanitizeIndianPhone(editorPhone));
  const whatsappUrl = buildWhatsAppUrl(editorPhone, editorMessage);

  // Settings Handlers
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSender = senderName.trim() || "Atul";
    setSenderName(cleanSender);

    try {
      localStorage.setItem(OUTREACH_STORAGE_KEYS.MODEL, model);
      localStorage.setItem(OUTREACH_STORAGE_KEYS.SENDER_NAME, cleanSender);
      localStorage.setItem(OUTREACH_STORAGE_KEYS.AUTO_SYNC_CRM, String(autoSyncCRM));
    } catch {
      // ignore
    }

    setSettingsOpen(false);
    setGenError(null);
    success("Settings Saved", "Outreach preferences updated in your browser.");
  };

  // Load a lead into the editor
  const loadLeadIntoEditor = (lead: OutreachLead) => {
    setActiveLeadId(lead.id);
    setEditorPhone(lead.phoneNumber || "");
    setEditorMessage(lead.message || "");
  };

  // Shared single-row Gemini generation helper (used by both Single Paste and Bulk Sheet import)
  const generateLeadFromRawText = useCallback(
    async ({
      text,
      fallbackPhone,
      cachedToken,
    }: {
      text: string;
      fallbackPhone?: string;
      cachedToken?: string | null;
    }): Promise<OutreachLead> => {
      const token =
        cachedToken !== undefined
          ? cachedToken
          : await getIdToken().catch(() => null);

      const res = await fetch("/api/outreach/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: text,
          service,
          tone,
          senderName: senderName.trim() || "Atul",
          model,
          idToken: token,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.result) {
        if (data?.code === "MISSING_ENV_KEY") {
          setServerKeyConfigured(false);
        }
        const err = new Error(data?.error || `Generation failed (HTTP ${res.status})`) as Error & {
          fatal?: boolean;
        };
        if (
          res.status === 401 ||
          data?.code === "MISSING_ENV_KEY" ||
          data?.code === "INVALID_API_KEY"
        ) {
          err.fatal = true;
        }
        throw err;
      }

      const extracted = data.result;
      return {
        id: generateOutreachId(),
        businessName: extracted.businessName,
        phoneNumber: extracted.phoneNumber || fallbackPhone || "",
        recommendedService: extracted.recommendedService,
        detectedGap: extracted.detectedGap,
        service,
        tone,
        message: extracted.message,
        createdAt: new Date().toISOString(),
        sentAt: null,
        status: "Pending",
        createdBy: user?.uid || null,
        createdByName:
          teamMember?.name || user?.displayName || user?.email || "Team Member",
        crmLeadId: null,
      };
    },
    [getIdToken, model, senderName, service, teamMember?.name, tone, user?.displayName, user?.email, user?.uid]
  );

  // Sync a single OutreachLead to Sales CRM & update local/remote references
  const syncLeadIntoCRMState = useCallback(
    async (lead: OutreachLead): Promise<OutreachLead> => {
      if (lead.status === "Skipped" || lead.status === "Error") return lead;
      try {
        const res = await syncOutreachLeadToCRM({
          lead,
          existingCrmLeads: crmLeadsRef.current,
          assignedToUid: user?.uid || null,
        });
        if (!res) return lead;

        const { crmLead, created } = res;
        if (created) {
          const nextCrm = [crmLead, ...crmLeadsRef.current];
          crmLeadsRef.current = nextCrm;
          setCrmLeads(nextCrm);
        } else {
          const nextCrm = crmLeadsRef.current.map((c) =>
            c.id === crmLead.id ? crmLead : c
          );
          crmLeadsRef.current = nextCrm;
          setCrmLeads(nextCrm);
        }

        const updatedLead = { ...lead, crmLeadId: crmLead.id };
        const nextLeads = leadsRef.current.map((l) =>
          l.id === lead.id ? updatedLead : l
        );
        leadsRef.current = nextLeads;
        setLeads(nextLeads);
        saveLocalOutreachLeads(nextLeads);
        return updatedLead;
      } catch (err) {
        console.warn("Auto-CRM sync warning:", err);
        return lead;
      }
    },
    [user?.uid]
  );

  // Generation (Single Paste)
  const runGeneration = async (textOverride?: string) => {
    setGenError(null);
    const inputText = (textOverride ?? rawText).trim();

    if (!inputText) {
      setGenError("Paste a Google Business Profile or Maps listing first.");
      rawTextareaRef.current?.focus();
      return;
    }

    setGenerating(true);
    try {
      let newLead = await generateLeadFromRawText({ text: inputText });
      const updated = [newLead, ...leadsRef.current];
      leadsRef.current = updated;
      setLeads(updated);
      saveLocalOutreachLeads(updated);
      loadLeadIntoEditor(newLead);

      const syncRes = await upsertOutreachLeads([newLead]).catch(() => ({
        tableMissing: true,
      }));
      if (syncRes.tableMissing) {
        setTableMissing(true);
        setSyncState("local");
      } else {
        setSyncState("synced");
      }

      if (autoSyncCRM) {
        newLead = await syncLeadIntoCRMState(newLead);
        success(
          "Outreach Ready & Synced to CRM",
          `Drafted pitch for ${newLead.businessName} and updated Sales CRM.`
        );
      } else {
        success("Outreach Ready", `Drafted message for ${newLead.businessName}`);
      }
    } catch (err: any) {
      const errMsg = err?.message || "Failed to generate outreach message.";
      setGenError(errMsg);

      // Record failed attempt in Outreach Log so Error + reason appear in Log & Dashboard
      const guessedTitle =
        inputText.split(/[·\n,-]/)[0]?.trim().slice(0, 60) || "Single Paste Entry";
      const errLead: OutreachLead = {
        id: generateOutreachId(),
        businessName: guessedTitle,
        phoneNumber: sanitizeIndianPhone(inputText),
        recommendedService:
          service === "24/7 AI WhatsApp Receptionist"
            ? "24/7 AI WhatsApp Receptionist"
            : "Website + GBP Setup",
        detectedGap: "Generation failed",
        service,
        tone,
        message: "",
        status: "Error",
        statusReason: errMsg,
        rawText: inputText,
        createdAt: new Date().toISOString(),
        sentAt: null,
        createdBy: user?.uid || null,
        createdByName:
          teamMember?.name || user?.displayName || user?.email || "Team Member",
        crmLeadId: null,
      };
      const updatedWithErr = [errLead, ...leadsRef.current];
      leadsRef.current = updatedWithErr;
      setLeads(updatedWithErr);
      saveLocalOutreachLeads(updatedWithErr);
      upsertOutreachLeads([errLead]).catch(() => {});
    } finally {
      setGenerating(false);
    }
  };

  // Returns human-readable duplicate skip reason or null
  const getDuplicateSkipReason = useCallback(
    (candidate: SpreadsheetLeadCandidate, currentLeads: OutreachLead[]): string | null => {
      const normName = candidate.businessName.trim().toLowerCase();
      const normPhone = sanitizeIndianPhone(candidate.phoneNumber);

      const outreachMatch = currentLeads.find((l) => {
        if (l.status === "Error" || l.status === "Skipped") return false;
        const phoneMatch = normPhone && l.phoneNumber === normPhone;
        const nameMatch = normName && l.businessName.trim().toLowerCase() === normName;
        return phoneMatch || nameMatch;
      });
      if (outreachMatch) {
        const when = formatOutreachDateShort(outreachMatch.createdAt);
        return `Duplicate in Outreach Log (${outreachMatch.status}${
          when ? ` • ${when}` : ""
        })`;
      }

      const crmMatch = crmLeadsRef.current.find((c) => {
        const crmPhone = sanitizeIndianPhone(c.phone || "");
        const phoneMatch = normPhone && crmPhone && crmPhone === normPhone;
        const nameMatch = normName && c.company_name.trim().toLowerCase() === normName;
        return phoneMatch || nameMatch;
      });
      if (crmMatch) {
        return `Already in Sales CRM (Stage: ${crmMatch.status.replace("_", " ")})`;
      }

      return null;
    },
    []
  );

  const downloadOutreachJson = useCallback(
    (
      targetLeads: OutreachLead[],
      source: OutreachJsonSource,
      prefix = "nexusforge-outreach-batch"
    ) => {
      const payload = buildOutreachJsonPayload(targetLeads, source);
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
        now.getDate()
      )}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      downloadTextFile(
        JSON.stringify(payload, null, 2),
        `${prefix}-${stamp}.json`,
        "application/json;charset=utf-8;"
      );
      return payload;
    },
    []
  );

  // Bulk Sheet Auto-Generation Loop (strictly one bulk generation at a time)
  const runBulkGeneration = useCallback(
    async (
      candidatesToRun: SpreadsheetLeadCandidate[],
      shouldSkipDuplicates = skipDuplicates,
      batchSource: OutreachJsonSource = "excel_csv_bulk"
    ) => {
      setGenError(null);
      if (candidatesToRun.length === 0) return;
      if (bulkRunningRef.current) {
        info("Bulk Generation In Progress", "Wait for the current bulk generation to finish.");
        return;
      }

      bulkRunningRef.current = true;
      bulkStopRef.current = false;
      setLastBatchJson(null);
      setBulkRunning(true);

      const token = await getIdToken().catch(() => null);
      let workingRows = [...candidatesToRun];
      let generatedCount = 0;
      let skippedCount = 0;
      let errorCount = 0;
      const logBatch: OutreachLead[] = [];

      for (let idx = 0; idx < workingRows.length; idx++) {
        if (bulkStopRef.current) break;

        const row = workingRows[idx];
        if (row.status === "done" || row.status === "skipped") continue;

        const skipReason = shouldSkipDuplicates
          ? getDuplicateSkipReason(row, leadsRef.current)
          : null;

        if (skipReason) {
          skippedCount++;
          const skippedLead: OutreachLead = {
            id: generateOutreachId(),
            businessName: row.businessName,
            phoneNumber: row.phoneNumber,
            recommendedService:
              service === "24/7 AI WhatsApp Receptionist"
                ? "24/7 AI WhatsApp Receptionist"
                : "Website + GBP Setup",
            detectedGap: "Skipped during sheet import",
            service,
            tone,
            message: "",
            status: "Skipped",
            statusReason: skipReason,
            rawText: row.rawText,
            createdAt: new Date().toISOString(),
            sentAt: null,
            createdBy: user?.uid || null,
            createdByName:
              teamMember?.name || user?.displayName || user?.email || "Team Member",
            crmLeadId: null,
          };

          logBatch.push(skippedLead);
          const nextLeads = [skippedLead, ...leadsRef.current];
          leadsRef.current = nextLeads;
          setLeads(nextLeads);
          saveLocalOutreachLeads(nextLeads);

          workingRows = workingRows.map((item, i) =>
            i === idx
              ? {
                  ...item,
                  status: "skipped",
                  error: skipReason,
                  generatedLeadId: skippedLead.id,
                }
              : item
          );
          setSheetRows(workingRows);
          continue;
        }

        workingRows = workingRows.map((item, i) =>
          i === idx ? { ...item, status: "generating", error: undefined } : item
        );
        setSheetRows(workingRows);

        try {
          let newLead = await generateLeadFromRawText({
            text: row.rawText,
            fallbackPhone: row.phoneNumber,
            cachedToken: token,
          });

          if (autoSyncCRM) {
            newLead = await syncLeadIntoCRMState(newLead);
          }

          generatedCount++;
          logBatch.push(newLead);

          const nextLeads = [newLead, ...leadsRef.current];
          leadsRef.current = nextLeads;
          setLeads(nextLeads);
          saveLocalOutreachLeads(nextLeads);

          if (generatedCount === 1) {
            loadLeadIntoEditor(newLead);
          }

          workingRows = workingRows.map((item, i) =>
            i === idx
              ? { ...item, status: "done", generatedLeadId: newLead.id }
              : item
          );
          setSheetRows(workingRows);
        } catch (err: any) {
          errorCount++;
          const errMsg = err?.message || "Failed";
          const errorLead: OutreachLead = {
            id: generateOutreachId(),
            businessName: row.businessName,
            phoneNumber: row.phoneNumber,
            recommendedService:
              service === "24/7 AI WhatsApp Receptionist"
                ? "24/7 AI WhatsApp Receptionist"
                : "Website + GBP Setup",
            detectedGap: "Generation error",
            service,
            tone,
            message: "",
            status: "Error",
            statusReason: errMsg,
            rawText: row.rawText,
            createdAt: new Date().toISOString(),
            sentAt: null,
            createdBy: user?.uid || null,
            createdByName:
              teamMember?.name || user?.displayName || user?.email || "Team Member",
            crmLeadId: null,
          };

          logBatch.push(errorLead);
          const nextLeads = [errorLead, ...leadsRef.current];
          leadsRef.current = nextLeads;
          setLeads(nextLeads);
          saveLocalOutreachLeads(nextLeads);

          workingRows = workingRows.map((item, i) =>
            i === idx
              ? {
                  ...item,
                  status: "error",
                  error: errMsg,
                  generatedLeadId: errorLead.id,
                }
              : item
          );
          setSheetRows(workingRows);
          if (err?.fatal) {
            setGenError(err.message);
            break;
          }
        }
      }

      if (logBatch.length > 0) {
        const syncRes = await upsertOutreachLeads(logBatch).catch(
          () => ({ tableMissing: true })
        );
        if (syncRes.tableMissing) {
          setTableMissing(true);
          setSyncState("local");
        } else {
          setSyncState("synced");
        }
      }

      bulkRunningRef.current = false;
      setBulkRunning(false);

      if (logBatch.length > 0) {
        setLastBatchJson({ source: batchSource, leads: logBatch });
        if (autoDownloadJson && !bulkStopRef.current) {
          downloadOutreachJson(logBatch, batchSource, "nexusforge-outreach-batch");
        }
      }

      if (bulkStopRef.current) {
        info(
          "Bulk Generation Paused",
          `Generated ${generatedCount} lead(s) so far. Click Resume to finish remaining rows.`
        );
      } else {
        success(
          "Bulk Generation Complete",
          `Generated ${generatedCount} pitch${generatedCount === 1 ? "" : "es"}${
            skippedCount ? `, skipped ${skippedCount}` : ""
          }${errorCount ? `, ${errorCount} error(s)` : ""}${
            autoSyncCRM && generatedCount > 0 ? " & synced to CRM" : ""
          }${autoDownloadJson && logBatch.length > 0 ? " · Batch JSON downloaded" : ""}.`
        );
      }
    },
    [
      autoDownloadJson,
      autoSyncCRM,
      downloadOutreachJson,
      generateLeadFromRawText,
      getDuplicateSkipReason,
      getIdToken,
      info,
      service,
      skipDuplicates,
      success,
      syncLeadIntoCRMState,
      teamMember?.name,
      tone,
      user?.displayName,
      user?.email,
      user?.uid,
    ]
  );

  // Parse uploaded Excel (.xlsx/.xls) or CSV file
  const handleSpreadsheetFile = async (file: File) => {
    setGenError(null);
    const lowerName = file.name.toLowerCase();
    if (
      !lowerName.endsWith(".xlsx") &&
      !lowerName.endsWith(".xls") &&
      !lowerName.endsWith(".csv")
    ) {
      setGenError("Please upload an Excel (.xlsx, .xls) or .csv file.");
      return;
    }

    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        setGenError("The uploaded spreadsheet contains no sheets.");
        return;
      }

      const firstNonEmptySheet =
        workbook.SheetNames.find((name) => {
          const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], {
            defval: "",
          });
          return rows.length > 0;
        }) || workbook.SheetNames[0];

      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[firstNonEmptySheet],
        { defval: "" }
      );
      const candidates = parseSpreadsheetRowsToCandidates(rawRows);

      if (candidates.length === 0) {
        setGenError("No non-empty business rows found in this spreadsheet.");
        return;
      }

      setWorkbookRefData({ XLSX, workbook });
      setSheetFileName(file.name);
      setSheetNames(workbook.SheetNames);
      setSelectedSheet(firstNonEmptySheet);
      setSheetRows(candidates);

      info(
        "Spreadsheet Loaded",
        `Found ${candidates.length} business row${
          candidates.length === 1 ? "" : "s"
        } in ${file.name}.`
      );

      if (autoStartBulk) {
        await runBulkGeneration(candidates, skipDuplicates);
      }
    } catch (err: any) {
      setGenError(err?.message || "Could not read Excel / CSV file.");
    }
  };

  const handleSelectWorksheet = async (sheetName: string) => {
    if (!workbookRefData) return;
    const { XLSX, workbook } = workbookRefData;
    setSelectedSheet(sheetName);
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[sheetName],
      { defval: "" }
    );
    const candidates = parseSpreadsheetRowsToCandidates(rawRows);
    setSheetRows(candidates);
  };

  const handleDownloadSampleTemplate = () => {
    downloadTextFile(
      `\uFEFF${SAMPLE_OUTREACH_TEMPLATE_CSV}`,
      "nexusforge-outreach-sample.csv",
      "text/csv;charset=utf-8;"
    );
  };

  // Google Maps Coordinate + Radius Scanner Handlers
  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMapsError("Browser geolocation is not supported here. Enter latitude, longitude manually.");
      return;
    }
    setMapsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setMapsCoordInput(`${lat}, ${lng}`);
        info("Location Captured", `Coordinates set to ${lat}, ${lng}`);
      },
      (err) => {
        setMapsError(err?.message || "Could not read your device location.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleScanGoogleMaps = async () => {
    setMapsError(null);
    setGenError(null);
    const parsedCoords = parseCoordinatesInput(mapsCoordInput);
    if (!parsedCoords) {
      setMapsError(
        "Enter valid coordinates (e.g. 23.6739, 86.9524) or paste a Google Maps location URL."
      );
      return;
    }

    const parsedRadius = Number(mapsRadiusKm);
    if (!Number.isFinite(parsedRadius) || parsedRadius < 0.1 || parsedRadius > 50) {
      setMapsError("Enter a valid radius between 0.1 km and 50 km.");
      return;
    }

    setMapsScanning(true);
    setMapsAiFilteredApplied(false);
    try {
      const idToken = await getIdToken().catch(() => null);
      const res = await fetch("/api/outreach/maps-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: parsedCoords.latitude,
          longitude: parsedCoords.longitude,
          radiusKm: parsedRadius,
          keyword: mapsKeyword.trim(),
          maxResults: mapsMaxResults,
          aiFilter: mapsAiFilter,
          service,
          idToken,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || `Maps scan failed (HTTP ${res.status})`);
      }

      const found: GoogleMapsLead[] = Array.isArray(data?.leads) ? data.leads : [];
      const aiApplied = Boolean(data?.aiFilteredApplied);
      setMapsLeads(found);
      setMapsProvider(data?.provider || null);
      setMapsAiFilteredApplied(aiApplied);
      setMapsViewFilter(aiApplied ? "qualified" : "all");
      setMapsMeta({
        latitude: parsedCoords.latitude,
        longitude: parsedCoords.longitude,
        radiusKm: parsedRadius,
      });
      // Pre-select ONLY AI-qualified leads (or HOT/WARM when AI filter is off)
      setSelectedMapLeadIds(
        found
          .filter((l) =>
            aiApplied
              ? l.needsService !== false
              : l.priority !== "COLD" || found.length <= 10
          )
          .map((l) => l.id)
      );

      if (found.length === 0) {
        info(
          "No Businesses Found",
          `No matching Google Maps listings found within ${parsedRadius} km.`
        );
      } else if (aiApplied) {
        const qCount = found.filter((l) => l.needsService !== false).length;
        const exCount = found.length - qCount;
        success(
          "AI-Filtered Maps Scan Complete",
          `${qCount} qualified lead${qCount === 1 ? "" : "s"} need our service (${exCount} non-fit filtered out).`
        );
      } else {
        if (data?.aiFilterError) {
          info("AI Filter Warning", String(data.aiFilterError));
        }
        success(
          "Google Maps Scan Complete",
          `Found ${found.length} lead${found.length === 1 ? "" : "s"} within ${parsedRadius} km.`
        );
      }
    } catch (err: any) {
      const msg = err?.message || "Failed to scan Google Maps leads.";
      setMapsError(msg);
      toastError("Maps Scan Failed", msg);
    } finally {
      setMapsScanning(false);
    }
  };

  const handleRunAiFilterOnExistingMapsLeads = async () => {
    if (mapsLeads.length === 0) return;
    setMapsQualifying(true);
    setMapsError(null);
    try {
      const idToken = await getIdToken().catch(() => null);
      const res = await fetch("/api/outreach/maps-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadsToQualify: mapsLeads,
          service,
          idToken,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || `AI filtering failed (HTTP ${res.status})`);
      }

      const qualifiedList: GoogleMapsLead[] = Array.isArray(data?.leads)
        ? data.leads
        : mapsLeads;
      const aiApplied = Boolean(data?.aiFilteredApplied);
      setMapsLeads(qualifiedList);
      setMapsAiFilteredApplied(aiApplied);

      if (aiApplied) {
        setMapsViewFilter("qualified");
        const qLeads = qualifiedList.filter((l) => l.needsService !== false);
        setSelectedMapLeadIds(qLeads.map((l) => l.id));
        success(
          "AI Qualification Complete",
          `${qLeads.length} lead${qLeads.length === 1 ? "" : "s"} need our service (${
            qualifiedList.length - qLeads.length
          } filtered out).`
        );
      } else if (data?.aiFilterError) {
        setMapsError(String(data.aiFilterError));
      }
    } catch (err: any) {
      const msg = err?.message || "AI qualification failed.";
      setMapsError(msg);
      toastError("AI Filter Failed", msg);
    } finally {
      setMapsQualifying(false);
    }
  };

  const handleToggleMapLead = (leadId: string) => {
    setSelectedMapLeadIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleExportMapsCsv = () => {
    if (mapsLeads.length === 0) {
      info("Nothing to Export", "Scan a Google Maps coordinate & radius first.");
      return;
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      buildGoogleMapsLeadsCsv(mapsLeads),
      `google-maps-leads-${mapsRadiusKm || "5"}km-${todayStr}.csv`,
      "text/csv;charset=utf-8;"
    );
    success("Leads CSV Exported", `Downloaded ${mapsLeads.length} Google Maps leads.`);
  };

  const handleGenerateFromSelectedMapsLeads = async () => {
    const selected = mapsLeads.filter((l) => selectedMapLeadIds.includes(l.id));
    if (selected.length === 0) {
      info("Select Leads", "Choose at least one scanned business to generate outreach pitches.");
      return;
    }
    const candidates = mapLeadsToSpreadsheetCandidates(selected);
    setSheetFileName(
      `Google Maps (${mapsMeta?.latitude.toFixed(4)}, ${mapsMeta?.longitude.toFixed(4)} · ${mapsMeta?.radiusKm ?? mapsRadiusKm}km)`
    );
    setSheetNames([]);
    setSelectedSheet("");
    setSheetRows(candidates);
    setInputMode("sheet");
    await runBulkGeneration(candidates, skipDuplicates, "maps_radius");
  };

  const handlePasteOnly = async () => {
    if (!navigator.clipboard?.readText) {
      info("Paste Manually", "Clipboard paste unavailable here — paste directly into the box.");
      rawTextareaRef.current?.focus();
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (text?.trim()) {
        setRawText(text);
        info("Clipboard Pasted", "Snippet loaded into Smart Paste.");
      } else {
        info("Clipboard Empty", "Copy a Google Business Profile snippet first.");
      }
    } catch {
      info("Clipboard Blocked", "Allow clipboard access or paste manually into the box.");
      rawTextareaRef.current?.focus();
    }
  };

  const handlePasteAndGenerate = async () => {
    setGenError(null);
    if (!navigator.clipboard?.readText) {
      setGenError(
        "Clipboard access is unavailable in this browser. Paste manually below and click Generate Outreach."
      );
      rawTextareaRef.current?.focus();
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text?.trim()) {
        setGenError("Your clipboard is empty. Copy a Google Maps / GBP listing first.");
        return;
      }
      setRawText(text.trim());
      await runGeneration(text.trim());
    } catch {
      setGenError(
        "Clipboard permission was blocked. Please paste manually below and click Generate Outreach."
      );
      rawTextareaRef.current?.focus();
    }
  };

  // Persist inline edits to phone / message
  const persistActiveEdits = (nextPhone: string, nextMessage: string) => {
    if (!activeLeadId) return;
    const cleanPhone = sanitizeIndianPhone(nextPhone);

    const updated = leadsRef.current.map((l) =>
      l.id === activeLeadId
        ? { ...l, phoneNumber: cleanPhone, message: nextMessage }
        : l
    );
    leadsRef.current = updated;
    setLeads(updated);
    saveLocalOutreachLeads(updated);

    if (editSyncTimerRef.current) {
      clearTimeout(editSyncTimerRef.current);
    }
    const targetId = activeLeadId;
    editSyncTimerRef.current = setTimeout(() => {
      patchOutreachLead(targetId, { phone: cleanPhone, message: nextMessage }).catch(
        () => {}
      );
    }, 600);
  };

  const handlePhoneChange = (val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 10);
    setEditorPhone(cleaned);
    persistActiveEdits(cleaned, editorMessage);
  };

  const handleMessageChange = (val: string) => {
    setEditorMessage(val);
    persistActiveEdits(editorPhone, val);
  };

  const handleMarkStatus = async (leadId: string, nextStatus: "Pending" | "Sent") => {
    const nextSentAt = nextStatus === "Sent" ? new Date().toISOString() : null;
    let targetLead: OutreachLead | null = null;
    const updated = leadsRef.current.map((l) => {
      if (l.id !== leadId) return l;
      targetLead = { ...l, status: nextStatus, sentAt: nextSentAt };
      return targetLead;
    });
    leadsRef.current = updated;
    setLeads(updated);
    saveLocalOutreachLeads(updated);
    info("Status Updated", `Lead marked as ${nextStatus}.`);

    await patchOutreachLead(leadId, {
      status: nextStatus,
      sent_at: nextSentAt,
    }).catch(() => {});

    // Automatically advance or create linked Sales CRM lead when marked Sent
    if (nextStatus === "Sent" && targetLead && autoSyncCRM) {
      await syncLeadIntoCRMState(targetLead);
    }
  };

  const handleWhatsAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!validPhone) {
      e.preventDefault();
      toastError("Valid Number Required", "Enter a 10-digit Indian mobile number first.");
      phoneInputRef.current?.focus();
      return;
    }
    if (!editorMessage.trim()) {
      e.preventDefault();
      toastError("Empty Message", "Message cannot be empty.");
      msgTextareaRef.current?.focus();
      return;
    }
    if (activeLead && activeLead.status !== "Sent") {
      handleMarkStatus(activeLead.id, "Sent");
    }
  };

  const handleCopyMessage = async () => {
    const cleanMsg = editorMessage.replace(/\r\n/g, "\n").trim();
    if (!cleanMsg) {
      info("Nothing to Copy", "Generate or type a message first.");
      return;
    }
    try {
      await navigator.clipboard.writeText(cleanMsg);
      success("Copied", "Outreach message copied to clipboard.");
    } catch {
      msgTextareaRef.current?.select();
      document.execCommand("copy");
      success("Copied", "Outreach message copied.");
    }
  };

  const handlePushToCRM = async (lead: OutreachLead) => {
    if (lead.status === "Skipped" || lead.status === "Error") return;
    if (lead.crmLeadId) {
      info("Already in CRM", `"${lead.businessName}" is already linked in Sales CRM.`);
      return;
    }
    setPushingToCrmId(lead.id);
    try {
      const updatedLead = await syncLeadIntoCRMState(lead);
      if (updatedLead.crmLeadId) {
        success(
          "Synced to Sales CRM",
          `${lead.businessName} is synced in CRM (${
            lead.status === "Sent" ? "Outreach & Discovery" : "New Inquiry"
          }).`
        );
      }
    } catch (err: any) {
      toastError("CRM Sync Failed", err?.message || "Could not create CRM lead.");
    } finally {
      setPushingToCrmId(null);
    }
  };

  const handleRetryLogItem = async (lead: OutreachLead) => {
    const retryText =
      lead.rawText ||
      `${lead.businessName}${lead.phoneNumber ? ` · +91 ${lead.phoneNumber}` : ""}`;
    setRetryingLeadId(lead.id);
    try {
      let generated = await generateLeadFromRawText({
        text: retryText,
        fallbackPhone: lead.phoneNumber,
      });
      generated = { ...generated, id: lead.id };

      if (autoSyncCRM) {
        generated = await syncLeadIntoCRMState(generated);
      }

      const updated = leadsRef.current.map((l) =>
        l.id === lead.id ? generated : l
      );
      leadsRef.current = updated;
      setLeads(updated);
      saveLocalOutreachLeads(updated);
      loadLeadIntoEditor(generated);

      await upsertOutreachLeads([generated]).catch(() => {});
      success("Retry Succeeded", `Generated pitch for ${generated.businessName}`);
    } catch (err: any) {
      const errMsg = err?.message || "Retry failed";
      const updated = leadsRef.current.map((l) =>
        l.id === lead.id
          ? { ...l, status: "Error" as const, statusReason: errMsg }
          : l
      );
      leadsRef.current = updated;
      setLeads(updated);
      saveLocalOutreachLeads(updated);
      await upsertOutreachLeads(
        updated.filter((l) => l.id === lead.id)
      ).catch(() => {});
      toastError("Retry Failed", errMsg);
    } finally {
      setRetryingLeadId(null);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    const updated = leadsRef.current.filter((l) => l.id !== leadId);
    leadsRef.current = updated;
    setLeads(updated);
    saveLocalOutreachLeads(updated);
    if (activeLeadId === leadId) {
      setActiveLeadId(null);
    }
    info("Lead Removed", "Outreach record deleted.");
    await deleteOutreachLeadById(leadId).catch(() => {});
  };

  const handleClearAllLogs = async () => {
    leadsRef.current = [];
    setLeads([]);
    saveLocalOutreachLeads([]);
    setActiveLeadId(null);
    setConfirmClearAll(false);
    info("Log Cleared", "All outreach leads cleared.");
    await clearAllOutreachLeads().catch(() => {});
  };

  const handleExportCsv = () => {
    if (leads.length === 0) {
      info("Nothing to Export", "Generate at least one outreach lead first.");
      return;
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      buildOutreachCsv(leads),
      `nexusforge-outreach-leads-${todayStr}.csv`,
      "text/csv;charset=utf-8;"
    );
    success("CSV Exported", `Exported ${leads.length} outreach leads.`);
  };

  const handleExportJson = () => {
    if (!lastBatchJson || lastBatchJson.leads.length === 0) {
      info(
        "No Bulk Batch Yet",
        "Run a bulk Excel/CSV or Maps Radius generation first — JSON is exported one bulk generation at a time."
      );
      return;
    }
    const payload = downloadOutreachJson(
      lastBatchJson.leads,
      lastBatchJson.source,
      "nexusforge-outreach-batch"
    );
    success(
      "Batch JSON Exported",
      `Downloaded ${payload.clients.length} client(s) from the latest bulk generation (${payload.readyToSendCount} with WhatsApp links).`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-ink">
              AI Outreach Workbench
            </h2>
            <span className="nf-badge border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink">
              Gemini + WhatsApp
            </span>
          </div>
          <p className="mt-0.5 text-xs text-ink-2">
            Convert Maps prospects, spreadsheets, or Google Business listings into personalized WhatsApp pitches synced with CRM.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="nf-btn-secondary self-start sm:self-auto"
        >
          <Settings className="h-3.5 w-3.5 text-ink-muted" />
          <span>Preferences</span>
        </button>
      </div>

      {/* Preferences Slide-Over Drawer */}
      <Drawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Outreach Preferences"
        subtitle="Customize Gemini model, sender signature, and CRM synchronization."
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="nf-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="outreach-prefs-form"
              className="nf-btn-mint"
            >
              Save preferences
            </button>
          </div>
        }
      >
        <form id="outreach-prefs-form" onSubmit={handleSaveSettings} className="space-y-4">
          <div>
            <label htmlFor="oe-model" className="mb-1 block text-xs font-medium text-ink-2">
              Gemini Model
            </label>
            <select
              id="oe-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="nf-input"
            >
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Recommended)</option>
              <option value="gemini-3.5-flash">gemini-3.5-flash</option>
              <option value="gemini-flash-lite-latest">gemini-flash-lite-latest</option>
              <option value="gemini-flash-latest">gemini-flash-latest</option>
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="oe-sender" className="text-xs font-medium text-ink-2">
                Sender identity in pitch
              </label>
              {teamMember?.name && (
                <button
                  type="button"
                  onClick={() => setSenderName(teamMember.name.split(" ")[0])}
                  className="text-[11px] font-medium text-pastel-lavender-ink hover:underline"
                >
                  Use my name ({teamMember.name.split(" ")[0]})
                </button>
              )}
            </div>
            <input
              id="oe-sender"
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Atul"
              className="nf-input"
            />
          </div>

          <label className="flex items-start justify-between gap-3 rounded-xl border border-hairline bg-surface p-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-medium text-ink">Auto-sync outreach with Sales CRM</p>
              <p className="mt-0.5 text-[11px] text-ink-muted leading-relaxed">
                Creates CRM opportunities on generation and advances stage when marked Sent.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoSyncCRM}
              onChange={(e) => {
                const nextVal = e.target.checked;
                setAutoSyncCRM(nextVal);
                try {
                  localStorage.setItem(OUTREACH_STORAGE_KEYS.AUTO_SYNC_CRM, String(nextVal));
                } catch {}
              }}
              className="mt-0.5 h-4 w-4 rounded border-hairline-strong shrink-0"
            />
          </label>
        </form>
      </Drawer>

      {serverApiError && (
        <div className="flex items-start gap-2 rounded-xl border border-pastel-rose-border bg-pastel-rose-bg px-4 py-3 text-xs text-pastel-rose-ink">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong className="font-semibold">Outreach API Error:</strong> {serverApiError}
          </span>
        </div>
      )}

      {!serverApiError && serverKeyConfigured === false && (
        <div className="flex items-start gap-2 rounded-xl border border-pastel-amber-border bg-pastel-amber-bg px-4 py-3 text-xs text-pastel-amber-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong className="font-semibold">Server configuration required:</strong>{" "}
            {serverEnvDiagnostics?.vercelEnv ? (
              <>
                Add <code className="font-mono font-semibold">GEMINI_API_KEY</code> in Vercel{" "}
                <code className="font-mono font-semibold">{serverEnvDiagnostics.vercelEnv}</code>{" "}
                environment
                {serverEnvDiagnostics.gitBranch ? ` (${serverEnvDiagnostics.gitBranch})` : ""} and
                redeploy.
              </>
            ) : (
              <>
                Set <code className="font-mono font-semibold">GEMINI_API_KEY</code> in{" "}
                <code className="font-mono">.env.local</code> and restart.
              </>
            )}
          </span>
        </div>
      )}

      {tableMissing && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pastel-sky-border bg-pastel-sky-bg px-4 py-2.5 text-xs text-pastel-sky-ink">
          <div className="flex items-center gap-2">
            <CloudOff className="h-4 w-4 shrink-0" />
            <span>
              <strong className="font-semibold">Local log mode:</strong> Leads are stored in browser memory. Run{" "}
              <code className="font-mono font-semibold">supabase/schema.sql</code> for cloud sync.
            </span>
          </div>
          <button
            type="button"
            onClick={syncFromBackend}
            className="nf-btn-secondary min-h-[30px] px-2.5 py-1 text-[11px]"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Retry sync</span>
          </button>
        </div>
      )}

      {/* Hairline Telemetry Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-5 border-y border-hairline divide-y sm:divide-y-0 sm:divide-x divide-hairline">
        <div className="py-3.5 pr-4">
          <p className="text-xs text-ink-muted">Streak</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-pastel-peach-ink">
            {stats.streakDays}d
          </p>
        </div>
        <div className="py-3.5 sm:px-4">
          <p className="text-xs text-ink-muted">Sent Today</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-pastel-mint-ink">
            {stats.todaySent}
          </p>
        </div>
        <div className="py-3.5 sm:px-4">
          <p className="text-xs text-ink-muted">This Week</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-pastel-lavender-ink">
            {stats.thisWeek}
          </p>
        </div>
        <div className="py-3.5 sm:px-4">
          <p className="text-xs text-ink-muted">This Month</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-pastel-sky-ink">
            {stats.thisMonth}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 py-3.5 sm:pl-4">
          <p className="text-xs text-ink-muted">Total Sent</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-ink">
            {stats.totalSent}
          </p>
        </div>
      </section>

      {/* Main Split Workbench */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left: Input + Pitch Composer */}
        <div className="space-y-8 lg:col-span-7 min-w-0">
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-hairline pb-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  {inputMode === "sheet"
                    ? "Import Excel or CSV"
                    : inputMode === "maps"
                    ? "Google Maps Radius Discovery"
                    : "Smart Listing Paste"}
                </h3>
                <p className="text-xs text-ink-2">
                  {inputMode === "sheet"
                    ? "Upload spreadsheets to batch-generate tailored outreach messages."
                    : inputMode === "maps"
                    ? "Scan coordinates and optionally filter businesses needing service."
                    : "Paste a Google Business snippet to extract contact details and angle."}
                </p>
              </div>

              <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => setInputMode("paste")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors ${
                    inputMode === "paste"
                      ? "bg-surface-elevated text-ink"
                      : "text-ink-2 hover:text-ink"
                  }`}
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  <span>Paste</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("sheet")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors ${
                    inputMode === "sheet"
                      ? "bg-surface-elevated text-ink"
                      : "text-ink-2 hover:text-ink"
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("maps")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors ${
                    inputMode === "maps"
                      ? "bg-surface-elevated text-ink"
                      : "text-ink-2 hover:text-ink"
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Maps</span>
                </button>
              </div>
            </div>

            {inputMode === "paste" ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePasteAndGenerate}
                    disabled={generating || bulkRunning}
                    className="nf-btn flex-1 border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink hover:opacity-90"
                  >
                    <ClipboardPaste className="h-4 w-4" />
                    <span>Paste &amp; Generate</span>
                  </button>
                  <button type="button" onClick={handlePasteOnly} className="nf-btn-secondary">
                    <Clipboard className="h-3.5 w-3.5" />
                    <span>Paste</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawText("");
                      setGenError(null);
                      rawTextareaRef.current?.focus();
                    }}
                    className="nf-btn-secondary"
                  >
                    Clear
                  </button>
                </div>

                <textarea
                  ref={rawTextareaRef}
                  rows={5}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste Google Business snippet, e.g. Sharma Dental Clinic, 4.2 stars (14), +91 98765 43210, No website listed"
                  className="nf-input resize-y p-3 leading-relaxed"
                />
              </>
            ) : inputMode === "sheet" ? (
              <div className="space-y-3">
                <input
                  ref={sheetInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleSpreadsheetFile(file);
                    e.target.value = "";
                  }}
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleSpreadsheetFile(file);
                  }}
                  className={`flex flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition-colors ${
                    isDraggingFile
                      ? "border-pastel-mint-border bg-pastel-mint-bg"
                      : "border-hairline-strong bg-surface"
                  }`}
                >
                  <Upload className="h-5 w-5 text-pastel-mint-ink" />
                  <p className="mt-2 text-xs font-semibold text-ink">
                    {sheetFileName ? `Loaded: ${sheetFileName}` : "Drop Excel or CSV file here"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-2">
                    Detects business name, phone, website, rating, city, and notes.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={bulkRunning}
                      onClick={() => sheetInputRef.current?.click()}
                      className="nf-btn-mint"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>{sheetFileName ? "Replace sheet" : "Select file"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSampleTemplate}
                      className="nf-btn-secondary"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Sample CSV</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 border-y border-hairline py-2.5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-ink-2">
                    <input
                      type="checkbox"
                      checked={autoStartBulk}
                      onChange={(e) => setAutoStartBulk(e.target.checked)}
                    />
                    <span>Auto-generate on upload</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-ink-2">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                    />
                    <span>Skip duplicates</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-ink-2">
                    <input
                      type="checkbox"
                      checked={autoDownloadJson}
                      onChange={(e) => setAutoDownloadJson(e.target.checked)}
                    />
                    <span>Auto-export batch JSON</span>
                  </label>
                </div>

                {sheetNames.length > 1 && (
                  <div className="flex items-center gap-2">
                    <label htmlFor="oe-worksheet" className="text-xs font-medium text-ink-2">
                      Worksheet
                    </label>
                    <select
                      id="oe-worksheet"
                      value={selectedSheet}
                      disabled={bulkRunning}
                      onChange={(e) => handleSelectWorksheet(e.target.value)}
                      className="nf-input w-auto py-1"
                    >
                      {sheetNames.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {sheetRows.length > 0 && (() => {
                  const doneCount = sheetRows.filter((r) => r.status === "done").length;
                  const skippedCount = sheetRows.filter((r) => r.status === "skipped").length;
                  const errorCount = sheetRows.filter((r) => r.status === "error").length;
                  const processedCount = doneCount + skippedCount + errorCount;
                  const pct = Math.round((processedCount / sheetRows.length) * 100);

                  return (
                    <div className="space-y-2.5 border-y border-hairline py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                        <span className="font-semibold text-ink">
                          Batch progress: {processedCount} / {sheetRows.length} ({pct}%)
                        </span>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-2">
                          <span>{doneCount} generated</span>
                          <span>{skippedCount} skipped</span>
                          <span>{errorCount} errors</span>
                          {!bulkRunning && lastBatchJson && lastBatchJson.leads.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const payload = downloadOutreachJson(
                                  lastBatchJson.leads,
                                  lastBatchJson.source,
                                  "nexusforge-outreach-batch"
                                );
                                success(
                                  "Batch JSON downloaded",
                                  `Saved ${payload.clients.length} client(s).`
                                );
                              }}
                              className="nf-badge border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                            >
                              <Download className="h-3 w-3" />
                              <span>Batch JSON</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                        <div style={{ width: `${pct}%` }} className="h-full bg-pastel-mint-ink" />
                      </div>

                      <div className="max-h-48 divide-y divide-hairline overflow-y-auto border-t border-hairline">
                        {sheetRows.map((row) => (
                          <div key={row.rowIndex} className="flex items-center justify-between gap-2 py-2 text-xs">
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                disabled={!row.generatedLeadId}
                                onClick={() => {
                                  const match = leads.find((l) => l.id === row.generatedLeadId);
                                  if (match) loadLeadIntoEditor(match);
                                }}
                                className={`truncate block text-left font-medium ${
                                  row.generatedLeadId ? "text-pastel-mint-ink hover:underline" : "text-ink"
                                }`}
                              >
                                {row.rowIndex}. {row.businessName}
                              </button>
                              <p className="truncate font-mono text-[11px] text-ink-muted">
                                {row.phoneNumber ? `+91 ${row.phoneNumber}` : "No number"}
                                {row.website ? `, ${row.website}` : ""}
                                {row.error ? ` (${row.error})` : ""}
                              </p>
                            </div>
                            <span
                              className={`nf-badge shrink-0 text-[10px] ${
                                row.status === "done"
                                  ? "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                                  : row.status === "generating"
                                  ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink"
                                  : row.status === "skipped"
                                  ? "border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink"
                                  : row.status === "error"
                                  ? "border-pastel-rose-border bg-pastel-rose-bg text-pastel-rose-ink"
                                  : "border-hairline bg-surface text-ink-muted"
                              }`}
                            >
                              {row.status === "generating"
                                ? "Generating…"
                                : row.status === "done"
                                ? "Generated"
                                : row.status === "skipped"
                                ? "Skipped"
                                : row.status === "error"
                                ? "Error"
                                : "Queued"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="space-y-3.5">
                {mapsKeyConfigured === false && (
                  <div className="flex items-start gap-2 rounded-lg border border-pastel-amber-border bg-pastel-amber-bg px-3 py-2 text-[11px] text-pastel-amber-ink">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      <code className="font-mono font-semibold">GOOGLE_MAPS_API_KEY</code> is missing; falling back to Gemini Maps Grounding.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="oe-coords" className="text-xs font-medium text-ink-2">
                        Coordinates or Maps URL
                      </label>
                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-pastel-mint-ink hover:underline"
                      >
                        <Crosshair className="h-3 w-3" />
                        <span>My location</span>
                      </button>
                    </div>
                    <input
                      id="oe-coords"
                      type="text"
                      value={mapsCoordInput}
                      onChange={(e) => setMapsCoordInput(e.target.value)}
                      placeholder="23.6739, 86.9524 or Google Maps link"
                      className="nf-input font-mono"
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="oe-radius" className="text-xs font-medium text-ink-2">
                        Radius (km)
                      </label>
                      <div className="flex items-center gap-1">
                        {["1", "3", "5", "10", "25"].map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setMapsRadiusKm(r)}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                              mapsRadiusKm === r
                                ? "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                                : "border-hairline text-ink-2 hover:text-ink"
                            }`}
                          >
                            {r} km
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      id="oe-radius"
                      type="number"
                      min="0.1"
                      max="50"
                      step="0.5"
                      value={mapsRadiusKm}
                      onChange={(e) => setMapsRadiusKm(e.target.value)}
                      className="nf-input font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <label htmlFor="oe-niche" className="mb-1 block text-xs font-medium text-ink-2">
                      Business niche (optional)
                    </label>
                    <input
                      id="oe-niche"
                      type="text"
                      value={mapsKeyword}
                      onChange={(e) => setMapsKeyword(e.target.value)}
                      placeholder="e.g., dental clinic, gym, real estate"
                      className="nf-input"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label htmlFor="oe-max" className="mb-1 block text-xs font-medium text-ink-2">
                      Max leads
                    </label>
                    <select
                      id="oe-max"
                      value={mapsMaxResults}
                      onChange={(e) => setMapsMaxResults(Number(e.target.value))}
                      className="nf-input"
                    >
                      <option value={10}>Up to 10</option>
                      <option value={20}>Up to 20</option>
                      <option value={30}>Up to 30</option>
                      <option value={40}>Up to 40</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 border-y border-hairline py-2.5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-ink">
                    <input
                      type="checkbox"
                      checked={mapsAiFilter}
                      onChange={(e) => setMapsAiFilter(e.target.checked)}
                    />
                    <span>AI filter service fit</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-ink-2">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                    />
                    <span>Skip duplicates</span>
                  </label>
                </div>

                {mapsError && (
                  <div className="flex items-start gap-2 rounded-lg border border-pastel-rose-border bg-pastel-rose-bg px-3 py-2 text-xs text-pastel-rose-ink">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{mapsError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleScanGoogleMaps}
                  disabled={mapsScanning || mapsQualifying || bulkRunning}
                  className="nf-btn-sky w-full"
                >
                  {mapsScanning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Scanning {mapsRadiusKm} km…</span>
                    </>
                  ) : (
                    <>
                      <Compass className="h-4 w-4" />
                      <span>{mapsAiFilter ? "Scan & AI Filter" : "Scan Google Maps"}</span>
                    </>
                  )}
                </button>

                {mapsLeads.length > 0 && (() => {
                  const qualifiedMapsLeads = mapsLeads.filter((l) => l.needsService !== false);
                  const excludedMapsLeads = mapsLeads.filter((l) => l.needsService === false);
                  const visibleMapsLeads =
                    mapsViewFilter === "qualified"
                      ? qualifiedMapsLeads
                      : mapsViewFilter === "excluded"
                      ? excludedMapsLeads
                      : mapsLeads;

                  return (
                    <div className="space-y-3 border-t border-hairline pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-ink tabular-nums">
                            {mapsAiFilteredApplied
                              ? `${qualifiedMapsLeads.length} qualified, ${excludedMapsLeads.length} filtered`
                              : `${mapsLeads.length} businesses found`}
                          </span>
                          {mapsProvider && (
                            <span className="nf-badge border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink text-[10px]">
                              {mapsProvider === "google_places" ? "Places API" : "Gemini Maps"}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={mapsQualifying || mapsScanning}
                            onClick={handleRunAiFilterOnExistingMapsLeads}
                            className="nf-btn border-pastel-lavender-border bg-pastel-lavender-bg px-2.5 py-1 text-[11px] text-pastel-lavender-ink"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>
                              {mapsQualifying
                                ? "Filtering…"
                                : mapsAiFilteredApplied
                                ? "Re-filter"
                                : "AI filter"}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const targetPool =
                                visibleMapsLeads.length > 0 ? visibleMapsLeads : mapsLeads;
                              const allVisibleSelected = targetPool.every((l) =>
                                selectedMapLeadIds.includes(l.id)
                              );
                              setSelectedMapLeadIds(
                                allVisibleSelected
                                  ? selectedMapLeadIds.filter(
                                      (id) => !targetPool.some((l) => l.id === id)
                                    )
                                  : Array.from(
                                      new Set([
                                        ...selectedMapLeadIds,
                                        ...targetPool.map((l) => l.id),
                                      ])
                                    )
                              );
                            }}
                            className="nf-btn-secondary min-h-[30px] px-2.5 py-1 text-[11px]"
                          >
                            Toggle all
                          </button>

                          <button
                            type="button"
                            onClick={handleExportMapsCsv}
                            className="nf-btn-secondary min-h-[30px] px-2.5 py-1 text-[11px]"
                          >
                            <Download className="h-3 w-3" />
                            <span>Export CSV</span>
                          </button>
                        </div>
                      </div>

                      {mapsAiFilteredApplied && (
                        <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-[11px]">
                          {(
                            [
                              { key: "qualified", label: `Needs Service (${qualifiedMapsLeads.length})` },
                              { key: "excluded", label: `Filtered (${excludedMapsLeads.length})` },
                              { key: "all", label: `All (${mapsLeads.length})` },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.key}
                              type="button"
                              onClick={() => setMapsViewFilter(tab.key)}
                              className={`rounded-md px-2 py-1 font-medium transition-colors ${
                                mapsViewFilter === tab.key
                                  ? "bg-surface-elevated text-ink"
                                  : "text-ink-2 hover:text-ink"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="max-h-80 divide-y divide-hairline overflow-y-auto border-y border-hairline">
                        {visibleMapsLeads.map((item) => {
                          const checked = selectedMapLeadIds.includes(item.id);
                          const isExcluded = item.needsService === false;

                          return (
                            <div key={item.id} className="flex items-start gap-2.5 py-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleMapLead(item.id)}
                                className="mt-1 h-3.5 w-3.5 rounded border-hairline-strong"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                    <span
                                      className={`nf-badge text-[10px] ${
                                        isExcluded
                                          ? "border-hairline bg-surface text-ink-muted"
                                          : item.priority === "HOT"
                                          ? "border-pastel-rose-border bg-pastel-rose-bg text-pastel-rose-ink"
                                          : item.priority === "WARM"
                                          ? "border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink"
                                          : "border-hairline bg-surface text-ink-2"
                                      }`}
                                    >
                                      {isExcluded ? "Filtered" : item.priority}
                                    </span>
                                    {item.needScore !== null && item.needScore !== undefined && (
                                      <span className="nf-badge border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink text-[10px] tabular-nums">
                                        {item.needScore}% fit
                                      </span>
                                    )}
                                    <span className="truncate text-xs font-semibold text-ink">
                                      {item.businessName}
                                    </span>
                                    <span className="text-[11px] text-ink-muted">
                                      {item.category}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0 text-[11px]">
                                    {item.distanceKm !== null && (
                                      <span className="text-ink-2 tabular-nums">
                                        {item.distanceKm} km
                                      </span>
                                    )}
                                    <a
                                      href={item.googleMapsUri}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-0.5 font-medium text-pastel-sky-ink hover:underline"
                                    >
                                      <span>Maps</span>
                                      <ExternalLink className="h-2.5 w-2.5" />
                                    </a>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-2">
                                  <span className="inline-flex items-center gap-1">
                                    <Star className="h-3 w-3 text-pastel-amber-ink" />
                                    {item.rating !== null
                                      ? `${item.rating} (${item.reviewCount ?? 0})`
                                      : "No reviews"}
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-mono">
                                    <Phone className="h-3 w-3 text-ink-muted" />
                                    {item.rawPhone ||
                                      (item.phoneNumber ? `+91 ${item.phoneNumber}` : "Not listed")}
                                  </span>
                                  {item.website ? (
                                    <a
                                      href={item.website}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="truncate max-w-[200px] text-pastel-sky-ink hover:underline"
                                    >
                                      {item.website.replace(/^https?:\/\//, "")}
                                    </a>
                                  ) : (
                                    <span className="font-medium text-pastel-amber-ink">
                                      No website
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-[11px] text-ink-2">
                                    {item.qualificationReason || item.pitchAngle}
                                  </p>
                                  {!isExcluded && (
                                    <button
                                      type="button"
                                      disabled={generating || bulkRunning}
                                      onClick={() => runGeneration(item.rawText)}
                                      className="nf-badge border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink hover:opacity-85 disabled:opacity-50"
                                    >
                                      Quick pitch
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Service & Tone */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="oe-service" className="mb-1 block text-xs font-medium text-ink-2">
                  Service offer
                </label>
                <select
                  id="oe-service"
                  value={service}
                  onChange={(e) => setService(e.target.value as OutreachServiceSelection)}
                  className="nf-input"
                >
                  <option value="Auto-Detect Best Pitch (Smart)">
                    Auto-Detect Best Pitch (Smart)
                  </option>
                  <option value="Website + GBP Setup">Website + GBP Setup</option>
                  <option value="24/7 AI WhatsApp Receptionist">
                    24/7 AI WhatsApp Receptionist
                  </option>
                </select>
              </div>

              <div>
                <span className="mb-1 block text-xs font-medium text-ink-2">Message tone</span>
                <div
                  className="grid grid-cols-2 gap-1 rounded-lg border border-hairline bg-surface p-0.5"
                  role="radiogroup"
                  aria-label="Message Tone"
                >
                  {(["Short English", "Natural Hinglish"] as OutreachTone[]).map((t) => {
                    const active = tone === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setTone(t)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          active ? "bg-surface-elevated text-ink" : "text-ink-2 hover:text-ink"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {genError && (
              <div className="flex items-center gap-2 rounded-lg border border-pastel-rose-border bg-pastel-rose-bg px-3 py-2 text-xs text-pastel-rose-ink">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{genError}</span>
              </div>
            )}

            {inputMode === "paste" ? (
              <button
                type="button"
                onClick={() => runGeneration()}
                disabled={generating || bulkRunning}
                className="nf-btn-mint w-full whitespace-nowrap"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating…</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4" />
                    <span>Generate outreach</span>
                  </>
                )}
              </button>
            ) : inputMode === "maps" ? (
              <button
                type="button"
                disabled={selectedMapLeadIds.length === 0 || bulkRunning || mapsScanning}
                onClick={handleGenerateFromSelectedMapsLeads}
                className="nf-btn-mint w-full"
              >
                <Zap className="h-4 w-4" />
                <span>
                  {mapsLeads.length === 0
                    ? "Scan coordinates first"
                    : `Generate pitches (${selectedMapLeadIds.length})`}
                </span>
              </button>
            ) : bulkRunning ? (
              <button
                type="button"
                onClick={() => {
                  bulkStopRef.current = true;
                }}
                className="nf-btn-danger w-full"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop batch</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  sheetRows.length === 0 ||
                  sheetRows.every((r) => r.status === "done" || r.status === "skipped")
                }
                onClick={() => runBulkGeneration(sheetRows, skipDuplicates)}
                className="nf-btn-mint w-full"
              >
                <Play className="h-3.5 w-3.5" />
                <span>
                  {sheetRows.length === 0
                    ? "Select Excel or CSV above"
                    : sheetRows.some((r) => r.status === "done" || r.status === "skipped")
                    ? "Generate remaining rows"
                    : `Generate all (${sheetRows.length})`}
                </span>
              </button>
            )}
          </section>

          {/* Ready-to-Send Pitch Composer */}
          {activeLead && (
            <section className="space-y-4 border-t border-hairline pt-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-ink">{activeLead.businessName}</h3>
                  <p className="text-xs text-ink-2">
                    {activeLead.recommendedService}, {activeLead.detectedGap || "Opportunity detected"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`nf-badge ${
                      activeLead.status === "Sent"
                        ? "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                        : "border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink"
                    }`}
                  >
                    {activeLead.status}
                  </span>
                  {activeLead.crmLeadId ? (
                    <Link
                      href="/growth?tab=crm"
                      className="nf-badge border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink"
                    >
                      <Check className="h-3 w-3" />
                      <span>In CRM</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePushToCRM(activeLead)}
                      disabled={pushingToCrmId === activeLead.id}
                      className="nf-badge border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink hover:opacity-85 disabled:opacity-50"
                    >
                      <Briefcase className="h-3 w-3" />
                      <span>{pushingToCrmId === activeLead.id ? "Pushing…" : "Push to CRM"}</span>
                    </button>
                  )}
                </div>
              </div>

              {duplicateNotice && (
                <div className="flex items-start gap-2 rounded-lg border border-pastel-amber-border bg-pastel-amber-bg px-3 py-2 text-xs text-pastel-amber-ink">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{duplicateNotice}</span>
                </div>
              )}

              <div>
                <label htmlFor="oe-phone" className="mb-1 block text-xs font-medium text-ink-2">
                  WhatsApp number
                </label>
                <div className="flex items-center overflow-hidden rounded-lg border border-hairline bg-surface-elevated focus-within:border-[var(--focus-ring)]">
                  <span className="border-r border-hairline bg-surface px-3 py-2 font-mono text-xs text-ink-2">
                    +91
                  </span>
                  <input
                    id="oe-phone"
                    ref={phoneInputRef}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={editorPhone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="9876543210"
                    className="w-full bg-transparent px-3 py-2 font-mono text-xs font-semibold text-ink focus:outline-none"
                  />
                </div>
                {!validPhone && (
                  <p className="mt-1 text-[11px] text-pastel-amber-ink">
                    Enter a valid 10-digit mobile number to enable direct WhatsApp dispatch.
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="oe-msg" className="text-xs font-medium text-ink-2">
                    Pitch draft
                  </label>
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {messageStats.words} words, {messageStats.lines} lines
                  </span>
                </div>
                <textarea
                  id="oe-msg"
                  ref={msgTextareaRef}
                  rows={5}
                  value={editorMessage}
                  onChange={(e) => handleMessageChange(e.target.value)}
                  className="nf-input resize-y p-3 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <a
                  href={whatsappUrl || "#"}
                  target={whatsappUrl ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className={`nf-btn-mint ${!whatsappUrl ? "opacity-60" : ""}`}
                >
                  <Send className="h-4 w-4" />
                  <span>Send on WhatsApp</span>
                </a>

                <button type="button" onClick={handleCopyMessage} className="nf-btn-secondary">
                  <Copy className="h-4 w-4" />
                  <span>Copy draft</span>
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right: Outreach Ledger */}
        <section className="lg:col-span-5 space-y-4 min-w-0 lg:border-l lg:border-hairline lg:pl-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-ink">Outreach Log</h3>
                <span
                  className={`nf-badge text-[10px] ${
                    syncState === "synced"
                      ? "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink"
                      : syncState === "error"
                      ? "border-pastel-rose-border bg-pastel-rose-bg text-pastel-rose-ink"
                      : "border-hairline bg-surface text-ink-2"
                  }`}
                >
                  <Cloud className="h-3 w-3" />
                  <span>
                    {syncState === "synced"
                      ? "Synced"
                      : syncState === "syncing"
                      ? "Syncing…"
                      : syncState === "error"
                      ? "Sync issue"
                      : "Local"}
                  </span>
                </span>
              </div>
              <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                {leads.length} total, {stats.totalSent} sent
                {stats.skippedCount > 0 ? `, ${stats.skippedCount} skipped` : ""}
                {stats.errorCount > 0 ? `, ${stats.errorCount} errors` : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportCsv}
                className="nf-btn-secondary min-h-[30px] px-2.5 py-1 text-[11px]"
              >
                <Download className="h-3 w-3" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                disabled={!lastBatchJson || lastBatchJson.leads.length === 0}
                className="nf-btn border-pastel-mint-border bg-pastel-mint-bg min-h-[30px] px-2.5 py-1 text-[11px] text-pastel-mint-ink"
              >
                <Download className="h-3 w-3" />
                <span>JSON</span>
              </button>
              {leads.length > 0 && !confirmClearAll && (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="nf-btn-secondary min-h-[30px] px-2.5 py-1 text-[11px]"
                >
                  Clear
                </button>
              )}
              {confirmClearAll && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleClearAllLogs}
                    className="nf-btn-danger min-h-[30px] px-2 py-1 text-[11px]"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="nf-btn-secondary min-h-[30px] px-2 py-1 text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-muted" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search business or phone…"
                className="nf-input pl-8"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-hairline bg-surface p-0.5 text-[11px]">
              {(["all", "Pending", "Sent", "Skipped", "Error"] as const).map((tab) => {
                const count =
                  tab === "Skipped"
                    ? stats.skippedCount
                    : tab === "Error"
                    ? stats.errorCount
                    : null;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLogFilter(tab)}
                    className={`rounded-md px-2 py-1 font-medium transition-colors ${
                      logFilter === tab
                        ? "bg-surface-elevated text-ink"
                        : "text-ink-2 hover:text-ink"
                    }`}
                  >
                    {tab === "all" ? "All" : tab}
                    {count !== null && count > 0 ? ` (${count})` : ""}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredLeads.length === 0 ? (
            <div className="border-y border-hairline py-10 text-center text-xs text-ink-muted">
              {leads.length === 0
                ? "Generated leads appear here to prevent duplicate outreach."
                : "No outreach records match your filter."}
            </div>
          ) : (
            <ul className="max-h-[620px] divide-y divide-hairline overflow-y-auto border-t border-hairline">
              {filteredLeads.map((lead) => {
                const isSent = lead.status === "Sent";
                const isSkipped = lead.status === "Skipped";
                const isError = lead.status === "Error";
                const isIssue = isSkipped || isError;
                const isSelected = lead.id === activeLeadId;

                return (
                  <li
                    key={lead.id}
                    className={`py-3 px-2 rounded-md transition-colors ${
                      isSelected ? "bg-pastel-mint-bg" : "hover:bg-surface"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (isIssue && !lead.message) {
                            info(
                              isError ? "Generation error" : "Skipped lead",
                              lead.statusReason || "Use Retry below to re-run generation."
                            );
                            return;
                          }
                          loadLeadIntoEditor(lead);
                          info("Loaded in editor", `Editing ${lead.businessName}`);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold text-ink">
                          {lead.businessName}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                          {lead.phoneNumber ? `+91 ${lead.phoneNumber}` : "No number"}
                          <span className="ml-2">{formatOutreachDateShort(lead.createdAt)}</span>
                        </p>
                      </button>

                      <span
                        className={`nf-badge shrink-0 text-[10px] ${
                          isSent
                            ? "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                            : isError
                            ? "border-pastel-rose-border bg-pastel-rose-bg text-pastel-rose-ink"
                            : isSkipped
                            ? "border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink"
                            : "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink"
                        }`}
                      >
                        {lead.status}
                      </span>
                    </div>

                    <p className="mt-1.5 truncate text-[11px] text-ink-2">
                      {isIssue
                        ? lead.statusReason || lead.detectedGap || "Check error reason"
                        : `${lead.recommendedService}: ${lead.detectedGap}`}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {isIssue ? (
                          <button
                            type="button"
                            onClick={() => handleRetryLogItem(lead)}
                            disabled={retryingLeadId === lead.id}
                            className="nf-badge border-pastel-lavender-border bg-pastel-lavender-bg px-2 py-0.5 text-pastel-lavender-ink"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>{retryingLeadId === lead.id ? "Retrying…" : "Retry"}</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleMarkStatus(lead.id, isSent ? "Pending" : "Sent")}
                              className={`nf-badge px-2 py-0.5 ${
                                isSent
                                  ? "border-hairline bg-surface-elevated text-ink-2"
                                  : "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                              }`}
                            >
                              {isSent ? "Mark Pending" : "Mark Sent"}
                            </button>

                            {lead.crmLeadId ? (
                              <Link
                                href="/growth?tab=crm"
                                className="nf-badge border-pastel-sky-border bg-pastel-sky-bg px-2 py-0.5 text-pastel-sky-ink"
                              >
                                <Check className="h-3 w-3" />
                                <span>In CRM</span>
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handlePushToCRM(lead)}
                                disabled={pushingToCrmId === lead.id}
                                className="nf-badge border-pastel-sky-border bg-pastel-sky-bg px-2 py-0.5 text-pastel-sky-ink"
                              >
                                <Briefcase className="h-3 w-3" />
                                <span>{pushingToCrmId === lead.id ? "…" : "To CRM"}</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteLead(lead.id)}
                        aria-label={`Delete ${lead.businessName}`}
                        className="flex h-7 w-7 items-center justify-center rounded text-ink-muted hover:bg-pastel-rose-bg hover:text-pastel-rose-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
