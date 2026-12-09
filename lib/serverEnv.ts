const GEMINI_KEY_ENV_NAMES = [
  "GEMINI_API_KEY",
  "NEXT_PUBLIC_GEMINI_API_KEY",
  "GOOGLE_GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "GOOGLE_AI_API_KEY",
] as const;

const MAPS_KEY_ENV_NAMES = [
  "GOOGLE_MAPS_API_KEY",
  "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY",
  "GOOGLE_PLACES_API_KEY",
  "NEXT_PUBLIC_GOOGLE_PLACES_API_KEY",
  "GMAPS_API_KEY",
  "NEXT_PUBLIC_GMAPS_API_KEY",
  "PLACES_API_KEY",
  "NEXT_PUBLIC_PLACES_API_KEY",
] as const;

function cleanEnvSecret(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .replace(/[\r\n\t\s]+/g, "");
}

export interface ServerEnvDiagnostics {
  vercelEnv: string | null;
  gitBranch: string | null;
  matchedVar: string | null;
  checkedVars: readonly string[];
}

export function resolveServerGeminiKey(): {
  key: string;
  diagnostics: ServerEnvDiagnostics;
} {
  // Use explicit property access so Next.js / Vercel inlines NEXT_PUBLIC_* cleanly
  // at build time as well as reading server runtime env vars.
  const candidates: Array<[string, string | undefined]> = [
    ["GEMINI_API_KEY", process.env.GEMINI_API_KEY],
    ["NEXT_PUBLIC_GEMINI_API_KEY", process.env.NEXT_PUBLIC_GEMINI_API_KEY],
    ["GOOGLE_GEMINI_API_KEY", process.env.GOOGLE_GEMINI_API_KEY],
    ["GOOGLE_API_KEY", process.env.GOOGLE_API_KEY],
    ["GOOGLE_AI_API_KEY", process.env.GOOGLE_AI_API_KEY],
  ];

  let matchedVar: string | null = null;
  let key = "";

  for (const [name, raw] of candidates) {
    const cleaned = cleanEnvSecret(raw);
    if (cleaned) {
      key = cleaned;
      matchedVar = name;
      break;
    }
  }

  return {
    key,
    diagnostics: {
      vercelEnv: process.env.VERCEL_ENV || null,
      gitBranch: process.env.VERCEL_GIT_COMMIT_REF || null,
      matchedVar,
      checkedVars: GEMINI_KEY_ENV_NAMES,
    },
  };
}

export function resolveGoogleMapsKey(): {
  key: string;
  matchedVar: string | null;
  diagnostics: ServerEnvDiagnostics;
} {
  // Use explicit property access so Next.js / Vercel inlines NEXT_PUBLIC_* cleanly
  // at build time as well as reading server runtime env vars.
  const candidates: Array<[string, string | undefined]> = [
    ["GOOGLE_MAPS_API_KEY", process.env.GOOGLE_MAPS_API_KEY],
    ["NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY],
    ["GOOGLE_PLACES_API_KEY", process.env.GOOGLE_PLACES_API_KEY],
    ["NEXT_PUBLIC_GOOGLE_PLACES_API_KEY", process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY],
    ["GMAPS_API_KEY", process.env.GMAPS_API_KEY],
    ["NEXT_PUBLIC_GMAPS_API_KEY", process.env.NEXT_PUBLIC_GMAPS_API_KEY],
    ["PLACES_API_KEY", process.env.PLACES_API_KEY],
    ["NEXT_PUBLIC_PLACES_API_KEY", process.env.NEXT_PUBLIC_PLACES_API_KEY],
  ];

  let matchedVar: string | null = null;
  let key = "";

  for (const [name, raw] of candidates) {
    const cleaned = cleanEnvSecret(raw);
    if (cleaned) {
      key = cleaned;
      matchedVar = name;
      break;
    }
  }

  return {
    key,
    matchedVar,
    diagnostics: {
      vercelEnv: process.env.VERCEL_ENV || null,
      gitBranch: process.env.VERCEL_GIT_COMMIT_REF || null,
      matchedVar,
      checkedVars: MAPS_KEY_ENV_NAMES,
    },
  };
}

export function formatMissingGeminiKeyMessage(diag: ServerEnvDiagnostics): string {
  if (diag.vercelEnv) {
    const branchPart = diag.gitBranch ? ` on branch "${diag.gitBranch}"` : "";
    return `Gemini API key (GEMINI_API_KEY or NEXT_PUBLIC_GEMINI_API_KEY) is missing in Vercel "${diag.vercelEnv}" environment${branchPart}. Check Settings → Environment Variables (enable Production & Preview, remove quotes), then Redeploy.`;
  }
  return "GEMINI_API_KEY (or NEXT_PUBLIC_GEMINI_API_KEY) is missing in server environment (.env.local / .env). Add it and restart the server.";
}

export function formatMissingMapsKeyMessage(diag: ServerEnvDiagnostics): string {
  if (diag.vercelEnv) {
    const branchPart = diag.gitBranch ? ` on branch "${diag.gitBranch}"` : "";
    return `Google Maps Places API key (GOOGLE_MAPS_API_KEY or NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) is not set in Vercel "${diag.vercelEnv}" environment${branchPart}. Enable Places API (New), add it to Production & Preview, and Redeploy.`;
  }
  return "GOOGLE_MAPS_API_KEY (or NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) is missing in server environment (.env.local / .env).";
}

async function fetchGeminiEndpoint({
  apiKey,
  model,
  payload,
  useQueryParam,
}: {
  apiKey: string;
  model: string;
  payload: unknown;
  useQueryParam: boolean;
}) {
  const baseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
  const endpoint = useQueryParam
    ? `${baseUrl}?key=${encodeURIComponent(apiKey)}`
    : baseUrl;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (!useQueryParam) {
    headers["x-goog-api-key"] = apiKey;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  return { response, data };
}

/**
 * Calls Gemini REST generateContent with automatic handling for:
 * - AQ.* Cloud/Express API keys (must pass via `?key=`, not `x-goog-api-key` header)
 * - Automatic 401 header->query fallback
 * - Automatic 404 model fallback across candidate model names
 */
export async function callGeminiWithFallback({
  apiKey,
  models,
  payload,
}: {
  apiKey: string;
  models: string[];
  payload: unknown;
}): Promise<{ response: Response; data: any }> {
  const uniqueModels = Array.from(new Set(models.filter(Boolean)));
  const preferQueryParam = apiKey.startsWith("AQ.");

  let lastResult: { response: Response; data: any } | null = null;

  for (const model of uniqueModels) {
    let result = await fetchGeminiEndpoint({
      apiKey,
      model,
      payload,
      useQueryParam: preferQueryParam,
    });

    if (
      !result.response.ok &&
      result.response.status === 401 &&
      !preferQueryParam
    ) {
      result = await fetchGeminiEndpoint({
        apiKey,
        model,
        payload,
        useQueryParam: true,
      });
    }

    lastResult = result;
    if (
      result.response.ok ||
      (result.response.status !== 404 &&
        result.response.status !== 503 &&
        result.response.status !== 429)
    ) {
      return result;
    }
  }

  return lastResult!;
}
