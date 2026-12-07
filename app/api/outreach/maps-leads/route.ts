import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebaseAdmin";
import {
  buildGoogleMapsQualificationPayload,
  DEFAULT_OUTREACH_MODEL,
  haversineDistanceKm,
  normalizeBusinessName,
  parseCoordinatesInput,
  sanitizeIndianPhone,
  scoreGoogleMapsLead,
} from "@/lib/outreach";
import {
  GoogleMapsLead,
  GoogleMapsLeadPriority,
  OutreachService,
  OutreachServiceSelection,
} from "@/lib/types";

const MAPS_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.primaryTypeDisplayName",
  "places.types",
  "places.formattedAddress",
  "places.addressComponents",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.location",
  "places.businessStatus",
  "nextPageToken",
].join(",");

const PRIORITY_RANK = { HOT: 0, WARM: 1, COLD: 2 } as const;

function getGoogleMapsKey(): string {
  return (
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_PLACES_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    ""
  ).trim();
}

function getGeminiKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GEMINI_API_KEY ||
    ""
  ).trim();
}

function extractCityFromPlace(place: any): string {
  const components = Array.isArray(place?.addressComponents)
    ? place.addressComponents
    : [];
  const locality = components.find(
    (c: any) =>
      Array.isArray(c?.types) &&
      (c.types.includes("locality") ||
        c.types.includes("sublocality_level_1") ||
        c.types.includes("administrative_area_level_2"))
  );
  if (locality?.longText || locality?.shortText) {
    return String(locality.longText || locality.shortText).trim();
  }
  const formatted = String(place?.formattedAddress || "");
  const parts = formatted
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 3) {
    return parts[parts.length - 3].replace(/\s+\d{5,6}$/, "").trim();
  }
  return "";
}

function formatPlaceCategory(place: any): string {
  const display = place?.primaryTypeDisplayName?.text;
  if (display) return String(display).trim();
  const firstType = Array.isArray(place?.types) ? place.types[0] : "";
  if (!firstType) return "Local Business";
  return String(firstType)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function normalizePlacesResult(
  place: any,
  centerLat: number,
  centerLng: number
): GoogleMapsLead {
  const businessName = normalizeBusinessName(
    place?.displayName?.text || "Unknown Business"
  );
  const category = formatPlaceCategory(place);
  const rawPhone = String(
    place?.nationalPhoneNumber || place?.internationalPhoneNumber || ""
  ).trim();
  const phoneNumber = sanitizeIndianPhone(rawPhone);
  const address = String(place?.formattedAddress || "").trim();
  const city = extractCityFromPlace(place);
  const website = String(place?.websiteUri || "").trim();
  const rating =
    typeof place?.rating === "number" && Number.isFinite(place.rating)
      ? Math.round(place.rating * 10) / 10
      : null;
  const reviewCount =
    typeof place?.userRatingCount === "number" &&
    Number.isFinite(place.userRatingCount)
      ? place.userRatingCount
      : null;
  const businessStatus = String(place?.businessStatus || "OPERATIONAL");

  const lat =
    typeof place?.location?.latitude === "number"
      ? place.location.latitude
      : null;
  const lng =
    typeof place?.location?.longitude === "number"
      ? place.location.longitude
      : null;
  const distanceKm =
    lat !== null && lng !== null
      ? haversineDistanceKm(centerLat, centerLng, lat, lng)
      : null;

  const scored = scoreGoogleMapsLead({
    businessName,
    category,
    rating,
    reviewCount,
    phone: rawPhone || phoneNumber,
    address,
    website,
    businessStatus,
  });

  const placeId = place?.id ? String(place.id) : null;
  const googleMapsUri = String(
    place?.googleMapsUri ||
      (placeId
        ? `https://www.google.com/maps/place/?q=place_id:${placeId}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${businessName} ${address}`
          )}`)
  );

  return {
    id: `gmaps-${placeId || `${businessName}-${lat ?? centerLat}`.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    placeId,
    priority: scored.priority,
    businessName,
    category,
    rating,
    reviewCount,
    phoneNumber,
    rawPhone,
    address,
    city,
    website,
    googleMapsUri,
    latitude: lat,
    longitude: lng,
    distanceKm,
    businessStatus,
    pitchAngle: scored.pitchAngle,
    rawText: scored.rawText,
    source: "google_places",
  };
}

async function fetchViaGooglePlacesAPI({
  apiKey,
  latitude,
  longitude,
  radiusMeters,
  radiusKm,
  keyword,
  maxResults,
}: {
  apiKey: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  radiusKm: number;
  keyword: string;
  maxResults: number;
}): Promise<GoogleMapsLead[]> {
  const cleanKeyword = keyword.trim();
  const collected: any[] = [];
  const seenIds = new Set<string>();

  if (cleanKeyword) {
    // Use Text Search with locationBias circle + pagination, then strictly enforce Haversine radius
    let pageToken: string | undefined;
    const maxPages = maxResults > 20 ? 2 : 1;

    for (let page = 0; page < maxPages; page++) {
      const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": MAPS_FIELD_MASK,
        },
        body: JSON.stringify({
          textQuery: cleanKeyword,
          pageSize: Math.min(20, maxResults),
          ...(pageToken ? { pageToken } : {}),
          locationBias: {
            circle: {
              center: { latitude, longitude },
              radius: Math.min(50000, Math.max(100, radiusMeters)),
            },
          },
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data?.error?.message || `Google Places API error (HTTP ${res.status})`;
        const err = new Error(msg) as Error & { status?: number };
        err.status = res.status;
        throw err;
      }

      for (const p of data?.places || []) {
        const pid = String(p?.id || p?.displayName?.text || "");
        if (pid && !seenIds.has(pid)) {
          seenIds.add(pid);
          collected.push(p);
        }
      }

      pageToken = data?.nextPageToken;
      if (!pageToken || collected.length >= maxResults) break;
    }
  } else {
    // Broad scan within strict circle using searchNearby (max 20 per request)
    const res = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": MAPS_FIELD_MASK.replace(",nextPageToken", ""),
      },
      body: JSON.stringify({
        maxResultCount: Math.min(20, maxResults),
        locationRestriction: {
          circle: {
            center: { latitude, longitude },
            radius: Math.min(50000, Math.max(100, radiusMeters)),
          },
        },
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg =
        data?.error?.message || `Google Places API error (HTTP ${res.status})`;
      const err = new Error(msg) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }

    for (const p of data?.places || []) {
      collected.push(p);
    }
  }

  return collected
    .map((p) => normalizePlacesResult(p, latitude, longitude))
    .filter((lead) => lead.distanceKm === null || lead.distanceKm <= radiusKm + 0.15)
    .slice(0, maxResults);
}

async function fetchViaGeminiMapsGrounding({
  apiKey,
  latitude,
  longitude,
  radiusKm,
  keyword,
  maxResults,
}: {
  apiKey: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  keyword: string;
  maxResults: number;
}): Promise<GoogleMapsLead[]> {
  const nicheLabel = keyword.trim()
    ? `matching "${keyword.trim()}"`
    : "local commercial businesses, agencies, clinics, showrooms, or service providers (avoid generic apartment buildings unless they are developers)";

  const prompt = [
    `Using Google Maps data, find up to ${Math.min(25, maxResults)} real active businesses ${nicheLabel} strictly within a ${radiusKm} km radius of coordinates (${latitude}, ${longitude}).`,
    "",
    "For every business found on Google Maps, return a JSON object with:",
    "- businessName (string)",
    "- category (string, Google Maps category)",
    "- rating (number or null)",
    "- reviewCount (integer or null)",
    "- phone (string, Indian phone number from Google Maps or empty string)",
    "- address (string, full street/area address)",
    "- city (string, city or town name)",
    "- website (string, website URL or empty string if none listed)",
    "- businessStatus (string, e.g. OPERATIONAL or TEMPORARILY_CLOSED)",
    "- latitude (number or null)",
    "- longitude (number or null)",
    "- notes (string, quick observation about their website/GBP presence)",
    "",
    'Return strictly a valid JSON object shaped as: { "leads": [ ... ] } with no markdown backticks or extra commentary.',
  ].join("\n");

  const modelsToTry = [
    DEFAULT_OUTREACH_MODEL,
    "gemini-flash-lite-latest",
    "gemini-flash-latest",
  ];

  let lastStatus = 500;
  let lastError = "Gemini Maps Grounding request failed.";
  let data: any = null;

  for (const model of modelsToTry) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: { latitude, longitude },
            },
          },
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    const parsed = await res.json().catch(() => null);
    if (res.ok) {
      data = parsed;
      break;
    }

    lastStatus = res.status;
    lastError = parsed?.error?.message || `Gemini API HTTP ${res.status}`;
    if (res.status !== 404) break;
  }

  if (!data) {
    const err = new Error(lastError) as Error & { status?: number };
    err.status = lastStatus;
    throw err;
  }

  const rawText = String(
    data?.candidates?.[0]?.content?.parts
      ?.map((p: any) => p?.text || "")
      .join("") || ""
  ).trim();

  const jsonMatch = rawText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  const cleanedJson = jsonMatch ? jsonMatch[0] : rawText;

  let parsedBody: any = {};
  try {
    parsedBody = JSON.parse(cleanedJson);
  } catch {
    throw new Error("Could not parse structured leads from Google Maps grounding.");
  }

  const rawItems: any[] = Array.isArray(parsedBody)
    ? parsedBody
    : Array.isArray(parsedBody?.leads)
    ? parsedBody.leads
    : [];

  // Map verified Google Maps grounding chunks (title, uri, placeId) onto returned leads
  const chunks: Array<{ title: string; uri: string; placeId: string }> = (
    data?.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  )
    .filter((c: any) => c?.maps)
    .map((c: any) => ({
      title: String(c.maps.title || "").trim(),
      uri: String(c.maps.uri || "").trim(),
      placeId: String(c.maps.placeId || "").replace(/^places\//, "").trim(),
    }));

  const normalized: GoogleMapsLead[] = rawItems
    .filter((item) => String(item?.businessName || "").trim())
    .map((item, idx) => {
      const businessName = normalizeBusinessName(item.businessName);
      const lowerName = businessName.toLowerCase();
      const matchedChunk = chunks.find(
        (c) =>
          c.title.toLowerCase() === lowerName ||
          c.title.toLowerCase().includes(lowerName) ||
          lowerName.includes(c.title.toLowerCase())
      );

      const category = String(item.category || "Local Business").trim();
      const rawPhone = String(item.phone || "").trim();
      const phoneNumber = sanitizeIndianPhone(rawPhone);
      const address = String(item.address || "").trim();
      const city = String(item.city || "").trim();
      const website = String(item.website || "").trim();
      const rating =
        typeof item.rating === "number" && Number.isFinite(item.rating)
          ? Math.round(item.rating * 10) / 10
          : null;
      const reviewCount =
        typeof item.reviewCount === "number" && Number.isFinite(item.reviewCount)
          ? Math.round(item.reviewCount)
          : null;
      const businessStatus = String(item.businessStatus || "OPERATIONAL").trim();

      const lat =
        typeof item.latitude === "number" && Number.isFinite(item.latitude)
          ? item.latitude
          : null;
      const lng =
        typeof item.longitude === "number" && Number.isFinite(item.longitude)
          ? item.longitude
          : null;
      const distanceKm =
        lat !== null && lng !== null
          ? haversineDistanceKm(latitude, longitude, lat, lng)
          : null;

      const scored = scoreGoogleMapsLead({
        businessName,
        category,
        rating,
        reviewCount,
        phone: rawPhone || phoneNumber,
        address,
        website,
        businessStatus,
        customNote: String(item.notes || ""),
      });

      const googleMapsUri =
        matchedChunk?.uri ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${businessName} ${address}`
        )}`;

      return {
        id: `gmaps-${matchedChunk?.placeId || `${idx}-${lowerName.replace(/[^a-z0-9]+/g, "-")}`}`,
        placeId: matchedChunk?.placeId || null,
        priority: scored.priority,
        businessName,
        category,
        rating,
        reviewCount,
        phoneNumber,
        rawPhone,
        address,
        city,
        website,
        googleMapsUri,
        latitude: lat,
        longitude: lng,
        distanceKm,
        businessStatus,
        pitchAngle: scored.pitchAngle,
        rawText: scored.rawText,
        source: "gemini_google_maps" as const,
      };
    })
    .filter((l) => l.distanceKm === null || l.distanceKm <= radiusKm + 0.5);

  return normalized.slice(0, maxResults);
}

async function qualifyGoogleMapsLeadsWithAI({
  apiKey,
  leads,
  service,
}: {
  apiKey: string;
  leads: GoogleMapsLead[];
  service: OutreachServiceSelection;
}): Promise<{ leads: GoogleMapsLead[]; applied: boolean; error: string | null }> {
  if (!apiKey || leads.length === 0) {
    return { leads, applied: false, error: null };
  }

  const payload = buildGoogleMapsQualificationPayload(leads, service);
  const modelsToTry = [
    DEFAULT_OUTREACH_MODEL,
    "gemini-flash-lite-latest",
    "gemini-flash-latest",
  ];

  let data: any = null;
  let lastError: string | null = null;

  for (const model of modelsToTry) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(payload),
      }
    );

    const parsed = await res.json().catch(() => null);
    if (res.ok) {
      data = parsed;
      break;
    }

    lastError = parsed?.error?.message || `Gemini qualification HTTP ${res.status}`;
    if (res.status !== 404) break;
  }

  if (!data) {
    return {
      leads,
      applied: false,
      error: lastError || "AI qualification unavailable; showing unfiltered Maps leads.",
    };
  }

  const rawText = String(
    data?.candidates?.[0]?.content?.parts
      ?.map((p: any) => p?.text || "")
      .join("") || ""
  ).trim();

  let evaluations: Array<{
    id?: string;
    needsService?: boolean;
    needScore?: number;
    priority?: GoogleMapsLeadPriority;
    recommendedService?: OutreachService | "None";
    qualificationReason?: string;
  }> = [];

  try {
    const parsedJson = JSON.parse(rawText);
    if (Array.isArray(parsedJson?.evaluations)) {
      evaluations = parsedJson.evaluations;
    }
  } catch {
    return {
      leads,
      applied: false,
      error: "Could not parse AI qualification JSON; showing unfiltered Maps leads.",
    };
  }

  const evalById = new Map<string, (typeof evaluations)[number]>();
  evaluations.forEach((ev) => {
    if (ev?.id) evalById.set(String(ev.id), ev);
  });

  const qualifiedLeads = leads.map((lead) => {
    const ev = evalById.get(lead.id);
    if (!ev) return lead;

    const needsService = Boolean(ev.needsService);
    const needScore =
      typeof ev.needScore === "number" && Number.isFinite(ev.needScore)
        ? Math.min(100, Math.max(0, Math.round(ev.needScore)))
        : needsService
        ? 70
        : 20;
    const priority: GoogleMapsLeadPriority =
      ev.priority === "HOT" || ev.priority === "WARM" || ev.priority === "COLD"
        ? ev.priority
        : needsService
        ? lead.priority
        : "COLD";
    const recommendedService: OutreachService | "None" =
      ev.recommendedService === "Website + GBP Setup" ||
      ev.recommendedService === "24/7 AI WhatsApp Receptionist" ||
      ev.recommendedService === "None"
        ? ev.recommendedService
        : needsService
        ? lead.website
          ? "24/7 AI WhatsApp Receptionist"
          : "Website + GBP Setup"
        : "None";
    const qualificationReason = String(ev.qualificationReason || "").trim() || lead.pitchAngle;

    return {
      ...lead,
      priority,
      needsService,
      needScore,
      recommendedService,
      qualificationReason,
      pitchAngle: qualificationReason,
      rawText: `${lead.rawText} · AI Qualification (${recommendedService}, ${needScore}/100): ${qualificationReason}`,
    };
  });

  return { leads: qualifiedLeads, applied: true, error: null };
}

function sortMapsLeads(leads: GoogleMapsLead[]): GoogleMapsLead[] {
  return [...leads].sort((a, b) => {
    // Qualified first, then unfiltered, then excluded
    const fitA = a.needsService === false ? 2 : a.needsService === true ? 0 : 1;
    const fitB = b.needsService === false ? 2 : b.needsService === true ? 0 : 1;
    if (fitA !== fitB) return fitA - fitB;

    const scoreDiff = (b.needScore ?? -1) - (a.needScore ?? -1);
    if (scoreDiff !== 0) return scoreDiff;

    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;

    const revDiff = (b.reviewCount ?? -1) - (a.reviewCount ?? -1);
    if (revDiff !== 0) return revDiff;

    return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
  });
}

export async function GET() {
  return NextResponse.json({
    placesKeyConfigured: getGoogleMapsKey().length > 0,
    geminiKeyConfigured: getGeminiKey().length > 0,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const {
      coordinates,
      latitude: rawLat,
      longitude: rawLng,
      radiusKm: rawRadiusKm,
      radiusMeters: rawRadiusMeters,
      keyword = "",
      maxResults = 20,
      aiFilter = true,
      service = "Auto-Detect Best Pitch (Smart)",
      leadsToQualify,
      idToken,
    } = (body || {}) as {
      coordinates?: string;
      latitude?: number;
      longitude?: number;
      radiusKm?: number;
      radiusMeters?: number;
      keyword?: string;
      maxResults?: number;
      aiFilter?: boolean;
      service?: OutreachServiceSelection;
      leadsToQualify?: GoogleMapsLead[];
      idToken?: string | null;
    };

    // Verify Firebase ID token when Firebase Admin is configured
    const adminAuth = getAdminAuth();
    if (adminAuth) {
      if (!idToken) {
        return NextResponse.json(
          { error: "Authentication token is required to scan Google Maps." },
          { status: 401 }
        );
      }
      try {
        await adminAuth.verifyIdToken(idToken);
      } catch {
        return NextResponse.json(
          { error: "Invalid or expired session token. Please refresh and try again." },
          { status: 401 }
        );
      }
    }

    const geminiKey = getGeminiKey();

    // Direct AI re-qualification mode for already scanned leads (saves Google Places API calls)
    if (Array.isArray(leadsToQualify) && leadsToQualify.length > 0) {
      if (!geminiKey) {
        return NextResponse.json(
          { error: "GEMINI_API_KEY is missing in .env.local for AI lead filtering." },
          { status: 500 }
        );
      }
      const qualified = await qualifyGoogleMapsLeadsWithAI({
        apiKey: geminiKey,
        leads: leadsToQualify,
        service,
      });
      const sorted = sortMapsLeads(qualified.leads);
      return NextResponse.json({
        leads: sorted,
        aiFilteredApplied: qualified.applied,
        aiFilterError: qualified.error,
        qualifiedCount: sorted.filter((l) => l.needsService !== false).length,
        excludedCount: sorted.filter((l) => l.needsService === false).length,
        count: sorted.length,
      });
    }

    let latitude: number | null =
      typeof rawLat === "number" && Number.isFinite(rawLat) ? rawLat : null;
    let longitude: number | null =
      typeof rawLng === "number" && Number.isFinite(rawLng) ? rawLng : null;

    if ((latitude === null || longitude === null) && coordinates) {
      const parsed = parseCoordinatesInput(coordinates);
      if (parsed) {
        latitude = parsed.latitude;
        longitude = parsed.longitude;
      }
    }

    if (
      latitude === null ||
      longitude === null ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        {
          error:
            "Enter valid coordinates (e.g. 23.6739, 86.9524) or paste a Google Maps location URL.",
        },
        { status: 400 }
      );
    }

    const effectiveRadiusKm =
      typeof rawRadiusKm === "number" && Number.isFinite(rawRadiusKm)
        ? Math.min(50, Math.max(0.1, rawRadiusKm))
        : typeof rawRadiusMeters === "number" && Number.isFinite(rawRadiusMeters)
        ? Math.min(50, Math.max(0.1, rawRadiusMeters / 1000))
        : 5;
    const effectiveRadiusMeters = Math.round(effectiveRadiusKm * 1000);
    const cappedMaxResults = Math.min(40, Math.max(1, Number(maxResults) || 20));

    const mapsKey = getGoogleMapsKey();

    let leads: GoogleMapsLead[] = [];
    let provider: "google_places" | "gemini_google_maps" = "google_places";

    if (mapsKey) {
      provider = "google_places";
      leads = await fetchViaGooglePlacesAPI({
        apiKey: mapsKey,
        latitude,
        longitude,
        radiusMeters: effectiveRadiusMeters,
        radiusKm: effectiveRadiusKm,
        keyword: String(keyword || ""),
        maxResults: cappedMaxResults,
      });
    } else if (geminiKey) {
      provider = "gemini_google_maps";
      try {
        leads = await fetchViaGeminiMapsGrounding({
          apiKey: geminiKey,
          latitude,
          longitude,
          radiusKm: effectiveRadiusKm,
          keyword: String(keyword || ""),
          maxResults: cappedMaxResults,
        });
      } catch (err: any) {
        const status = err?.status || 500;
        if (status === 429) {
          return NextResponse.json(
            {
              error:
                "Gemini Google Maps Grounding returned quota limit (429 — free tier has restricted Maps Grounding quota). Add GOOGLE_MAPS_API_KEY (Places API New) in .env.local or enable billing on your GEMINI_API_KEY, then restart the server.",
              code: "MAPS_KEY_OR_BILLING_REQUIRED",
            },
            { status: 429 }
          );
        }
        return NextResponse.json(
          { error: err?.message || "Failed to fetch leads from Google Maps grounding." },
          { status }
        );
      }
    } else {
      return NextResponse.json(
        {
          error:
            "Neither GOOGLE_MAPS_API_KEY nor GEMINI_API_KEY is configured in .env.local.",
          code: "MISSING_ENV_KEY",
        },
        { status: 500 }
      );
    }

    let aiFilteredApplied = false;
    let aiFilterError: string | null = null;
    if (aiFilter && leads.length > 0 && geminiKey) {
      const qualified = await qualifyGoogleMapsLeadsWithAI({
        apiKey: geminiKey,
        leads,
        service,
      });
      leads = qualified.leads;
      aiFilteredApplied = qualified.applied;
      aiFilterError = qualified.error;
    }

    const sorted = sortMapsLeads(leads);
    const qualifiedCount = sorted.filter((l) => l.needsService !== false).length;
    const excludedCount = sorted.filter((l) => l.needsService === false).length;

    return NextResponse.json({
      leads: sorted,
      provider,
      center: { latitude, longitude },
      radiusKm: effectiveRadiusKm,
      aiFilteredApplied,
      aiFilterError,
      qualifiedCount,
      excludedCount,
      count: sorted.length,
    });
  } catch (err: any) {
    const status = err?.status || 500;
    return NextResponse.json(
      { error: err?.message || "Failed to scan Google Maps leads." },
      { status }
    );
  }
}
