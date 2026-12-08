import "server-only";
import { demoFindings, demoScans, isDemo } from "@/lib/demo";
import type { GitHistory } from "@/lib/scan-payload";
import { createClient } from "@/lib/supabase/server";

export type ScanStatus = "queued" | "running" | "done" | "failed";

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

export type Scan = {
  id: string;
  created_by: string;
  repo_owner: string;
  repo_name: string;
  ref: string;
  commit_sha: string;
  status: ScanStatus;
  error: string | null;
  run_url: string | null;
  ncloc: number | null;
  code_smells: number | null;
  /** Smell katalog Fowler: SonarQube + kandidat struktur PHP + kandidat riwayat git. */
  fowler_smells?: number | null;
  debt_minutes: number | null;
  sqale_rating: string | null;
  duplicated_lines_density: number | null;
  duplicated_blocks: number | null;
  issues_truncated: boolean;
  vuln_counts: Record<string, number> | null;
  trivy: TrivyItem[] | null;
  /** Kolom baru; undefined kalau migrasi belum dijalankan. */
  git_history?: GitHistory | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  creator?: { github_login: string | null; name: string | null } | null;
};

export type Finding = {
  id: number;
  rule: string;
  severity: string | null;
  message: string;
  file: string;
  line: number | null;
  effort_minutes: number;
  fingerprint: string;
};

const SCAN_COLUMNS = "*, creator:profiles!scans_created_by_fkey(github_login, name)";

/** Scan yang belum selesai lebih dari 45 menit dianggap macet. */
export function isStale(scan: Scan): boolean {
  if (scan.status !== "queued" && scan.status !== "running") return false;
  return Date.now() - new Date(scan.created_at).getTime() > 45 * 60_000;
}

export async function getRecentScans(limit = 30): Promise<Scan[]> {
  if (isDemo()) return demoScans.slice(0, limit);
  const supabase = await createClient();
  const { data } = await supabase
    .from("scans")
    .select(SCAN_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as Scan[] | null) ?? [];
}

export async function getScan(id: string): Promise<Scan | null> {
  if (isDemo()) return demoScans.find((s) => s.id === id) ?? null;
  const supabase = await createClient();
  const { data } = await supabase.from("scans").select(SCAN_COLUMNS).eq("id", id).maybeSingle();
  return (data as Scan | null) ?? null;
}

export async function getFindings(scanId: string): Promise<Finding[]> {
  if (isDemo()) return demoFindings[scanId] ?? [];
  const supabase = await createClient();
  const all: Finding[] = [];
  // Supabase membatasi 1000 baris per permintaan.
  for (let from = 0; from < 10_000; from += 1000) {
    const { data } = await supabase
      .from("findings")
      .select("id, rule, severity, message, file, line, effort_minutes, fingerprint")
      .eq("scan_id", scanId)
      .order("effort_minutes", { ascending: false })
      .range(from, from + 999);
    if (!data?.length) break;
    all.push(...(data as Finding[]));
    if (data.length < 1000) break;
  }
  return all;
}

/** Scan selesai terakhir untuk repo yang sama, sebelum scan ini. */
export async function getPreviousScan(scan: Scan): Promise<Scan | null> {
  if (isDemo()) {
    return (
      demoScans.find(
        (s) =>
          s.status === "done" &&
          s.repo_owner === scan.repo_owner &&
          s.repo_name === scan.repo_name &&
          s.created_at < scan.created_at,
      ) ?? null
    );
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("scans")
    .select(SCAN_COLUMNS)
    .eq("repo_owner", scan.repo_owner)
    .eq("repo_name", scan.repo_name)
    .eq("status", "done")
    .lt("created_at", scan.created_at)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Scan | null) ?? null;
}
