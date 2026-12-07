// Fungsi murni untuk mengolah hasil SonarQube & Trivy. Dites di lib.test.mjs.
import { createHash, createHmac } from "node:crypto";

export const MAX_ISSUES = 5000;

/** "1d 2h 30min" → menit. Satu hari SonarQube = 8 jam kerja. */
export function effortToMinutes(effort) {
  if (!effort) return 0;
  let total = 0;
  for (const [, value, unit] of String(effort).matchAll(/(\d+)\s*(d|h|min)/g)) {
    const n = Number(value);
    total += unit === "d" ? n * 8 * 60 : unit === "h" ? n * 60 : n;
  }
  return total;
}

/**
 * Sidik jari temuan untuk membandingkan scan sebelum vs sesudah.
 * Nomor baris tidak dipakai (bergeser saat refactor) dan angka di pesan
 * dinormalkan ("complexity from 20 to 15" → "complexity from # to #").
 */
export function fingerprint(rule, file, message) {
  const normalized = String(message).replace(/\d+/g, "#").trim();
  return createHash("sha1").update(`${rule}|${file}|${normalized}`).digest("hex");
}

/** Komponen SonarQube "scan:app/Models/User.php" → "app/Models/User.php". */
export function componentToFile(component, projectKey) {
  const prefix = `${projectKey}:`;
  return component.startsWith(prefix) ? component.slice(prefix.length) : component;
}

function issueSeverity(issue) {
  // Utamakan impact maintainability; rule HTML/aksesibilitas kadang hanya punya impact lain.
  const maintainability = issue.impacts?.find((i) => i.softwareQuality === "MAINTAINABILITY");
  return maintainability?.severity ?? issue.impacts?.[0]?.severity ?? issue.severity ?? null;
}

export function compactIssues(rawIssues, projectKey) {
  const issues = rawIssues.slice(0, MAX_ISSUES).map((issue) => {
    const file = componentToFile(issue.component, projectKey);
    return {
      rule: issue.rule,
      severity: issueSeverity(issue),
      message: issue.message,
      file,
      line: Number.isInteger(issue.line) ? issue.line : null,
      effort_minutes: effortToMinutes(issue.effort ?? issue.debt),
      fingerprint: fingerprint(issue.rule, file, issue.message),
    };
  });
  return { issues, truncated: rawIssues.length > MAX_ISSUES };
}

const NUMERIC = new Set(["ncloc", "code_smells", "sqale_index", "duplicated_lines_density", "duplicated_blocks"]);
const RATINGS = ["A", "B", "C", "D", "E"];

export function compactMeasures(measuresResponse) {
  const out = {};
  for (const { metric, value } of measuresResponse?.component?.measures ?? []) {
    if (metric === "sqale_rating") {
      out.sqale_rating = RATINGS[Math.round(Number(value)) - 1] ?? null;
    } else if (NUMERIC.has(metric)) {
      out[metric] = Number(value);
    }
  }
  return out;
}

const SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"];

export function compactTrivy(report) {
  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  const items = [];

  for (const result of report?.Results ?? []) {
    const target = result.Target;
    for (const v of result.Vulnerabilities ?? []) {
      items.push({
        kind: "vuln",
        id: v.VulnerabilityID,
        severity: v.Severity,
        title: v.Title ?? v.VulnerabilityID,
        target,
        pkg: v.PkgName,
        installed: v.InstalledVersion,
        fixed: v.FixedVersion || undefined,
      });
    }
    for (const s of result.Secrets ?? []) {
      items.push({ kind: "secret", id: s.RuleID, severity: s.Severity, title: s.Title, target });
    }
    for (const m of result.Misconfigurations ?? []) {
      if (m.Status && m.Status !== "FAIL") continue;
      items.push({ kind: "misconfig", id: m.ID, severity: m.Severity, title: m.Title, target });
    }
  }

  for (const item of items) {
    const key = SEVERITIES.includes(item.severity) ? item.severity : "UNKNOWN";
    counts[key] += 1;
  }
  const rank = (s) => SEVERITIES.indexOf(SEVERITIES.includes(s) ? s : "UNKNOWN");
  items.sort((a, b) => rank(a.severity) - rank(b.severity));
  return { counts, items: items.slice(0, 500) };
}

export function sign(body, secret) {
  return `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
}

/** Kirim hasil ke web app (dengan tanda tangan HMAC), coba ulang 3x. */
export async function sendCallback(payload) {
  const url = process.env.CALLBACK_URL;
  const secret = process.env.CALLBACK_SECRET;
  if (!url || !secret) throw new Error("CALLBACK_URL / CALLBACK_SECRET belum diisi");

  const body = JSON.stringify(payload);
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Signature-256": sign(body, secret) },
        body,
      });
      if (res.ok) return;
      lastError = new Error(`callback ${res.status}`);
      if (res.status < 500) break;
    } catch (error) {
      lastError = error;
    }
    await new Promise((r) => setTimeout(r, attempt * 3000));
  }
  throw lastError;
}
