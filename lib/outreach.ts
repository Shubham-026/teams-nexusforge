import {
  GoogleMapsLead,
  GoogleMapsLeadPriority,
  OutreachLead,
  OutreachService,
  OutreachServiceSelection,
  OutreachTone,
} from "./types";

export const OUTREACH_STORAGE_KEYS = {
  OUTREACH_LOG: "nexusforge_outreach_log",
  MODEL: "nexusforge_outreach_model",
  SENDER_NAME: "nexusforge_outreach_sender",
  AUTO_SYNC_CRM: "nexusforge_outreach_auto_crm",
} as const;

export function loadLocalOutreachLeads(): OutreachLead[] {
  try {
    const raw = localStorage.getItem(OUTREACH_STORAGE_KEYS.OUTREACH_LOG);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalOutreachLeads(leads: OutreachLead[]): void {
  try {
    localStorage.setItem(OUTREACH_STORAGE_KEYS.OUTREACH_LOG, JSON.stringify(leads));
  } catch {
    // ignore storage errors
  }
}

export const DEFAULT_OUTREACH_MODEL = "gemini-3.5-flash-lite";

export function sanitizeIndianPhone(raw: unknown): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  return digits.slice(0, 10);
}

export function isValidTenDigitPhone(phone: string): boolean {
  return /^\d{10}$/.test(phone);
}

export function normalizeBusinessName(raw: unknown): string {
  const cleaned = String(raw || "").trim();
  if (!cleaned) return "Unknown Business";
  const hasLetters = /[A-Za-z]/.test(cleaned);
  const hasLowercase = /[a-z]/.test(cleaned);
  if (hasLetters && !hasLowercase) {
    return cleaned
      .toLowerCase()
      .replace(/(^|[\s\-(/])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
  }
  return cleaned;
}

export function toLocalDateKey(dateInput: Date | string): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatOutreachDateShort(isoString?: string | null): string {
  if (!isoString) return "";
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    return (
      d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      }) +
      ", " +
      d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    );
  } catch {
    return "";
  }
}

export function formatCsvDate(isoString?: string | null): string {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const datePart = toLocalDateKey(d);
  const timePart = d.toTimeString().slice(0, 8);
  return `${datePart} ${timePart}`;
}

export function generateOutreachId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildWhatsAppUrl(phone: string, message: string): string | null {
  const cleanPhone = sanitizeIndianPhone(phone);
  const cleanMessage = message.replace(/\r\n/g, "\n").trim();
  if (!isValidTenDigitPhone(cleanPhone) || !cleanMessage) return null;
  return `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(cleanMessage)}`;
}

export interface OutreachStats {
  streakDays: number;
  todaySent: number;
  thisWeek: number;
  thisMonth: number;
  totalSent: number;
  pendingCount: number;
  skippedCount: number;
  errorCount: number;
}

export function calculateOutreachStats(leads: OutreachLead[]): OutreachStats {
  const sentLeads = leads.filter((l) => l.status === "Sent");
  const pendingCount = leads.filter((l) => l.status === "Pending").length;
  const skippedCount = leads.filter((l) => l.status === "Skipped").length;
  const errorCount = leads.filter((l) => l.status === "Error").length;
  const now = new Date();
  const nowMs = now.getTime();
  const todayKey = toLocalDateKey(now);
  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

  let todaySent = 0;
  let thisWeek = 0;
  let thisMonth = 0;
  const sentDayKeys = new Set<string>();

  sentLeads.forEach((lead) => {
    const refIso = lead.sentAt || lead.createdAt;
    const d = new Date(refIso);
    const ts = d.getTime();
    if (Number.isNaN(ts)) return;

    const key = toLocalDateKey(d);
    if (key && key === todayKey) {
      todaySent += 1;
    }
    if (ts >= sevenDaysAgoMs && ts <= nowMs + 60000) {
      thisWeek += 1;
    }
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) {
      thisMonth += 1;
    }
    if (key) sentDayKeys.add(key);
  });

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  let streak = 0;
  let cursor: Date | null = null;

  if (sentDayKeys.has(toLocalDateKey(today))) {
    cursor = today;
  } else if (sentDayKeys.has(toLocalDateKey(yesterday))) {
    cursor = yesterday;
  }

  while (cursor && sentDayKeys.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    streakDays: streak,
    todaySent,
    thisWeek,
    thisMonth,
    totalSent: sentLeads.length,
    pendingCount,
    skippedCount,
    errorCount,
  };
}

export function buildOutreachCsv(leads: OutreachLead[]): string {
  const csvEscape = (value: unknown) => {
    const str = String(value ?? "");
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    "Business Name",
    "Phone",
    "Service Pitch",
    "Detected Gap",
    "Tone",
    "Status",
    "Reason / Error",
    "Created By",
    "Created Date",
    "Sent Date",
  ];

  const rows = leads.map((lead) => [
    lead.businessName || "",
    lead.phoneNumber ? `+91 ${lead.phoneNumber}` : "",
    lead.recommendedService || "",
    lead.detectedGap || "",
    lead.tone || "",
    lead.status || "Pending",
    lead.statusReason || "",
    lead.createdByName || "",
    formatCsvDate(lead.createdAt),
    lead.sentAt ? formatCsvDate(lead.sentAt) : "",
  ]);

  const csvLines = [
    headers.map(csvEscape).join(","),
    ...rows.map((r) => r.map(csvEscape).join(",")),
  ];

  return `\uFEFF${csvLines.join("\r\n")}`;
}

export function buildGeminiOutreachPayload({
  rawText,
  service,
  tone,
  senderName = "Atul",
}: {
  rawText: string;
  service: OutreachServiceSelection;
  tone: OutreachTone;
  senderName?: string;
}) {
  const isAutoDetect = service === "Auto-Detect Best Pitch (Smart)";
  const cleanSender = senderName.trim() || "Atul";

  const systemPrompt = [
    `You are an outreach assistant for ${cleanSender} from NexusForge (nexusforgeagency.in) in India.`,
    "Analyze messy pasted Google Business Profile (GBP) / Google Maps text, choose or apply the right service pitch, and write a short, natural cold WhatsApp message.",
    "",
    "EXTRACTION RULES:",
    '- businessName: Clean, natural business name from the GBP text. Always convert ALL-CAPS names into natural Title Case (e.g., "SORMISTHA\'S CLINIC" -> "Sormistha\'s Clinic") and shorten overly long, keyword-stuffed GBP names by removing redundant taglines or city/neighborhood suffixes (e.g., "Sormistha\'s Clinic" instead of "SORMISTHA\'S SKIN & HAIR CLINIC - BEST DERMATOLOGIST IN KOLKATA").',
    '- phoneNumber: Clean 10-digit Indian mobile number ONLY (strip +91, 91 prefix, leading 0, spaces, dashes). Return "" if no valid 10-digit number is present.',
    '- detectedGap: Short 1-line observation of what is missing or strong in their GBP (e.g., "No website listed, 4.7★ (62 reviews)", "Website listed + 140 reviews, high inquiry volume").',
    "",
    "AUTO-DETECT & SERVICE SELECTION LOGIC:",
    isAutoDetect
      ? [
          '- The user selected "Auto-Detect Best Pitch (Smart)". Use your own judgment on the pasted GBP text:',
          "  1. Check if the pasted GBP text mentions a website URL (e.g., .com, .in, .org, http, or a listed website).",
          '  2. If NO website is present (or it looks basic/broken like a social link or free site), set recommendedService to "Website + GBP Setup" and offer a free sample design.',
          '  3. If a website IS already present and they have decent reviews/activity, set recommendedService to "24/7 AI WhatsApp Receptionist" and offer a 1-minute demo video.',
        ].join("\n")
      : [
          `- The user explicitly selected "${service}".`,
          `- Set recommendedService to "${service}".`,
          service === "Website + GBP Setup"
            ? "- Offer a free sample design."
            : "- Offer a 1-minute demo video.",
        ].join("\n"),
    '- recommendedService MUST be strictly one of: "Website + GBP Setup" or "24/7 AI WhatsApp Receptionist".',
    "",
    "MESSAGE WRITING & WHATSAPP FORMATTING RULES:",
    "- Total length: MAX 60 words, formatted into strictly 3 short paragraphs separated by double line breaks (\\n\\n) so lines never look cramped on mobile.",
    `- Paragraph 1: Short, polite greeting with their clean, shortened Title Case business name in WhatsApp bold using single asterisks, e.g., "Hi *Sormistha's Clinic* team," (never ALL CAPS or overly long, or respectful Hinglish equivalent).`,
    `- Paragraph 2: 1 to 2 short lines introducing "${cleanSender} from NexusForge (nexusforgeagency.in)", naturally mentioning the specific detectedGap / GBP observation (e.g., strong rating/reviews or missing website), and 1 clear line on how the chosen service helps them get more customers or avoid missed inquiries.`,
    '- Paragraph 3: 1 short, low-friction Yes/No closing question (offering either a free sample design for "Website + GBP Setup", or a 1-minute demo video for "24/7 AI WhatsApp Receptionist").',
    "- STRICTLY include ONLY ONE link in the entire message: nexusforgeagency.in (do not add https:// or any second URL).",
    "- NEVER mention pricing or rupee amounts in the first message.",
    '- Sound like a polite, grounded local founder. Always use natural contractions like "don\'t", "can\'t", "it\'s", "you\'re", "I\'d" instead of stiff phrasing like "do not" or "cannot". Avoid robotic AI buzzwords (NO "elevate", "revolutionize", "skyrocket", "digital transformation", "leverage", "unlock", "game-changer", "synergy").',
    "- No emoji overload (0 or at most 1 subtle emoji).",
    "- Strictly follow the requested tone:",
    '  * "Short English": Crisp, warm, natural Indian business English.',
    '  * "Natural Hinglish": Everyday conversational Hinglish (Hindi + English in Latin script, respectful "aap"/"ji" tone like a real founder texting on WhatsApp).',
  ].join("\n");

  const userPrompt = [
    `Service Selection Mode: ${service}`,
    `Requested Tone: ${tone}`,
    "",
    "Pasted Google Business Profile (GBP) Text:",
    '"""',
    rawText,
    '"""',
  ].join("\n");

  return {
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.65,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          businessName: { type: "STRING" },
          phoneNumber: { type: "STRING" },
          recommendedService: {
            type: "STRING",
            enum: ["Website + GBP Setup", "24/7 AI WhatsApp Receptionist"],
          },
          detectedGap: { type: "STRING" },
          message: { type: "STRING" },
        },
        required: [
          "businessName",
          "phoneNumber",
          "recommendedService",
          "detectedGap",
          "message",
        ],
      },
    },
  };
}

export function normalizeGeminiExtraction(
  parsed: any,
  requestedService: OutreachServiceSelection
): {
  businessName: string;
  phoneNumber: string;
  recommendedService: OutreachService;
  detectedGap: string;
  message: string;
} {
  const isAutoDetect = requestedService === "Auto-Detect Best Pitch (Smart)";
  const fallbackService: OutreachService = isAutoDetect
    ? "Website + GBP Setup"
    : requestedService;

  const recService: OutreachService =
    parsed?.recommendedService === "24/7 AI WhatsApp Receptionist" ||
    parsed?.recommendedService === "Website + GBP Setup"
      ? parsed.recommendedService
      : fallbackService;

  const cleanMessage = String(parsed?.message || "")
    .replace(/\r\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    businessName: normalizeBusinessName(parsed?.businessName),
    phoneNumber: sanitizeIndianPhone(parsed?.phoneNumber),
    recommendedService: recService,
    detectedGap: String(parsed?.detectedGap || "").trim() || "Online presence gap",
    message: cleanMessage,
  };
}

export interface SpreadsheetLeadCandidate {
  rowIndex: number;
  businessName: string;
  phoneNumber: string;
  rawText: string;
  website: string;
  status: "queued" | "generating" | "done" | "skipped" | "error";
  error?: string;
  generatedLeadId?: string;
}

function normalizeColKey(key: string): string {
  return String(key || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function pickColumnValue(
  normalizedRow: Record<string, string>,
  candidates: string[]
): string {
  for (const key of candidates) {
    const val = normalizedRow[key];
    if (val && val.trim()) return val.trim();
  }
  return "";
}

function findIndianPhoneInValues(values: string[]): string {
  for (const raw of values) {
    const match = raw.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/);
    if (match) {
      const cleaned = sanitizeIndianPhone(match[0]);
      if (isValidTenDigitPhone(cleaned)) return cleaned;
    }
  }
  return "";
}

export function parseSpreadsheetRowsToCandidates(
  rawRows: Record<string, unknown>[]
): SpreadsheetLeadCandidate[] {
  const results: SpreadsheetLeadCandidate[] = [];

  rawRows.forEach((rowObj, index) => {
    const normalized: Record<string, string> = {};
    const orderedPairs: Array<{ label: string; value: string }> = [];

    Object.entries(rowObj || {}).forEach(([origKey, origVal]) => {
      const val = String(origVal ?? "").trim();
      if (!val) return;
      const cleanKey = normalizeColKey(origKey);
      if (cleanKey) {
        normalized[cleanKey] = val;
      }
      orderedPairs.push({ label: String(origKey).trim(), value: val });
    });

    if (orderedPairs.length === 0) return;

    const rawSnippet = pickColumnValue(normalized, [
      "gbp_text",
      "raw_text",
      "snippet",
      "listing_text",
      "description",
    ]);

    const nameFromCols = pickColumnValue(normalized, [
      "business_name",
      "business",
      "company_name",
      "company",
      "name",
      "title",
      "clinic_name",
      "store_name",
      "client_name",
    ]);
    const businessName = normalizeBusinessName(
      nameFromCols || orderedPairs[0].value
    );

    const rawPhone = pickColumnValue(normalized, [
      "phone",
      "phone_number",
      "mobile",
      "mobile_number",
      "whatsapp",
      "whatsapp_number",
      "contact_number",
      "contact",
      "tel",
    ]);
    const phoneNumber =
      sanitizeIndianPhone(rawPhone) ||
      findIndianPhoneInValues(orderedPairs.map((p) => p.value));

    const website = pickColumnValue(normalized, [
      "website",
      "url",
      "site",
      "web",
      "domain",
      "website_url",
    ]);

    const combinedLines = orderedPairs.map((p) => `${p.label}: ${p.value}`);
    const rawText = rawSnippet
      ? `${rawSnippet}\n\n${combinedLines.join("\n")}`
      : combinedLines.join(" · ");

    results.push({
      rowIndex: index + 1,
      businessName,
      phoneNumber,
      rawText,
      website,
      status: "queued",
    });
  });

  return results;
}

export const SAMPLE_OUTREACH_TEMPLATE_CSV = [
  "Business Name,Phone,Category,City,Rating,Reviews,Website,Notes",
  '"Sharma Dental Clinic",+91 98765 43210,Dentist,Indiranagar Bengaluru,4.7,62,,No website listed on GBP',
  '"Aura Skin & Hair Studio",9811122334,Dermatologist,South Delhi,4.5,148,https://auraskinstudio.in,High review count and daily inquiries',
  '"Mehta Fitness Hub",09822011223,Gym,Koregaon Park Pune,4.3,29,,Outdated listing without booking link',
].join("\r\n");

export function parseCoordinatesInput(
  raw: string
): { latitude: number; longitude: number } | null {
  const input = String(raw || "").trim();
  if (!input) return null;

  // Match Google Maps URLs (!3dLAT!4dLNG or @LAT,LNG or q=LAT,LNG)
  const maps3dMatch = input.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (maps3dMatch) {
    const latitude = Number(maps3dMatch[1]);
    const longitude = Number(maps3dMatch[2]);
    if (isValidLatLng(latitude, longitude)) return { latitude, longitude };
  }

  const atMatch = input.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const latitude = Number(atMatch[1]);
    const longitude = Number(atMatch[2]);
    if (isValidLatLng(latitude, longitude)) return { latitude, longitude };
  }

  // Generic "lat, lng" or "lat lng" (including optional N/S/E/W markers)
  const pairMatch = input.match(
    /(-?\d+(?:\.\d+)?)\s*(?:°\s*[NS])?\s*[,\s;]+\s*(-?\d+(?:\.\d+)?)\s*(?:°\s*[EW])?/i
  );
  if (pairMatch) {
    let latitude = Number(pairMatch[1]);
    let longitude = Number(pairMatch[2]);
    if (/\d\s*°?\s*S\b/i.test(input) && latitude > 0) latitude = -latitude;
    if (/\d\s*°?\s*W\b/i.test(input) && longitude > 0) longitude = -longitude;
    if (isValidLatLng(latitude, longitude)) return { latitude, longitude };
  }

  return null;
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

const FREE_PLACEHOLDER_DOMAINS = [
  "grexa.site",
  "canva.site",
  "blogspot.",
  "figma.site",
  "instagram.com",
  "facebook.com",
  "sites.google.com",
  "wixsite.com",
  "wordpress.com",
  "brands.live",
];

export function scoreGoogleMapsLead(params: {
  businessName: string;
  category: string;
  rating: number | null;
  reviewCount: number | null;
  phone: string;
  address: string;
  website: string;
  businessStatus: string;
  customNote?: string;
}): {
  priority: GoogleMapsLeadPriority;
  pitchAngle: string;
  rawText: string;
} {
  const {
    businessName,
    category,
    rating,
    reviewCount,
    phone,
    address,
    website,
    businessStatus,
    customNote,
  } = params;

  const lowerSite = website.toLowerCase();
  const isClosed = /closed/i.test(businessStatus);
  const hasFreeSite =
    Boolean(lowerSite) && FREE_PLACEHOLDER_DOMAINS.some((d) => lowerSite.includes(d));
  const hasRealSite = Boolean(website.trim()) && !hasFreeSite && !/^none$/i.test(website.trim());
  const reviews = reviewCount ?? 0;
  const hasPhone = Boolean(phone.trim());

  let priority: GoogleMapsLeadPriority = "WARM";
  const angleParts: string[] = [];

  if (isClosed) {
    priority = "COLD";
    angleParts.push("Listing shows temporarily/permanently closed; verify before pitching.");
  } else if (!hasPhone && reviews < 10 && !hasRealSite) {
    priority = "COLD";
    angleParts.push("No phone & low reviews; low digital maturity.");
  } else if (
    (!hasRealSite && (reviews >= 10 || hasPhone)) ||
    (hasRealSite && reviews >= 40)
  ) {
    priority = "HOT";
    if (!website.trim() || /^none$/i.test(website.trim())) {
      angleParts.push(
        reviews >= 15
          ? `${reviews} reviews with no website. Pitch dedicated Website + GBP + WhatsApp lead capture.`
          : "Active listing without a website. Pitch Website + GBP Setup."
      );
    } else if (hasFreeSite) {
      angleParts.push(
        "Only using a free/social profile site. Pitch proper custom website + WhatsApp AI receptionist."
      );
    } else {
      angleParts.push(
        `${reviews} reviews + active website. Pitch 24/7 AI WhatsApp Receptionist + automated lead follow-up.`
      );
    }
  } else {
    priority = "WARM";
    if (rating !== null && rating < 3.8 && reviews >= 5) {
      angleParts.push("Low rating; pitch GBP reputation recovery + customer response workflow.");
    } else if (!hasRealSite) {
      angleParts.push("No custom website yet. Pitch Website + GBP optimization.");
    } else {
      angleParts.push("Has website; pitch Meta/Google Ads conversion & 24/7 AI WhatsApp Receptionist.");
    }
  }

  if (customNote?.trim()) {
    angleParts.push(customNote.trim());
  }

  const ratingLabel =
    rating !== null
      ? `${rating}${reviews > 0 ? ` (${reviews} reviews)` : ""}`
      : reviews > 0
      ? `${reviews} reviews`
      : "No reviews";

  const rawText = [
    `Business Name: ${businessName}`,
    category ? `Category: ${category}` : "",
    `Rating: ${ratingLabel}`,
    phone ? `Phone: ${phone}` : "Phone: Not listed",
    address ? `Address: ${address}` : "",
    hasRealSite
      ? `Website: ${website}`
      : hasFreeSite
      ? `Website: Free/placeholder site (${website})`
      : "Website: None",
    `Notes: ${angleParts.join(" ")}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    priority,
    pitchAngle: angleParts.join(" "),
    rawText,
  };
}

export function mapLeadsToSpreadsheetCandidates(
  mapLeads: GoogleMapsLead[]
): SpreadsheetLeadCandidate[] {
  return mapLeads.map((lead, idx) => ({
    rowIndex: idx + 1,
    businessName: lead.businessName,
    phoneNumber: lead.phoneNumber,
    rawText: lead.rawText,
    website: lead.website,
    status: "queued",
  }));
}

export function buildGoogleMapsQualificationPayload(
  leads: GoogleMapsLead[],
  requestedService: OutreachServiceSelection = "Auto-Detect Best Pitch (Smart)"
) {
  const compactLeads = leads.map((lead) => ({
    id: lead.id,
    businessName: lead.businessName,
    category: lead.category,
    rating: lead.rating,
    reviewCount: lead.reviewCount,
    hasPhone: Boolean(lead.phoneNumber || lead.rawPhone),
    website: lead.website || "None",
    address: lead.address,
    businessStatus: lead.businessStatus,
  }));

  const systemPrompt = [
    "You are a senior B2B qualification strategist for NexusForge (nexusforgeagency.in), a digital & AI agency in India.",
    "NexusForge sells TWO specific services to local & regional businesses:",
    '1. "Website + GBP Setup": Custom high-converting website / landing page + Google Business Profile optimization.',
    '   - Ideal for businesses with NO website, broken/placeholder free sites (canva.site, grexa.site, blogspot, figma.site, instagram-only, brands.live), or weak GBP setup.',
    '2. "24/7 AI WhatsApp Receptionist": Automated WhatsApp lead qualification, instant reply, FAQ & booking assistant.',
    "   - Ideal for high-inquiry local businesses (real estate, clinics, salons, fitness, coaching, interiors, hotels, auto dealers, home services) that get customer calls/messages, even if they already own a basic website.",
    "",
    `Requested Service Focus: ${requestedService}`,
    "",
    "STRICT EXCLUSION CRITERIA (set needsService = false):",
    "- Residential apartment buildings, housing societies, hostels/PGs (unless explicitly a real estate developer/sales office).",
    "- Government offices, municipal buildings, police, courts, temples/churches/mosques, schools/public utilities, parks, ATMs, petrol pumps.",
    "- Permanently closed listings, or dead/spam pins with no phone AND 0 reviews AND no digital commercial intent.",
    "- Huge national chains, banks, corporate headquarters, or enterprise franchises (e.g., SBI, HDFC, Domino's, Reliance Trends, More Supermarket) where local outreach won't buy agency websites or bots.",
    "- Businesses that already clearly run sophisticated enterprise e-commerce/booking portals AND are NOT an inquiry-based local service fit.",
    "",
    "QUALIFICATION OUTPUT PER LEAD:",
    "- id: Exact matching id from input.",
    "- needsService: boolean (true ONLY if this business genuinely needs our Website + GBP Setup or AI WhatsApp Receptionist).",
    "- needScore: integer 0-100 (80-100 = urgent high-ROI fit, 50-79 = solid fit, 0-49 = weak fit or excluded).",
    '- priority: "HOT" (strong business activity/reviews + clear website or WhatsApp automation gap + contactable), "WARM" (moderate fit), or "COLD" (excluded or very weak fit).',
    '- recommendedService: "Website + GBP Setup" | "24/7 AI WhatsApp Receptionist" | "None" (use "None" only when needsService is false).',
    "- qualificationReason: Crisp 1-sentence reason explaining the exact website/WhatsApp gap they need solved OR the exact reason they were filtered out.",
  ].join("\n");

  const userPrompt = [
    "Evaluate each Google Maps lead below and decide whether they genuinely need NexusForge services:",
    JSON.stringify(compactLeads, null, 2),
  ].join("\n\n");

  return {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          evaluations: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                id: { type: "STRING" },
                needsService: { type: "BOOLEAN" },
                needScore: { type: "INTEGER" },
                priority: { type: "STRING", enum: ["HOT", "WARM", "COLD"] },
                recommendedService: {
                  type: "STRING",
                  enum: [
                    "Website + GBP Setup",
                    "24/7 AI WhatsApp Receptionist",
                    "None",
                  ],
                },
                qualificationReason: { type: "STRING" },
              },
              required: [
                "id",
                "needsService",
                "needScore",
                "priority",
                "recommendedService",
                "qualificationReason",
              ],
            },
          },
        },
        required: ["evaluations"],
      },
    },
  };
}

export function buildGoogleMapsLeadsCsv(mapLeads: GoogleMapsLead[]): string {
  const escape = (val: unknown) => {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };

  const headers = [
    "AI Need Fit",
    "Need Score",
    "Recommended Service",
    "Priority",
    "City",
    "Business Name",
    "Category / Type",
    "Rating & Reviews",
    "Phone",
    "Address",
    "Website",
    "Distance (km)",
    "Google Maps URL",
    "AI Qualification Reason / Pitch Notes",
  ];

  const rows = mapLeads.map((lead) => {
    const ratingStr =
      lead.rating !== null
        ? `${lead.rating}${lead.reviewCount !== null ? ` (${lead.reviewCount})` : ""}`
        : "No reviews";
    return [
      lead.needsService === false
        ? "Filtered Out"
        : lead.needsService === true
        ? "Qualified"
        : "Unfiltered",
      lead.needScore !== null && lead.needScore !== undefined ? `${lead.needScore}` : "",
      lead.recommendedService || "",
      lead.priority,
      lead.city || "",
      lead.businessName,
      lead.category,
      ratingStr,
      lead.rawPhone || (lead.phoneNumber ? `+91 ${lead.phoneNumber}` : "Not listed"),
      lead.address,
      lead.website || "None",
      lead.distanceKm !== null ? `${lead.distanceKm}` : "",
      lead.googleMapsUri || "",
      lead.qualificationReason || lead.pitchAngle || "",
    ]
      .map(escape)
      .join(",");
  });

  return "\uFEFF" + [headers.map(escape).join(","), ...rows].join("\r\n");
}

export type OutreachJsonSource = "excel_csv_bulk" | "maps_radius" | "outreach_log";

export interface OutreachJsonClientEntry {
  id: string;
  businessName: string;
  phoneNumber: string;
  phoneFormatted: string | null;
  recommendedService: OutreachService;
  detectedGap: string;
  tone: OutreachTone;
  status: OutreachLead["status"];
  statusReason: string | null;
  message: string;
  whatsappLink: string | null;
  crmLeadId: string | null;
  createdAt: string;
}

export interface OutreachJsonExportPayload {
  generatedAt: string;
  source: OutreachJsonSource;
  totalProcessed: number;
  readyToSendCount: number;
  skippedCount: number;
  errorCount: number;
  clients: OutreachJsonClientEntry[];
}

/**
 * Builds the structured JSON export payload containing built-in WhatsApp links
 * (`https://wa.me/91<10-digit>?text=<encoded-message>`) for every generated client.
 */
export function buildOutreachJsonPayload(
  leads: OutreachLead[],
  source: OutreachJsonSource = "excel_csv_bulk"
): OutreachJsonExportPayload {
  let readyToSendCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  const clients: OutreachJsonClientEntry[] = leads.map((lead) => {
    const cleanPhone = sanitizeIndianPhone(lead.phoneNumber);
    const isIssue = lead.status === "Skipped" || lead.status === "Error";
    const whatsappLink = isIssue
      ? null
      : buildWhatsAppUrl(cleanPhone, lead.message || "");

    if (lead.status === "Skipped") skippedCount += 1;
    else if (lead.status === "Error") errorCount += 1;
    else if (whatsappLink) readyToSendCount += 1;

    return {
      id: lead.id,
      businessName: lead.businessName,
      phoneNumber: cleanPhone,
      phoneFormatted: isValidTenDigitPhone(cleanPhone) ? `+91 ${cleanPhone}` : null,
      recommendedService: lead.recommendedService,
      detectedGap: lead.detectedGap,
      tone: lead.tone,
      status: lead.status,
      statusReason: lead.statusReason ?? null,
      message: lead.message || "",
      whatsappLink,
      crmLeadId: lead.crmLeadId ?? null,
      createdAt: lead.createdAt,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    source,
    totalProcessed: leads.length,
    readyToSendCount,
    skippedCount,
    errorCount,
    clients,
  };
}

/** Triggers a clean browser download for CSV or JSON text content. */
export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
