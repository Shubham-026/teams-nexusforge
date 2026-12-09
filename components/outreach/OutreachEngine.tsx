"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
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
  buildWhatsAppUrl,
  calculateOutreachStats,
  DEFAULT_OUTREACH_MODEL,
  formatOutreachDateShort,
  generateOutreachId,
  isValidTenDigitPhone,
  loadLocalOutreachLeads,
  mapLeadsToSpreadsheetCandidates,
  OUTREACH_STORAGE_KEYS,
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
  const [bulkRunning, setBulkRunning] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const sheetInputRef = useRef<HTMLInputElement>(null);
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

  // Bulk Sheet Auto-Generation Loop
  const runBulkGeneration = useCallback(
    async (
      candidatesToRun: SpreadsheetLeadCandidate[],
      shouldSkipDuplicates = skipDuplicates
    ) => {
      setGenError(null);
      if (candidatesToRun.length === 0) return;

      bulkStopRef.current = false;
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

      setBulkRunning(false);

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
          }.`
        );
      }
    },
    [
      autoSyncCRM,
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
    const blob = new Blob([`\uFEFF${SAMPLE_OUTREACH_TEMPLATE_CSV}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nexusforge-outreach-sample.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
    const csv = buildGoogleMapsLeadsCsv(mapsLeads);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const todayStr = new Date().toISOString().slice(0, 10);
    link.download = `google-maps-leads-${mapsRadiusKm || "5"}km-${todayStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
    await runBulkGeneration(candidates, skipDuplicates);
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
    const csv = buildOutreachCsv(leads);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const todayStr = new Date().toISOString().slice(0, 10);
    link.download = `nexusforge-outreach-leads-${todayStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    success("CSV Exported", `Exported ${leads.length} outreach leads.`);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-carbon-100">
              AI WhatsApp Outreach Engine
            </h1>
            <span className="rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 px-2 py-0.5 text-xs font-semibold text-pastel-mint-600 dark:text-pastel-mint-300">
              Gemini + WhatsApp
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-carbon-400">
            Turn Google Business Profile snippets into tailored WhatsApp cold pitches and sync warm leads into Sales CRM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/crm"
            className="flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-carbon-200 shadow-soft-sm transition-all hover:bg-slate-50 dark:hover:bg-carbon-800"
          >
            <Briefcase className="h-3.5 w-3.5 text-pastel-sky-500 dark:text-pastel-sky-300" />
            <span>Sales CRM</span>
            <ArrowUpRight className="h-3 w-3 text-slate-400" />
          </Link>

          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-carbon-200 shadow-soft-sm transition-all hover:border-pastel-lavender-300 dark:hover:border-pastel-lavender-400/40"
          >
            <Settings className="h-3.5 w-3.5 text-slate-500 dark:text-carbon-400" />
            <span>Outreach Settings</span>
          </button>
        </div>
      </div>

      {/* Collapsible Settings Drawer */}
      {settingsOpen && (
        <section className="rounded-lg border border-pastel-lavender-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 p-4 sm:p-5 shadow-soft-md">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-carbon-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300">
                <Settings className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-carbon-100">
                  Outreach Preferences
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-carbon-400">
                  Gemini API key is managed securely on the server (.env). Customize model and sender signature here.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 text-slate-400 hover:bg-slate-50 dark:hover:bg-carbon-800 hover:text-slate-700 dark:hover:text-carbon-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-end">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-carbon-300">
                  Gemini Model
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 focus:border-pastel-lavender-400 focus:outline-none"
                >
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Recommended)</option>
                  <option value="gemini-3.5-flash">gemini-3.5-flash</option>
                  <option value="gemini-flash-lite-latest">gemini-flash-lite-latest</option>
                  <option value="gemini-flash-latest">gemini-flash-latest</option>
                </select>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-carbon-300">
                    Sender Identity in Pitch
                  </label>
                  {teamMember?.name && (
                    <button
                      type="button"
                      onClick={() => setSenderName(teamMember.name.split(" ")[0])}
                      className="text-[11px] font-medium text-pastel-lavender-500 dark:text-pastel-lavender-300 hover:underline"
                    >
                      Use my name ({teamMember.name.split(" ")[0]})
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Atul"
                  className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 focus:border-pastel-lavender-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-md border border-slate-200 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-950/60 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-carbon-200">
                  Auto-sync outreach leads &amp; Sent status to Sales CRM
                </p>
                <p className="text-[11px] text-slate-500 dark:text-carbon-400">
                  Automatically creates CRM leads on generation and advances stage to Outreach &amp; Discovery when sent.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 shrink-0 text-xs font-semibold text-slate-700 dark:text-carbon-200">
                <input
                  type="checkbox"
                  checked={autoSyncCRM}
                  onChange={(e) => {
                    const nextVal = e.target.checked;
                    setAutoSyncCRM(nextVal);
                    try {
                      localStorage.setItem(OUTREACH_STORAGE_KEYS.AUTO_SYNC_CRM, String(nextVal));
                    } catch {
                      // ignore
                    }
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-pastel-mint-500 focus:ring-pastel-mint-400"
                />
                <span>{autoSyncCRM ? "Enabled" : "Off"}</span>
              </label>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                className="rounded-md border border-pastel-mint-300 dark:border-pastel-mint-400/50 bg-pastel-mint-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm hover:bg-pastel-mint-400"
              >
                Save Preferences
              </button>
            </div>
          </form>
        </section>
      )}

      {/* API Route Runtime Error Banner (distinct from missing GEMINI_API_KEY) */}
      {serverApiError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 px-4 py-3 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-rose-300" />
            <span>
              <strong>Outreach API Error:</strong> {serverApiError}
            </span>
          </div>
        </div>
      )}

      {/* Server Env Key Warning Banner (only shown if .env GEMINI_API_KEY is empty) */}
      {!serverApiError && serverKeyConfigured === false && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/15 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500 dark:text-amber-300" />
            <span>
              <strong>Server Configuration Required:</strong>{" "}
              {serverEnvDiagnostics?.vercelEnv ? (
                <>
                  No Gemini key found in Vercel{" "}
                  <code className="font-mono font-semibold">
                    {serverEnvDiagnostics.vercelEnv}
                  </code>{" "}
                  environment
                  {serverEnvDiagnostics.gitBranch
                    ? ` (branch: ${serverEnvDiagnostics.gitBranch})`
                    : ""}
                  . In Vercel{" "}
                  <strong>Settings → Environment Variables</strong>, add{" "}
                  <code className="font-mono font-semibold">GEMINI_API_KEY</code>{" "}
                  with both <strong>Production</strong> &amp;{" "}
                  <strong>Preview</strong> enabled (no quotes), then trigger a{" "}
                  <strong>Redeploy</strong>.
                </>
              ) : (
                <>
                  Set <code className="font-mono font-semibold">GEMINI_API_KEY</code>{" "}
                  in <code className="font-mono">.env.local</code> /{" "}
                  <code className="font-mono">.env</code> and restart the server.
                </>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Supabase Table Notice if schema update not yet run */}
      {tableMissing && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50/80 dark:bg-pastel-sky-500/15 px-4 py-2.5 text-xs text-slate-700 dark:text-pastel-sky-200">
          <div className="flex items-center gap-2">
            <CloudOff className="h-4 w-4 shrink-0 text-pastel-sky-500 dark:text-pastel-sky-300" />
            <span>
              <strong>Local Log Mode:</strong> Leads are safely saved in your browser. Run the latest{" "}
              <code className="font-mono font-semibold">supabase/schema.sql</code> to enable team-wide Supabase cloud sync.
            </span>
          </div>
          <button
            type="button"
            onClick={syncFromBackend}
            className="inline-flex items-center gap-1 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-white dark:bg-carbon-900 px-2.5 py-1 text-[11px] font-semibold text-pastel-sky-600 dark:text-pastel-sky-300"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Retry Sync</span>
          </button>
        </div>
      )}

      {/* Stats Overview */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-lg border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50/70 dark:bg-carbon-900 p-3.5 shadow-soft-sm">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
            <span>Daily Streak</span>
            <Flame className="h-4 w-4 text-pastel-peach-500 dark:text-pastel-peach-300" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-carbon-100">
            {stats.streakDays}d
          </p>
        </div>

        <div className="rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50/70 dark:bg-carbon-900 p-3.5 shadow-soft-sm">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
            <span>Daily Outreach</span>
            <Send className="h-4 w-4 text-pastel-mint-500 dark:text-pastel-mint-300" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-carbon-100">
            {stats.todaySent}
          </p>
        </div>

        <div className="rounded-lg border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50/70 dark:bg-carbon-900 p-3.5 shadow-soft-sm">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
            <span>Sent This Week</span>
            <TrendingUp className="h-4 w-4 text-pastel-lavender-500 dark:text-pastel-lavender-300" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-carbon-100">
            {stats.thisWeek}
          </p>
        </div>

        <div className="rounded-lg border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50/70 dark:bg-carbon-900 p-3.5 shadow-soft-sm">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
            <span>Sent This Month</span>
            <MessageSquare className="h-4 w-4 text-pastel-sky-500 dark:text-pastel-sky-300" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-carbon-100">
            {stats.thisMonth}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50/70 dark:bg-carbon-900 p-3.5 shadow-soft-sm">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
            <span>Total Sent</span>
            <CheckCircle2 className="h-4 w-4 text-pastel-mint-500 dark:text-pastel-mint-300" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-carbon-100">
            {stats.totalSent}
          </p>
        </div>
      </section>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Smart Paste Generator + Ready-to-Send Editor */}
        <div className="space-y-5 lg:col-span-7">
          {/* Smart Paste & Bulk Excel/CSV Generator Card */}
          <section className="rounded-lg border border-slate-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-5 shadow-soft-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300">
                  {inputMode === "sheet" ? (
                    <FileSpreadsheet className="h-4 w-4" />
                  ) : inputMode === "maps" ? (
                    <MapPin className="h-4 w-4" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-carbon-100">
                    {inputMode === "sheet"
                      ? "Import Excel / CSV Sheet"
                      : inputMode === "maps"
                      ? "Google Maps Radius Finder"
                      : "Smart Paste (Google Maps / GBP)"}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-carbon-400">
                    {inputMode === "sheet"
                      ? "Upload .xlsx, .xls, or .csv to auto-generate outreach for every row"
                      : inputMode === "maps"
                      ? "Enter coordinates and radius to extract Google Maps leads automatically"
                      : "Paste raw listing details to extract contact & pitch"}
                  </p>
                </div>
              </div>

              {/* Input Mode Switcher */}
              <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-950 p-0.5">
                <button
                  type="button"
                  onClick={() => setInputMode("paste")}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold transition-all ${
                    inputMode === "paste"
                      ? "bg-white dark:bg-carbon-800 text-slate-900 dark:text-carbon-100 shadow-soft-sm"
                      : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200"
                  }`}
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  <span>Single Paste</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("sheet")}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold transition-all ${
                    inputMode === "sheet"
                      ? "bg-white dark:bg-carbon-800 text-slate-900 dark:text-carbon-100 shadow-soft-sm"
                      : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200"
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Excel / CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("maps")}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold transition-all ${
                    inputMode === "maps"
                      ? "bg-white dark:bg-carbon-800 text-slate-900 dark:text-carbon-100 shadow-soft-sm"
                      : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200"
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Maps Radius</span>
                </button>
              </div>
            </div>

            {inputMode === "paste" ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handlePasteAndGenerate}
                    disabled={generating || bulkRunning}
                    className="flex flex-1 items-center justify-center gap-2 rounded-md border border-pastel-mint-300 dark:border-pastel-mint-400/40 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 px-3.5 py-2.5 text-xs font-semibold text-pastel-mint-600 dark:text-pastel-mint-300 transition-all hover:bg-pastel-mint-100 dark:hover:bg-pastel-mint-500/25 disabled:opacity-60"
                  >
                    <ClipboardPaste className="h-4 w-4" />
                    <span>One-Tap Paste &amp; Generate</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePasteOnly}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-2.5 py-2.5 text-xs font-medium text-slate-700 dark:text-carbon-200 hover:bg-white dark:hover:bg-carbon-700"
                    >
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
                      className="rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-2.5 py-2.5 text-xs font-medium text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <textarea
                  ref={rawTextareaRef}
                  rows={5}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={`Paste messy Google Business Profile text here...\ne.g. Sharma Dental Clinic · 4.2 (14) · Dentist in Indiranagar · +91 98765 43210 · No website listed · Opens 9:30 am`}
                  className="w-full resize-y rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50/50 dark:bg-carbon-950 p-3 text-base sm:text-xs leading-relaxed text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 focus:border-pastel-mint-400 focus:outline-none focus:ring-2 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-500/20"
                />
              </>
            ) : inputMode === "sheet" ? (
              <div className="space-y-3">
                {/* Dropzone / File Picker */}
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
                  className={`flex flex-col items-center justify-center rounded-md border border-dashed p-5 text-center transition-all ${
                    isDraggingFile
                      ? "border-pastel-mint-400 bg-pastel-mint-50/60 dark:bg-pastel-mint-500/15"
                      : "border-slate-300 dark:border-carbon-700 bg-slate-50/60 dark:bg-carbon-950"
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-600 dark:text-pastel-mint-300 shadow-soft-sm">
                    <Upload className="h-5 w-5" />
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-slate-800 dark:text-carbon-100">
                    {sheetFileName
                      ? `Loaded: ${sheetFileName}`
                      : "Drop Excel (.xlsx, .xls) or CSV file here"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-carbon-400">
                    Columns like Business Name, Phone, Website, Rating, City, Notes are detected automatically
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={bulkRunning}
                      onClick={() => sheetInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-pastel-mint-300 dark:border-pastel-mint-400/40 bg-pastel-mint-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-soft-sm hover:bg-pastel-mint-400 disabled:opacity-50"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>{sheetFileName ? "Choose Another Sheet" : "Select Excel / CSV"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadSampleTemplate}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-carbon-300 hover:bg-slate-50 dark:hover:bg-carbon-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Sample CSV</span>
                    </button>
                  </div>
                </div>

                {/* Sheet Options */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200/80 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-950 px-3 py-2 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-carbon-300">
                    <input
                      type="checkbox"
                      checked={autoStartBulk}
                      onChange={(e) => setAutoStartBulk(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-pastel-mint-500 focus:ring-pastel-mint-400"
                    />
                    <span className="font-medium">Auto-generate immediately on upload</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-carbon-300">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-pastel-mint-500 focus:ring-pastel-mint-400"
                    />
                    <span className="font-medium">Skip existing Log/CRM duplicates</span>
                  </label>
                </div>

                {/* Worksheet selector (when multiple sheets exist) */}
                {sheetNames.length > 1 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-carbon-400">
                      Worksheet:
                    </span>
                    <select
                      value={selectedSheet}
                      disabled={bulkRunning}
                      onChange={(e) => handleSelectWorksheet(e.target.value)}
                      className="rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-carbon-100"
                    >
                      {sheetNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Progress & Row Queue Preview */}
                {sheetRows.length > 0 && (() => {
                  const doneCount = sheetRows.filter((r) => r.status === "done").length;
                  const skippedCount = sheetRows.filter((r) => r.status === "skipped").length;
                  const errorCount = sheetRows.filter((r) => r.status === "error").length;
                  const processedCount = doneCount + skippedCount + errorCount;
                  const pct = Math.round((processedCount / sheetRows.length) * 100);

                  return (
                    <div className="space-y-2 rounded-md border border-slate-200 dark:border-carbon-800 bg-slate-50/50 dark:bg-carbon-950 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-carbon-200">
                          Batch Progress: {processedCount} / {sheetRows.length} ({pct}%)
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-carbon-400">
                          {doneCount} generated · {skippedCount} skipped · {errorCount} errors
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-carbon-800">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-pastel-mint-500 transition-all duration-300"
                        />
                      </div>

                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-carbon-800 rounded border border-slate-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900">
                        {sheetRows.map((row) => (
                          <div
                            key={row.rowIndex}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                disabled={!row.generatedLeadId}
                                onClick={() => {
                                  const match = leads.find(
                                    (l) => l.id === row.generatedLeadId
                                  );
                                  if (match) loadLeadIntoEditor(match);
                                }}
                                className={`truncate block text-left font-semibold ${
                                  row.generatedLeadId
                                    ? "text-pastel-mint-600 dark:text-pastel-mint-300 hover:underline"
                                    : "text-slate-700 dark:text-carbon-200"
                                }`}
                              >
                                {row.rowIndex}. {row.businessName}
                              </button>
                              <p className="truncate text-[10px] font-mono text-slate-400 dark:text-carbon-500">
                                {row.phoneNumber ? `+91 ${row.phoneNumber}` : "No number"}
                                {row.website ? ` · ${row.website}` : ""}
                                {row.error ? ` · ${row.error}` : ""}
                              </p>
                            </div>

                            <span
                              className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                row.status === "done"
                                  ? "border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-600 dark:text-pastel-mint-300"
                                  : row.status === "generating"
                                  ? "border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-600 dark:text-pastel-lavender-300"
                                  : row.status === "skipped"
                                  ? "border-amber-200 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : row.status === "error"
                                  ? "border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300"
                                  : "border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-500 dark:text-carbon-400"
                              }`}
                            >
                              {row.status === "generating"
                                ? "Generating..."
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
                  <div className="flex items-start gap-2 rounded-md border border-amber-200 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/15 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-300" />
                    <span>
                      <strong>Google Maps Key Recommended:</strong>{" "}
                      <code className="font-mono font-semibold">GOOGLE_MAPS_API_KEY</code> or{" "}
                      <code className="font-mono font-semibold">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> is not set
                      {serverEnvDiagnostics?.vercelEnv
                        ? ` in Vercel "${serverEnvDiagnostics.vercelEnv}" (check Production & Preview + Redeploy)`
                        : " in .env.local"}
                      . Scanning will attempt Gemini Maps Grounding instead.
                    </span>
                  </div>
                )}

                {/* Coordinates + Radius Inputs */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
                        Coordinates (Lat, Lng or Maps URL)
                      </label>
                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-pastel-mint-600 dark:text-pastel-mint-300 hover:underline"
                      >
                        <Crosshair className="h-3 w-3" />
                        <span>My Location</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={mapsCoordInput}
                      onChange={(e) => setMapsCoordInput(e.target.value)}
                      placeholder="e.g. 23.6739, 86.9524 or paste Google Maps URL"
                      className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50/60 dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs font-mono text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 focus:border-pastel-mint-400 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
                        Radius (km)
                      </label>
                      <div className="flex items-center gap-1">
                        {["1", "3", "5", "10", "25"].map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setMapsRadiusKm(r)}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              mapsRadiusKm === r
                                ? "border-pastel-mint-300 dark:border-pastel-mint-400/40 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-700 dark:text-pastel-mint-300"
                                : "border-slate-200 dark:border-carbon-700 text-slate-500 dark:text-carbon-400"
                            }`}
                          >
                            {r}km
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min="0.1"
                      max="50"
                      step="0.5"
                      value={mapsRadiusKm}
                      onChange={(e) => setMapsRadiusKm(e.target.value)}
                      className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50/60 dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs font-mono text-slate-800 dark:text-carbon-100 focus:border-pastel-mint-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Keyword & Result Count Filter */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
                      Business Niche / Category (Optional)
                    </label>
                    <input
                      type="text"
                      value={mapsKeyword}
                      onChange={(e) => setMapsKeyword(e.target.value)}
                      placeholder="e.g. real estate developer, dental clinic, gym, interior designer (blank = all nearby)"
                      className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50/60 dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 focus:border-pastel-mint-400 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
                      Max Leads
                    </label>
                    <select
                      value={mapsMaxResults}
                      onChange={(e) => setMapsMaxResults(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50/60 dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs font-medium text-slate-800 dark:text-carbon-100 focus:border-pastel-mint-400 focus:outline-none"
                    >
                      <option value={10}>Up to 10 leads</option>
                      <option value={20}>Up to 20 leads</option>
                      <option value={30}>Up to 30 leads</option>
                      <option value={40}>Up to 40 leads</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-slate-200/80 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-950 px-3 py-2 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-carbon-300">
                    <input
                      type="checkbox"
                      checked={mapsAiFilter}
                      onChange={(e) => setMapsAiFilter(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-pastel-mint-500 focus:ring-pastel-mint-400"
                    />
                    <span className="font-semibold text-slate-800 dark:text-carbon-200">
                      AI filter: only businesses that genuinely need our service
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-carbon-300">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-pastel-mint-500 focus:ring-pastel-mint-400"
                    />
                    <span className="font-medium">
                      Skip existing Log / CRM duplicates
                    </span>
                  </label>
                </div>

                {mapsError && (
                  <div className="flex items-start gap-2 rounded-md border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="leading-snug">{mapsError}</span>
                  </div>
                )}

                {/* Scan Button */}
                <button
                  type="button"
                  onClick={handleScanGoogleMaps}
                  disabled={mapsScanning || mapsQualifying || bulkRunning}
                  className="flex w-full items-center justify-center gap-2 rounded-md border border-pastel-sky-300 dark:border-pastel-sky-400/50 bg-pastel-sky-500 px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition-all hover:bg-pastel-sky-400 disabled:opacity-60"
                >
                  {mapsScanning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {mapsAiFilter
                          ? `Scanning Maps (${mapsRadiusKm} km) & AI Filtering...`
                          : `Scanning Google Maps within ${mapsRadiusKm} km...`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Compass className="h-4 w-4" />
                      <span>
                        {mapsAiFilter
                          ? "Scan Google Maps & AI Filter Needs"
                          : "Scan Google Maps Leads"}
                      </span>
                    </>
                  )}
                </button>

                {/* Scanned Leads Results Table / List */}
                {mapsLeads.length > 0 && (() => {
                  const qualifiedMapsLeads = mapsLeads.filter(
                    (l) => l.needsService !== false
                  );
                  const excludedMapsLeads = mapsLeads.filter(
                    (l) => l.needsService === false
                  );
                  const visibleMapsLeads =
                    mapsViewFilter === "qualified"
                      ? qualifiedMapsLeads
                      : mapsViewFilter === "excluded"
                      ? excludedMapsLeads
                      : mapsLeads;

                  return (
                    <div className="space-y-2.5 rounded-md border border-slate-200 dark:border-carbon-800 bg-slate-50/50 dark:bg-carbon-950 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-800 dark:text-carbon-100">
                            {mapsAiFilteredApplied
                              ? `${qualifiedMapsLeads.length} Qualified · ${excludedMapsLeads.length} Filtered Out`
                              : `${mapsLeads.length} Google Maps Leads Found`}
                          </span>
                          {mapsProvider && (
                            <span className="rounded border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-sky-700 dark:text-pastel-sky-300">
                              {mapsProvider === "google_places"
                                ? "Google Places API"
                                : "Gemini Maps Grounding"}
                            </span>
                          )}
                          {mapsAiFilteredApplied && (
                            <span className="inline-flex items-center gap-1 rounded border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-700 dark:text-pastel-mint-300">
                              <Sparkles className="h-2.5 w-2.5" />
                              <span>AI Qualified</span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={mapsQualifying || mapsScanning}
                            onClick={handleRunAiFilterOnExistingMapsLeads}
                            className="inline-flex items-center gap-1 rounded border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 px-2 py-1 text-[10px] font-semibold text-pastel-lavender-700 dark:text-pastel-lavender-300 hover:bg-pastel-lavender-100 disabled:opacity-50"
                          >
                            {mapsQualifying ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Sparkles className="h-3 w-3" />
                            )}
                            <span>
                              {mapsQualifying
                                ? "Filtering..."
                                : mapsAiFilteredApplied
                                ? "Re-Filter with AI"
                                : "AI Filter Now"}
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
                            className="rounded border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:text-carbon-300"
                          >
                            Toggle Visible
                          </button>
                          <button
                            type="button"
                            onClick={handleExportMapsCsv}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-2 py-1 text-[10px] font-semibold text-slate-700 dark:text-carbon-200 hover:bg-slate-50"
                          >
                            <Download className="h-3 w-3" />
                            <span>Export Sheet (.csv)</span>
                          </button>
                        </div>
                      </div>

                      {/* Qualified / Filtered Out / All Filter Tabs */}
                      {mapsAiFilteredApplied && (
                        <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 p-0.5 w-fit">
                          {(
                            [
                              {
                                key: "qualified",
                                label: `Needs Service (${qualifiedMapsLeads.length})`,
                              },
                              {
                                key: "excluded",
                                label: `AI Filtered Out (${excludedMapsLeads.length})`,
                              },
                              {
                                key: "all",
                                label: `All Scanned (${mapsLeads.length})`,
                              },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.key}
                              type="button"
                              onClick={() => setMapsViewFilter(tab.key)}
                              className={`rounded px-2 py-1 text-[10px] font-semibold transition-all ${
                                mapsViewFilter === tab.key
                                  ? "bg-slate-900 dark:bg-carbon-800 text-white dark:text-carbon-100 shadow-soft-sm"
                                  : tab.key === "excluded" && excludedMapsLeads.length > 0
                                  ? "text-rose-600 dark:text-rose-300"
                                  : "text-slate-500 dark:text-carbon-400"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {visibleMapsLeads.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-carbon-800 py-6 px-4 text-center text-xs text-slate-400 dark:text-carbon-500">
                          {mapsViewFilter === "qualified"
                            ? "AI filtered out all results as non-prospects. Check the 'AI Filtered Out' tab to inspect reasons."
                            : "No businesses in this filter view."}
                        </div>
                      ) : (
                        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                          {visibleMapsLeads.map((item) => {
                            const checked = selectedMapLeadIds.includes(item.id);
                            const isExcluded = item.needsService === false;

                            return (
                              <div
                                key={item.id}
                                className={`rounded-md border p-2.5 transition-all ${
                                  isExcluded
                                    ? "border-rose-200/80 dark:border-rose-500/30 bg-rose-50/35 dark:bg-rose-950/15 opacity-85"
                                    : checked
                                    ? "border-pastel-mint-300 dark:border-pastel-mint-400/40 bg-white dark:bg-carbon-900"
                                    : "border-slate-200/80 dark:border-carbon-800 bg-white/70 dark:bg-carbon-900/60 opacity-80"
                                }`}
                              >
                                <div className="flex items-start gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleToggleMapLead(item.id)}
                                    className="mt-1 h-3.5 w-3.5 rounded border-slate-300 text-pastel-mint-500 focus:ring-pastel-mint-400"
                                  />
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                        <span
                                          className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                            isExcluded
                                              ? "border-slate-200 dark:border-carbon-700 bg-slate-100 dark:bg-carbon-800 text-slate-500 dark:text-carbon-400"
                                              : item.priority === "HOT"
                                              ? "border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                              : item.priority === "WARM"
                                              ? "border-amber-200 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                              : "border-slate-200 dark:border-carbon-700 bg-slate-100 dark:bg-carbon-800 text-slate-600 dark:text-carbon-400"
                                          }`}
                                        >
                                          {isExcluded ? "FILTERED" : item.priority}
                                        </span>

                                        {item.needScore !== null &&
                                          item.needScore !== undefined && (
                                            <span
                                              className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                                                isExcluded
                                                  ? "border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                  : "border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-700 dark:text-pastel-mint-300"
                                              }`}
                                            >
                                              Fit {item.needScore}%
                                            </span>
                                          )}

                                        {item.recommendedService &&
                                          item.recommendedService !== "None" && (
                                            <span className="rounded border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-pastel-lavender-700 dark:text-pastel-lavender-300">
                                              {item.recommendedService}
                                            </span>
                                          )}

                                        <span className="truncate text-xs font-bold text-slate-900 dark:text-carbon-100">
                                          {item.businessName}
                                        </span>
                                        <span className="text-[10px] text-slate-500 dark:text-carbon-400">
                                          · {item.category}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        {item.distanceKm !== null && (
                                          <span className="rounded bg-slate-100 dark:bg-carbon-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-600 dark:text-carbon-300">
                                            {item.distanceKm} km
                                          </span>
                                        )}
                                        <a
                                          href={item.googleMapsUri}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="Open in Google Maps"
                                          className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-pastel-sky-600 dark:text-pastel-sky-300 hover:underline"
                                        >
                                          <span>Maps</span>
                                          <ExternalLink className="h-2.5 w-2.5" />
                                        </a>
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-carbon-400">
                                      <span className="inline-flex items-center gap-1">
                                        <Star className="h-3 w-3 text-amber-500" />
                                        {item.rating !== null
                                          ? `${item.rating} (${item.reviewCount ?? 0})`
                                          : "No reviews"}
                                      </span>
                                      <span className="inline-flex items-center gap-1 font-mono">
                                        <Phone className="h-3 w-3 text-slate-400" />
                                        {item.rawPhone ||
                                          (item.phoneNumber
                                            ? `+91 ${item.phoneNumber}`
                                            : "Not listed")}
                                      </span>
                                      <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                                        <Globe className="h-3 w-3 text-slate-400 shrink-0" />
                                        {item.website ? (
                                          <a
                                            href={item.website}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="truncate text-pastel-sky-600 dark:text-pastel-sky-300 hover:underline"
                                          >
                                            {item.website.replace(/^https?:\/\//, "")}
                                          </a>
                                        ) : (
                                          <span className="font-semibold text-amber-700 dark:text-amber-300">
                                            No website
                                          </span>
                                        )}
                                      </span>
                                    </div>

                                    {item.address && (
                                      <p className="truncate text-[10px] text-slate-400 dark:text-carbon-500">
                                        {item.address}
                                      </p>
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                      <p
                                        className={`text-[10px] leading-snug ${
                                          isExcluded
                                            ? "text-rose-700 dark:text-rose-300 font-medium"
                                            : "text-slate-600 dark:text-carbon-300"
                                        }`}
                                      >
                                        <strong className="font-semibold">
                                          {item.qualificationReason
                                            ? isExcluded
                                              ? "AI Excluded:"
                                              : "AI Need Fit:"
                                            : "Angle:"}
                                        </strong>{" "}
                                        {item.qualificationReason || item.pitchAngle}
                                      </p>
                                      {!isExcluded && (
                                        <button
                                          type="button"
                                          disabled={generating || bulkRunning}
                                          onClick={() => runGeneration(item.rawText)}
                                          className="shrink-0 rounded border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 px-2 py-0.5 text-[10px] font-semibold text-pastel-mint-700 dark:text-pastel-mint-300 hover:bg-pastel-mint-100 disabled:opacity-50"
                                        >
                                          Quick Pitch
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Service & Tone Controls */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
                  Offer / Service
                </label>
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value as OutreachServiceSelection)}
                  className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2.5 text-base sm:text-xs font-medium text-slate-800 dark:text-carbon-100 focus:border-pastel-mint-400 focus:outline-none"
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
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
                  Message Tone
                </span>
                <div
                  className="grid grid-cols-2 gap-1.5 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-950 p-1"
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
                        className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? "bg-white dark:bg-carbon-800 text-slate-900 dark:text-white shadow-soft-sm border border-slate-200/80 dark:border-carbon-700"
                            : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200 border border-transparent"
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
              <div className="flex items-center gap-2 rounded-md border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{genError}</span>
              </div>
            )}

            {inputMode === "paste" ? (
              <button
                type="button"
                onClick={() => runGeneration()}
                disabled={generating || bulkRunning}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-pastel-mint-300 dark:border-pastel-mint-400/50 bg-pastel-mint-500 px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition-all hover:bg-pastel-mint-400 hover:shadow-md active:scale-[0.99] disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating with Gemini...</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4" />
                    <span>Generate Outreach</span>
                  </>
                )}
              </button>
            ) : inputMode === "maps" ? (
              <button
                type="button"
                disabled={selectedMapLeadIds.length === 0 || bulkRunning || mapsScanning}
                onClick={handleGenerateFromSelectedMapsLeads}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-pastel-mint-300 dark:border-pastel-mint-400/50 bg-pastel-mint-500 px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition-all hover:bg-pastel-mint-400 hover:shadow-md active:scale-[0.99] disabled:opacity-50"
              >
                <Zap className="h-4 w-4" />
                <span>
                  {mapsLeads.length === 0
                    ? "Scan Coordinates Above to Load Google Maps Leads"
                    : `Generate AI Pitches & Sync CRM (${selectedMapLeadIds.length} Selected)`}
                </span>
              </button>
            ) : bulkRunning ? (
              <button
                type="button"
                onClick={() => {
                  bulkStopRef.current = true;
                }}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-rose-300 dark:border-rose-400/50 bg-rose-500 px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition-all hover:bg-rose-600 active:scale-[0.99]"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop Bulk Generation</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  sheetRows.length === 0 ||
                  sheetRows.every((r) => r.status === "done" || r.status === "skipped")
                }
                onClick={() => runBulkGeneration(sheetRows, skipDuplicates)}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-pastel-mint-300 dark:border-pastel-mint-400/50 bg-pastel-mint-500 px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition-all hover:bg-pastel-mint-400 hover:shadow-md active:scale-[0.99] disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                <span>
                  {sheetRows.length === 0
                    ? "Upload an Excel / CSV Sheet Above"
                    : sheetRows.some((r) => r.status === "done" || r.status === "skipped")
                    ? "Generate Remaining Sheet Rows"
                    : `Auto-Generate All (${sheetRows.length} Rows)`}
                </span>
              </button>
            )}
          </section>

          {/* Ready to Send / Editor Card */}
          {activeLead && (
            <section className="rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-white dark:bg-carbon-900 p-4 sm:p-5 shadow-soft-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 dark:border-carbon-800 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-pastel-mint-600 dark:text-pastel-mint-300">
                    Ready to Send
                  </span>
                  <h2 className="text-base font-bold text-slate-900 dark:text-carbon-100">
                    {activeLead.businessName}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                      activeLead.status === "Sent"
                        ? "border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-600 dark:text-pastel-mint-300"
                        : "border-amber-200 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {activeLead.status}
                  </span>
                  {activeLead.crmLeadId ? (
                    <Link
                      href="/crm"
                      className="inline-flex items-center gap-1 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-pastel-sky-600 dark:text-pastel-sky-300"
                    >
                      <Check className="h-3 w-3" />
                      <span>In CRM</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePushToCRM(activeLead)}
                      disabled={pushingToCrmId === activeLead.id}
                      className="inline-flex items-center gap-1 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-pastel-sky-600 dark:text-pastel-sky-300 hover:bg-pastel-sky-100 dark:hover:bg-pastel-sky-500/25 disabled:opacity-50"
                    >
                      <Briefcase className="h-3 w-3" />
                      <span>
                        {pushingToCrmId === activeLead.id ? "Pushing..." : "Push to CRM"}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {duplicateNotice && (
                <div className="flex items-start gap-2 rounded-md border border-amber-200 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/15 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>{duplicateNotice}</span>
                </div>
              )}

              {/* Recommended Service & Detected Gap */}
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200/80 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-950 px-3 py-2 text-xs">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    activeLead.recommendedService.toLowerCase().includes("whatsapp")
                      ? "border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-pastel-sky-600 dark:text-pastel-sky-300"
                      : "border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-600 dark:text-pastel-mint-300"
                  }`}
                >
                  {activeLead.recommendedService}
                </span>
                <span className="text-slate-400 dark:text-carbon-600">•</span>
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  {activeLead.detectedGap || "Opportunity detected"}
                </span>
              </div>

              {/* Editable Phone Number */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-carbon-300">
                  WhatsApp Number (10-digit Indian mobile)
                </label>
                <div className="flex items-center overflow-hidden rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 focus-within:border-pastel-mint-400">
                  <span className="border-r border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-xs font-semibold text-slate-500 dark:text-carbon-300">
                    +91
                  </span>
                  <input
                    ref={phoneInputRef}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={editorPhone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="9876543210"
                    className="w-full bg-transparent px-3 py-2 text-base sm:text-xs font-mono font-semibold text-slate-800 dark:text-carbon-100 placeholder-slate-400 focus:outline-none"
                  />
                </div>
                {!validPhone && (
                  <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-300">
                    Enter a valid 10-digit mobile number to enable direct WhatsApp dispatch.
                  </p>
                )}
              </div>

              {/* Editable Message */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600 dark:text-carbon-300">
                    Message
                  </label>
                  <span className="text-[11px] text-slate-400 dark:text-carbon-500">
                    {messageStats.words} word{messageStats.words === 1 ? "" : "s"} ·{" "}
                    {messageStats.lines} line{messageStats.lines === 1 ? "" : "s"}
                  </span>
                </div>
                <textarea
                  ref={msgTextareaRef}
                  rows={5}
                  value={editorMessage}
                  onChange={(e) => handleMessageChange(e.target.value)}
                  className="w-full resize-y rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 p-3 text-base sm:text-xs leading-relaxed text-slate-800 dark:text-carbon-100 focus:border-pastel-mint-400 focus:outline-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <a
                  href={whatsappUrl || "#"}
                  target={whatsappUrl ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className={`flex items-center justify-center gap-2 rounded-md bg-[#25D366] px-4 py-2.5 text-xs font-bold text-slate-950 shadow-soft-sm transition-all hover:bg-[#22c35e] ${
                    !whatsappUrl ? "opacity-60" : ""
                  }`}
                >
                  <Send className="h-4 w-4" />
                  <span>Send on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="flex items-center justify-center gap-2 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-carbon-100 hover:bg-white dark:hover:bg-carbon-700"
                >
                  <Copy className="h-4 w-4" />
                  <span>Copy Message</span>
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Team Outreach Log */}
        <div className="lg:col-span-5">
          <section className="rounded-lg border border-slate-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-5 shadow-soft-sm space-y-4">
            {/* Header & Sync Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-carbon-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-carbon-100">
                    Outreach Log
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                      syncState === "synced"
                        ? "border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-pastel-sky-600 dark:text-pastel-sky-300"
                        : syncState === "syncing"
                        ? "border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-500 dark:text-carbon-300"
                        : syncState === "error"
                        ? "border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300"
                        : "border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-500 dark:text-carbon-400"
                    }`}
                  >
                    <Cloud className="h-3 w-3" />
                    <span>
                      {syncState === "synced"
                        ? "Cloud Synced"
                        : syncState === "syncing"
                        ? "Syncing..."
                        : syncState === "error"
                        ? "Sync Issue"
                        : "Local Cache"}
                    </span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                      autoSyncCRM
                        ? "border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-600 dark:text-pastel-mint-300"
                        : "border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-500 dark:text-carbon-400"
                    }`}
                    title="Toggle in Outreach Settings"
                  >
                    <Briefcase className="h-3 w-3" />
                    <span>{autoSyncCRM ? "Auto-CRM ON" : "Auto-CRM OFF"}</span>
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-carbon-400">
                  {leads.length} lead{leads.length === 1 ? "" : "s"} · {stats.totalSent} sent
                  {stats.skippedCount > 0 ? ` · ${stats.skippedCount} skipped` : ""}
                  {stats.errorCount > 0 ? ` · ${stats.errorCount} error${stats.errorCount === 1 ? "" : "s"}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-carbon-200 hover:bg-white dark:hover:bg-carbon-700"
                >
                  <Download className="h-3 w-3" />
                  <span>Export CSV</span>
                </button>

                {leads.length > 0 && !confirmClearAll && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-500 dark:text-carbon-400 hover:border-rose-200 hover:text-rose-600 dark:hover:text-rose-300"
                  >
                    Clear
                  </button>
                )}

                {confirmClearAll && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleClearAllLogs}
                      className="rounded-md border border-rose-300 dark:border-rose-400/40 bg-rose-500 px-2 py-1 text-[10px] font-semibold text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="rounded-md border border-slate-200 dark:border-carbon-700 px-2 py-1 text-[10px] text-slate-500 dark:text-carbon-300"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Search & Status Tabs */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-carbon-500" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search business or phone..."
                  className="h-8 w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-8 pr-2.5 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 focus:border-pastel-lavender-400 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-950 p-0.5">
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
                      className={`rounded px-2 py-1 text-[11px] font-semibold transition-all ${
                        logFilter === tab
                          ? "bg-white dark:bg-carbon-800 text-slate-900 dark:text-carbon-100 shadow-soft-sm"
                          : tab === "Error" && stats.errorCount > 0
                          ? "text-rose-600 dark:text-rose-300"
                          : tab === "Skipped" && stats.skippedCount > 0
                          ? "text-amber-600 dark:text-amber-300"
                          : "text-slate-500 dark:text-carbon-400"
                      }`}
                    >
                      {tab === "all" ? "All" : tab}
                      {count !== null && count > 0 ? ` (${count})` : ""}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Log Entries */}
            {filteredLeads.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-200 dark:border-carbon-800 py-10 px-4 text-center text-xs text-slate-400 dark:text-carbon-500">
                {leads.length === 0
                  ? "Generated outreach leads appear here automatically so your team never double-messages a business."
                  : "No outreach leads match your current filter."}
              </div>
            ) : (
              <ul className="max-h-[620px] space-y-2.5 overflow-y-auto pr-1">
                {filteredLeads.map((lead) => {
                  const isSent = lead.status === "Sent";
                  const isSkipped = lead.status === "Skipped";
                  const isError = lead.status === "Error";
                  const isIssue = isSkipped || isError;
                  const isSelected = lead.id === activeLeadId;

                  return (
                    <li
                      key={lead.id}
                      className={`rounded-md border p-3 transition-all ${
                        isSelected
                          ? "border-pastel-mint-300 dark:border-pastel-mint-400/40 bg-pastel-mint-50/40 dark:bg-carbon-950"
                          : isError
                          ? "border-rose-200/90 dark:border-rose-500/30 bg-rose-50/40 dark:bg-rose-950/15"
                          : isSkipped
                          ? "border-amber-200/90 dark:border-amber-500/30 bg-amber-50/35 dark:bg-amber-950/10"
                          : "border-slate-200/80 dark:border-carbon-800 bg-slate-50/50 dark:bg-carbon-950/60 hover:border-slate-300 dark:hover:border-carbon-700"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isIssue && !lead.message) {
                              info(
                                isError ? "Generation Error" : "Skipped Lead",
                                lead.statusReason ||
                                  "Use Retry below to re-run Gemini generation for this lead."
                              );
                              return;
                            }
                            loadLeadIntoEditor(lead);
                            info("Loaded in Editor", `Ready to edit ${lead.businessName}`);
                          }}
                          className="group min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-xs font-bold text-slate-800 dark:text-carbon-100 group-hover:text-pastel-mint-600 dark:group-hover:text-pastel-mint-300">
                            {lead.businessName}
                          </p>
                          <p className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-carbon-400">
                            {lead.phoneNumber ? `+91 ${lead.phoneNumber}` : "No number"} ·{" "}
                            {formatOutreachDateShort(lead.createdAt)}
                          </p>
                        </button>

                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                            isSent
                              ? "border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-600 dark:text-pastel-mint-300"
                              : isError
                              ? "border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
                              : isSkipped
                              ? "border-amber-200 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              : "border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-pastel-sky-700 dark:text-pastel-sky-300"
                          }`}
                        >
                          {lead.status}
                        </span>
                      </div>

                      {isIssue ? (
                        <div
                          className={`mt-2 flex items-start gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] ${
                            isError
                              ? "border-rose-200/80 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300"
                              : "border-amber-200/80 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span className="leading-snug break-words">
                            <strong className="font-semibold">
                              {isError ? "Error Reason:" : "Skip Reason:"}
                            </strong>{" "}
                            {lead.statusReason ||
                              lead.detectedGap ||
                              (isError
                                ? "Generation request failed."
                                : "Skipped duplicate lead.")}
                          </span>
                        </div>
                      ) : (
                        <p className="mt-2 truncate text-[11px] text-slate-500 dark:text-carbon-400">
                          <span className="font-semibold text-slate-700 dark:text-carbon-300">
                            [{lead.recommendedService}]
                          </span>{" "}
                          {lead.detectedGap}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 dark:border-carbon-800 pt-2">
                        <div className="flex items-center gap-1.5">
                          {isIssue ? (
                            <button
                              type="button"
                              onClick={() => handleRetryLogItem(lead)}
                              disabled={retryingLeadId === lead.id}
                              className="inline-flex items-center gap-1 rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 px-2.5 py-1 text-[11px] font-semibold text-pastel-lavender-600 dark:text-pastel-lavender-300 hover:bg-pastel-lavender-100 disabled:opacity-50"
                            >
                              {retryingLeadId === lead.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3 w-3" />
                              )}
                              <span>
                                {retryingLeadId === lead.id ? "Retrying..." : "Retry"}
                              </span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleMarkStatus(lead.id, isSent ? "Pending" : "Sent")
                                }
                                className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                                  isSent
                                    ? "border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 hover:bg-slate-50"
                                    : "border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-600 dark:text-pastel-mint-300 hover:bg-pastel-mint-100"
                                }`}
                              >
                                {isSent ? "Mark Pending" : "Mark Sent"}
                              </button>

                              {lead.crmLeadId ? (
                                <Link
                                  href="/crm"
                                  className="inline-flex items-center gap-1 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 px-2 py-1 text-[11px] font-semibold text-pastel-sky-600 dark:text-pastel-sky-300"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>In CRM</span>
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handlePushToCRM(lead)}
                                  disabled={pushingToCrmId === lead.id}
                                  className="inline-flex items-center gap-1 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 px-2 py-1 text-[11px] font-semibold text-pastel-sky-600 dark:text-pastel-sky-300 hover:bg-pastel-sky-100 disabled:opacity-50"
                                >
                                  <Briefcase className="h-3 w-3" />
                                  <span>
                                    {pushingToCrmId === lead.id ? "..." : "To CRM"}
                                  </span>
                                </button>
                              )}
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteLead(lead.id)}
                          aria-label={`Delete ${lead.businessName}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 text-slate-400 dark:text-carbon-400 hover:border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-500/20 hover:text-rose-500"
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
    </div>
  );
};
