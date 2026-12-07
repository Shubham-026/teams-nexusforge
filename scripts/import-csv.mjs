#!/usr/bin/env node

/**
 * CLI utility to import legacy CSV lead data directly into Supabase
 * without exposing any import UI on the dashboard.
 *
 * Usage:
 *   node scripts/import-csv.mjs <path-to-file.csv> [--dry-run] [--sql] [--table=outreach_leads|crm_leads]
 *
 * Examples:
 *   node scripts/import-csv.mjs ~/Downloads/nexusforge-leads.csv --dry-run
 *   node scripts/import-csv.mjs ~/Downloads/nexusforge-leads.csv
 *   node scripts/import-csv.mjs ~/Downloads/nexusforge-leads.csv --sql > import.sql
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function parseCsv(text) {
  const cleanText = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ""));
}

function sanitizeIndianPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length > 10 && digits.startsWith("91")) return digits.slice(-10);
  return digits.slice(0, 10);
}

function parseTimestamp(raw) {
  const val = String(raw || "").trim();
  if (!val) return null;

  // Handle "YYYY-MM-DD HH:MM:SS" from Outreach CSV exports cleanly
  const ymdHms = val.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)$/);
  if (ymdHms) {
    const isoCandidate = `${ymdHms[1]}T${ymdHms[2]}`;
    const d = new Date(isoCandidate);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }

  const parsed = new Date(val);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  return null;
}

function makeDeterministicId(prefix, parts) {
  const hash = crypto
    .createHash("sha1")
    .update(parts.map((p) => String(p || "").trim().toLowerCase()).join("|"))
    .digest("hex")
    .slice(0, 16);
  return `${prefix}_${hash}`;
}

function normalizeHeader(h) {
  return String(h || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function pick(record, keys) {
  for (const k of keys) {
    if (record[k] !== undefined && String(record[k]).trim() !== "") {
      return String(record[k]).trim();
    }
  }
  return "";
}

function mapRowToOutreachLead(record) {
  const businessName =
    pick(record, ["business_name", "company_name", "business", "name", "lead_name"]) ||
    "Unknown Business";
  const phone = sanitizeIndianPhone(
    pick(record, ["phone", "phone_number", "mobile", "whatsapp", "contact_number"])
  );
  const rawStatus = pick(record, ["status", "lead_status"]).toLowerCase();
  const status = rawStatus === "sent" ? "Sent" : "Pending";

  const createdAt =
    parseTimestamp(pick(record, ["created_date", "created_at", "date", "timestamp"])) ||
    new Date().toISOString();

  let sentAt = parseTimestamp(pick(record, ["sent_date", "sent_at"]));
  if (status === "Sent" && !sentAt) {
    sentAt = createdAt;
  }
  if (status !== "Sent") {
    sentAt = null;
  }

  const recommendedServiceRaw = pick(record, [
    "service_pitch",
    "recommended_service",
    "service",
  ]);
  const recommendedService = recommendedServiceRaw.toLowerCase().includes("whatsapp")
    ? "24/7 AI WhatsApp Receptionist"
    : "Website + GBP Setup";

  const detectedGap = pick(record, ["detected_gap", "gap", "notes", "insight"]);
  const toneRaw = pick(record, ["tone"]);
  const tone = toneRaw.toLowerCase().includes("hinglish")
    ? "Natural Hinglish"
    : "Short English";
  const message = pick(record, ["message", "pitch", "draft"]);
  const createdByName =
    pick(record, ["created_by", "created_by_name", "owner", "author"]) || "CSV Import";
  const explicitId = pick(record, ["id"]);

  const id =
    explicitId || makeDeterministicId("csv", [businessName, phone, createdAt]);

  return {
    id,
    business_name: businessName,
    phone,
    recommended_service: recommendedService,
    detected_gap: detectedGap,
    service_mode: recommendedServiceRaw || "Auto-Detect Best Pitch (Smart)",
    tone,
    message,
    status,
    created_by: null,
    created_by_name: createdByName,
    crm_lead_id: null,
    created_at: createdAt,
    sent_at: sentAt,
  };
}

function mapRowToCrmLead(record) {
  const companyName =
    pick(record, ["company_name", "business_name", "company", "business", "name"]) ||
    "Unknown Business";
  const contactPerson =
    pick(record, ["contact_person", "contact", "owner_name"]) || "Business Owner";
  const rawPhone = pick(record, ["phone", "phone_number", "mobile", "whatsapp"]);
  const cleanPhone = sanitizeIndianPhone(rawPhone);
  const formattedPhone = cleanPhone ? `+91 ${cleanPhone}` : rawPhone || null;
  const email =
    pick(record, ["email", "email_address"]) ||
    `import+${cleanPhone || "lead"}@pending.local`;

  const allowedStatuses = new Set([
    "new",
    "contacted",
    "proposal_sent",
    "negotiation",
    "won",
    "lost",
  ]);
  const rawStatus = pick(record, ["status"]).toLowerCase();
  const status = allowedStatuses.has(rawStatus)
    ? rawStatus
    : rawStatus === "sent"
    ? "contacted"
    : "new";

  const valueNum = Number(String(pick(record, ["value", "deal_value", "amount"]) || "0").replace(/[^0-9.]/g, "")) || 0;
  const notes = pick(record, ["notes", "detected_gap", "message"]) || null;
  const createdAt =
    parseTimestamp(pick(record, ["created_at", "created_date", "date"])) ||
    new Date().toISOString();

  return {
    company_name: companyName,
    contact_person: contactPerson,
    email,
    phone: formattedPhone,
    status,
    value: valueNum,
    assigned_to: null,
    notes,
    created_at: createdAt,
    updated_at: new Date().toISOString(),
  };
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return "null";
  if (typeof val === "number") return String(val);
  return `'${String(val).replace(/'/g, "''")}'`;
}

function generateOutreachSql(rows) {
  if (rows.length === 0) return "-- No rows to insert.\n";
  const cols = [
    "id",
    "business_name",
    "phone",
    "recommended_service",
    "detected_gap",
    "service_mode",
    "tone",
    "message",
    "status",
    "created_by",
    "created_by_name",
    "crm_lead_id",
    "created_at",
    "sent_at",
  ];
  const valuesSql = rows
    .map(
      (r) =>
        `  (${cols.map((c) => sqlLiteral(r[c])).join(", ")})`
    )
    .join(",\n");

  return [
    `insert into public.outreach_leads (${cols.join(", ")})`,
    "values",
    valuesSql,
    "on conflict (id) do nothing;",
    "",
  ].join("\n");
}

async function main() {
  loadEnvLocal();

  const args = process.argv.slice(2);
  const fileArg = args.find((a) => !a.startsWith("--"));
  const dryRun = args.includes("--dry-run");
  const emitSql = args.includes("--sql");
  const tableFlag = args.find((a) => a.startsWith("--table="));
  const targetTable = tableFlag ? tableFlag.split("=")[1] : "outreach_leads";

  if (!fileArg) {
    console.error(
      "Usage: node scripts/import-csv.mjs <path-to-file.csv> [--dry-run] [--sql] [--table=outreach_leads|crm_leads]"
    );
    process.exit(1);
  }

  if (targetTable !== "outreach_leads" && targetTable !== "crm_leads") {
    console.error(`Unsupported table "${targetTable}". Use outreach_leads or crm_leads.`);
    process.exit(1);
  }

  const resolvedPath = path.resolve(process.cwd(), fileArg);
  if (!fs.existsSync(resolvedPath)) {
    console.error(`CSV file not found: ${resolvedPath}`);
    process.exit(1);
  }

  const csvRaw = fs.readFileSync(resolvedPath, "utf8");
  const matrix = parseCsv(csvRaw);
  if (matrix.length < 2) {
    console.error("CSV must contain a header row and at least one data row.");
    process.exit(1);
  }

  const headers = matrix[0].map(normalizeHeader);
  const records = matrix.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] ?? "";
    });
    return obj;
  });

  const mapped =
    targetTable === "outreach_leads"
      ? records.map(mapRowToOutreachLead)
      : records.map(mapRowToCrmLead);

  if (emitSql) {
    if (targetTable !== "outreach_leads") {
      console.error("--sql output is currently supported for outreach_leads.");
      process.exit(1);
    }
    process.stdout.write(generateOutreachSql(mapped));
    return;
  }

  if (dryRun) {
    console.log(`[DRY RUN] Parsed ${mapped.length} row(s) for table "${targetTable}".`);
    console.log("Sample (first 3 rows):");
    console.log(JSON.stringify(mapped.slice(0, 3), null, 2));
    return;
  }

  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
  const supabaseKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in environment / .env.local."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false },
  });

  if (targetTable === "outreach_leads") {
    // Check existing records to avoid duplicating same (business_name, phone)
    const { data: existing, error: fetchErr } = await supabase
      .from("outreach_leads")
      .select("id, business_name, phone");

    if (fetchErr) {
      console.error("Failed reading outreach_leads from Supabase:", fetchErr.message);
      console.error(
        "Make sure you have run section G (public.outreach_leads) from supabase/schema.sql first."
      );
      process.exit(1);
    }

    const existingKeys = new Set(
      (existing || []).map(
        (r) =>
          `${String(r.business_name || "").trim().toLowerCase()}|${sanitizeIndianPhone(
            r.phone
          )}`
      )
    );
    const existingIds = new Set((existing || []).map((r) => r.id));

    const toInsert = [];
    let skipped = 0;

    for (const row of mapped) {
      const dedupeKey = `${row.business_name.trim().toLowerCase()}|${row.phone}`;
      if (existingIds.has(row.id) || (row.phone && existingKeys.has(dedupeKey))) {
        skipped++;
        continue;
      }
      existingKeys.add(dedupeKey);
      existingIds.add(row.id);
      toInsert.push(row);
    }

    if (toInsert.length === 0) {
      console.log(`All ${mapped.length} row(s) already exist in outreach_leads. Skipped ${skipped}.`);
      return;
    }

    const CHUNK = 100;
    let inserted = 0;
    for (let i = 0; i < toInsert.length; i += CHUNK) {
      const batch = toInsert.slice(i, i + CHUNK);
      const { error } = await supabase
        .from("outreach_leads")
        .upsert(batch, { onConflict: "id" });
      if (error) {
        console.error(`Insert failed on batch ${i / CHUNK + 1}:`, error.message);
        process.exit(1);
      }
      inserted += batch.length;
    }

    console.log(
      `Imported ${inserted} outreach lead(s) into Supabase (skipped ${skipped} duplicate(s)).`
    );
  } else {
    const CHUNK = 100;
    let inserted = 0;
    for (let i = 0; i < mapped.length; i += CHUNK) {
      const batch = mapped.slice(i, i + CHUNK);
      const { error } = await supabase.from("crm_leads").insert(batch);
      if (error) {
        console.error(`CRM insert failed on batch ${i / CHUNK + 1}:`, error.message);
        process.exit(1);
      }
      inserted += batch.length;
    }
    console.log(`Imported ${inserted} CRM lead(s) into Supabase.`);
  }
}

main().catch((err) => {
  console.error("Unexpected error:", err?.message || err);
  process.exit(1);
});
