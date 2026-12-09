import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebaseAdmin";
import {
  buildGeminiOutreachPayload,
  DEFAULT_OUTREACH_MODEL,
  normalizeGeminiExtraction,
} from "@/lib/outreach";
import {
  callGeminiWithFallback,
  formatMissingGeminiKeyMessage,
  resolveServerGeminiKey,
} from "@/lib/serverEnv";
import { OutreachServiceSelection, OutreachTone } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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

export async function GET() {
  const { key, diagnostics } = resolveServerGeminiKey();
  return NextResponse.json(
    {
      serverKeyConfigured: key.length > 0,
      defaultModel: DEFAULT_OUTREACH_MODEL,
      vercelEnv: diagnostics.vercelEnv,
      gitBranch: diagnostics.gitBranch,
      matchedVar: diagnostics.matchedVar,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    }
  );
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

    const { key: effectiveKey, diagnostics } = resolveServerGeminiKey();

    if (!effectiveKey) {
      return NextResponse.json(
        {
          error: formatMissingGeminiKeyMessage(diagnostics),
          code: "MISSING_ENV_KEY",
          vercelEnv: diagnostics.vercelEnv,
          gitBranch: diagnostics.gitBranch,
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

    const { response, data } = await callGeminiWithFallback({
      apiKey: effectiveKey,
      models: [chosenModel, ...FALLBACK_MODELS],
      payload,
    });

    if (!response.ok) {
      const reason = data?.error?.details?.[0]?.reason;
      let apiMsg =
        data?.error?.message || `Gemini API error (HTTP ${response.status})`;
      if (response.status === 401 || reason === "ACCESS_TOKEN_TYPE_UNSUPPORTED") {
        apiMsg =
          "Invalid or rejected Gemini API key in server environment (401 ACCESS_TOKEN_TYPE_UNSUPPORTED). Verify your key in Google AI Studio / Cloud Console and redeploy.";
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
