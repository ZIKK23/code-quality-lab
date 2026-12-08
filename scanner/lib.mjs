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

// ---------------------------------------------------------------------------
// Analisis riwayat git (change coupling, gaya code-maat / Adam Tornhill).
// - File yang sering berubah BERSAMAAN → kandidat Shotgun Surgery.
// - File yang paling sering diubah, oleh banyak orang, bersama banyak file lain
//   → kandidat Divergent Change.
// Hasilnya kandidat untuk dicek manual, bukan vonis.

const SOURCE_FILE = /\.(php|js|jsx|mjs|cjs|ts|tsx|vue)$/i;
const IGNORED_PATH =
  /(^|\/)(vendor|node_modules|tests?|__tests__|dist|build|\.next|storage|public)\//i;
// Folder root Laravel (konfigurasi, bootstrap, migrasi/seeder/data), sama dengan SonarQube & analisis struktur.
const IGNORED_ROOT = /^(bootstrap|config|database)\//i;
const IGNORED_NAME = /(\.test\.|\.spec\.|Test\.php$|\.min\.js$|\.d\.ts$|\.config\.(js|mjs|cjs|ts)$)/i;

export const GIT_LIMITS = {
  maxCommits: 1000, // commit terbaru yang dibaca
  maxChangeset: 30, // commit yang menyentuh >30 file (format massal, init) diabaikan
  minShared: 3, // minimal berubah bersama 3 kali
  minDegree: 50, // minimal 50% dari rata-rata revisi kedua file
  minRevisions: 5, // hotspot: minimal 5 commit
  maxPairs: 15,
  maxHotspots: 10,
};

export function isAnalyzedSource(path) {
  return SOURCE_FILE.test(path) && !IGNORED_PATH.test(path) && !IGNORED_ROOT.test(path) && !IGNORED_NAME.test(path);
}

/**
 * logText: keluaran `git log --no-merges --name-only --format=@@@%aE`.
 * existing: Set path yang masih ada di commit yang di-scan (`git ls-files`).
 */
export function analyzeGitHistory(logText, existing, limits = GIT_LIMITS) {
  const commits = [];
  for (const block of String(logText).split("@@@").slice(1)) {
    const [author, ...lines] = block.split("\n");
    const files = [...new Set(lines.map((l) => l.trim()).filter((f) => f && existing.has(f) && isAnalyzedSource(f)))];
    if (files.length) commits.push({ author: author.trim().toLowerCase(), files });
  }

  const revisions = new Map();
  const authors = new Map();
  const partners = new Map();
  const shared = new Map();
  let skipped = 0;

  for (const { author, files } of commits) {
    if (files.length > limits.maxChangeset) {
      skipped += 1;
      continue;
    }
    for (const f of files) {
      revisions.set(f, (revisions.get(f) ?? 0) + 1);
      if (!authors.has(f)) authors.set(f, new Set());
      authors.get(f).add(author);
      if (!partners.has(f)) partners.set(f, new Set());
      for (const g of files) if (g !== f) partners.get(f).add(g);
    }
    const sorted = [...files].sort();
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const key = `${sorted[i]}\u0000${sorted[j]}`;
        shared.set(key, (shared.get(key) ?? 0) + 1);
      }
    }
  }

  const coupling = [];
  for (const [key, count] of shared) {
    if (count < limits.minShared) continue;
    const [a, b] = key.split("\u0000");
    const degree = Math.round((count / ((revisions.get(a) + revisions.get(b)) / 2)) * 100);
    if (degree >= limits.minDegree) coupling.push({ a, b, shared: count, degree });
  }
  coupling.sort((x, y) => y.shared - x.shared || y.degree - x.degree || x.a.localeCompare(y.a));

  const hotspots = [...revisions]
    .filter(([, n]) => n >= limits.minRevisions)
    .map(([file, n]) => ({ file, revisions: n, authors: authors.get(file).size, partners: partners.get(file).size }))
    .sort((x, y) => y.revisions - x.revisions || y.partners - x.partners || x.file.localeCompare(y.file));

  return {
    commits: commits.length - skipped,
    skipped_large: skipped,
    coupling: coupling.slice(0, limits.maxPairs),
    hotspots: hotspots.slice(0, limits.maxHotspots),
  };
}

// ---------------------------------------------------------------------------
// Kandidat smell dari analisis struktur PHP (scanner/php-smells, diadaptasi dari Code Smell
// Explorer). Dikirim sebagai issue biasa dengan rule "kandidat:<smell>", prioritas P1-P5, dan
// debt 0 menit: debt tetap angka SonarQube, kandidat hanya bahan untuk dicek manual.

export const CANDIDATE_PREFIX = "kandidat:";
const MAX_CANDIDATES = 500;

export function candidateIssues(result) {
  const list = Array.isArray(result?.findings) ? result.findings.slice(0, MAX_CANDIDATES) : [];
  return list
    .filter((f) => f && typeof f.smell === "string" && /^[a-z-]+$/.test(f.smell) && typeof f.file === "string")
    .map((f) => {
      const rule = `${CANDIDATE_PREFIX}${f.smell}`;
      const detail = Array.isArray(f.evidence) && f.evidence[0] && f.evidence[0] !== f.measure ? ` (${f.evidence[0]})` : "";
      const message = `${f.class ? `${f.class}: ` : ""}${f.measure ?? ""}${detail}`.slice(0, 500);
      const priority = Number.isInteger(f.priority) && f.priority >= 1 && f.priority <= 5 ? f.priority : 5;
      return {
        rule,
        severity: `P${priority}`,
        message,
        file: f.file,
        line: Number.isInteger(f.line) ? f.line : null,
        effort_minutes: 0,
        fingerprint: fingerprint(rule, f.file, message),
      };
    });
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
