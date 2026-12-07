import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebaseAdmin";
import {
  buildGeminiOutreachPayload,
  DEFAULT_OUTREACH_MODEL,
  normalizeGeminiExtraction,
} from "@/lib/outreach";
import { OutreachServiceSelection, OutreachTone } from "@/lib/types";

const ALLOWED_MODELS = new Set([
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
]);

const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
];

function getServerGeminiKey(): string {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY || "").trim();
}

async function callGeminiModel({
  apiKey,
  model,
  payload,
}: {
  apiKey: string;
  model: string;
  payload: ReturnType<typeof buildGeminiOutreachPayload>;
}) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);
  return { response, data };
}

export async function GET() {
  return NextResponse.json({
    serverKeyConfigured: getServerGeminiKey().length > 0,
    defaultModel: DEFAULT_OUTREACH_MODEL,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const {
      rawText,
      service = "Auto-Detect Best Pitch (Smart)",
      tone = "Short English",
      senderName = "Atul",
      model: requestedModel,
      idToken,
    } = (body || {}) as {
      rawText?: string;
      service?: OutreachServiceSelection;
      tone?: OutreachTone;
      senderName?: string;
      model?: string;
      idToken?: string | null;
    };

    const trimmedInput = String(rawText || "").trim();
    if (!trimmedInput) {
      return NextResponse.json(
        { error: "Paste a Google Business Profile or Maps listing first." },
        { status: 400 }
      );
    }

    const effectiveKey = getServerGeminiKey();

    if (!effectiveKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is missing in server environment (.env). Add GEMINI_API_KEY to .env (or Vercel environment variables) and restart the server.",
          code: "MISSING_ENV_KEY",
        },
        { status: 500 }
      );
    }

    // Verify Firebase ID token when Firebase Admin is configured
    const adminAuth = getAdminAuth();
    if (adminAuth) {
      if (!idToken) {
        return NextResponse.json(
          { error: "Authentication token is required to generate outreach." },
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

    const chosenModel =
      requestedModel && ALLOWED_MODELS.has(requestedModel)
        ? requestedModel
        : DEFAULT_OUTREACH_MODEL;

    const payload = buildGeminiOutreachPayload({
      rawText: trimmedInput,
      service,
      tone,
      senderName,
    });

    let { response, data } = await callGeminiModel({
      apiKey: effectiveKey,
      model: chosenModel,
      payload,
    });

    // Automatic fallback to active Gemini models if requested model returns 404 (e.g., deprecated for new keys)
    if (!response.ok && response.status === 404) {
      for (const fallbackModel of FALLBACK_MODELS) {
        if (fallbackModel === chosenModel) continue;
        ({ response, data } = await callGeminiModel({
          apiKey: effectiveKey,
          model: fallbackModel,
          payload,
        }));
        if (response.ok || response.status !== 404) break;
      }
    }

    if (!response.ok) {
      const reason = data?.error?.details?.[0]?.reason;
      let apiMsg =
        data?.error?.message || `Gemini API error (HTTP ${response.status})`;
      if (response.status === 401 || reason === "ACCESS_TOKEN_TYPE_UNSUPPORTED") {
        apiMsg =
          "Invalid GEMINI_API_KEY in .env / .env.local (401 ACCESS_TOKEN_TYPE_UNSUPPORTED). Use a valid Gemini API key from aistudio.google.com/apikey (starts with AIza...) or allow Generative Language API on your Google Cloud key, then restart the server.";
      }
      return NextResponse.json(
        { error: apiMsg, code: response.status === 401 ? "INVALID_API_KEY" : undefined },
        { status: response.status }
      );
    }

    const rawJsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJsonText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    let parsed: any;
    try {
      parsed = JSON.parse(rawJsonText);
    } catch {
      return NextResponse.json(
        { error: "Could not parse structured JSON from Gemini response." },
        { status: 502 }
      );
    }

    const result = normalizeGeminiExtraction(parsed, service);
    return NextResponse.json({ result });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to generate outreach message." },
      { status: 500 }
    );
  }
}
