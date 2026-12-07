import { createHmac, timingSafeEqual } from "node:crypto";

/** Bentuk JSON yang dikirim workflow GitHub Actions ke /api/scan-callback. */
export type ScanPayload =
  | { scan_id: string; status: "running"; run_url?: string }
  | { scan_id: string; status: "failed"; run_url?: string; error: string }
  | {
      scan_id: string;
      status: "done";
      run_url?: string;
      measures: {
        ncloc?: number;
        code_smells?: number;
        sqale_index?: number;
        sqale_rating?: string;
        duplicated_lines_density?: number;
        duplicated_blocks?: number;
      };
      issues: PayloadIssue[];
      issues_truncated: boolean;
      trivy: TrivySummary;
      git?: GitHistory | null;
    };

/** Hasil analisis riwayat git (change coupling). Kandidat, bukan vonis. */
export type GitHistory = {
  commits: number;
  skipped_large: number;
  coupling: { a: string; b: string; shared: number; degree: number }[];
  hotspots: { file: string; revisions: number; authors: number; partners: number }[];
};

/** Saring data riwayat git dari callback: tipe dan ukuran dibatasi. */
export function sanitizeGitHistory(value: unknown): GitHistory | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const int = (n: unknown) => (Number.isFinite(n) ? Math.max(0, Math.round(n as number)) : 0);
  const str = (s: unknown) => String(s ?? "").slice(0, 500);
  const list = (l: unknown) => (Array.isArray(l) ? l.slice(0, 20) : []) as Record<string, unknown>[];
  return {
    commits: int(v.commits),
    skipped_large: int(v.skipped_large),
    coupling: list(v.coupling).map((c) => ({ a: str(c.a), b: str(c.b), shared: int(c.shared), degree: int(c.degree) })),
    hotspots: list(v.hotspots).map((h) => ({
      file: str(h.file),
      revisions: int(h.revisions),
      authors: int(h.authors),
      partners: int(h.partners),
    })),
  };
}

export type PayloadIssue = {
  rule: string;
  severity: string | null;
  message: string;
  file: string;
  line: number | null;
  effort_minutes: number;
  fingerprint: string;
};

export type TrivyItem = {
  kind: "vuln" | "secret" | "misconfig";
  id: string;
  severity: string;
  title: string;
  target: string;
  pkg?: string;
  installed?: string;
  fixed?: string;
};

export type TrivySummary = {
  counts: Record<string, number>;
  items: TrivyItem[];
};

/** Membandingkan header X-Signature-256 ("sha256=<hex>") dengan HMAC body. */
export function verifySignature(body: string, header: string | null, secret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(body).digest();
  let given: Buffer;
  try {
    given = Buffer.from(header.slice("sha256=".length), "hex");
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isScanPayload(value: unknown): value is ScanPayload {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (typeof v.scan_id !== "string" || !UUID.test(v.scan_id)) return false;
  if (v.status === "running") return true;
  if (v.status === "failed") return typeof v.error === "string";
  if (v.status === "done") {
    return (
      typeof v.measures === "object" &&
      Array.isArray(v.issues) &&
      typeof v.trivy === "object" &&
      v.trivy !== null &&
      Array.isArray((v.trivy as TrivySummary).items)
    );
  }
  return false;
}
