import { env } from "@/lib/env";
import { gitFindings } from "@/lib/git-findings";
import { isScanPayload, sanitizeGitHistory, verifySignature } from "@/lib/scan-payload";
import { createAdminClient } from "@/lib/supabase/server";
import { isFowlerSmell } from "@/lib/smells";

// Dipanggil oleh workflow GitHub Actions (bukan oleh browser).
// Keaslian dicek lewat tanda tangan HMAC dengan CALLBACK_SECRET.
export async function POST(request: Request) {
  const body = await request.text();
  if (!verifySignature(body, request.headers.get("x-signature-256"), env.callbackSecret())) {
    return Response.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  if (!isScanPayload(payload)) {
    return Response.json({ error: "invalid payload" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: scan } = await db.from("scans").select("id, status").eq("id", payload.scan_id).single();
  if (!scan) return Response.json({ error: "scan not found" }, { status: 404 });
  if (scan.status === "done" || scan.status === "failed") {
    return Response.json({ ok: true, ignored: "scan already finished" });
  }

  const now = new Date().toISOString();

  if (payload.status === "running") {
    await db
      .from("scans")
      .update({ status: "running", run_url: payload.run_url ?? null, started_at: now })
      .eq("id", scan.id);
    return Response.json({ ok: true });
  }

  if (payload.status === "failed") {
    await db
      .from("scans")
      .update({
        status: "failed",
        error: payload.error.slice(0, 1000),
        run_url: payload.run_url ?? null,
        finished_at: now,
      })
      .eq("id", scan.id);
    return Response.json({ ok: true });
  }

  // status === "done": simpan temuan per batch, lalu ringkasannya.
  await db.from("findings").delete().eq("scan_id", scan.id);
  const rows = payload.issues.map((issue) => ({
    scan_id: scan.id,
    rule: String(issue.rule).slice(0, 200),
    severity: issue.severity ? String(issue.severity).slice(0, 20) : null,
    message: String(issue.message).slice(0, 1000),
    file: String(issue.file).slice(0, 500),
    line: Number.isInteger(issue.line) ? issue.line : null,
    effort_minutes: Number.isFinite(issue.effort_minutes) ? Math.max(0, Math.round(issue.effort_minutes)) : 0,
    fingerprint: String(issue.fingerprint).slice(0, 64),
  }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from("findings").insert(rows.slice(i, i + 500));
    if (error) {
      await db
        .from("scans")
        .update({ status: "failed", error: `Gagal menyimpan temuan: ${error.message}`, finished_at: now })
        .eq("id", scan.id);
      return Response.json({ error: "failed to store findings" }, { status: 500 });
    }
  }

  const m = payload.measures;
  await db
    .from("scans")
    .update({
      status: "done",
      run_url: payload.run_url ?? null,
      ncloc: m.ncloc ?? null,
      code_smells: m.code_smells ?? rows.length,
      debt_minutes: m.sqale_index ?? null,
      sqale_rating: m.sqale_rating ?? null,
      duplicated_lines_density: m.duplicated_lines_density ?? null,
      duplicated_blocks: m.duplicated_blocks ?? null,
      issues_truncated: payload.issues_truncated,
      vuln_counts: payload.trivy.counts,
      trivy: payload.trivy.items.slice(0, 500),
      finished_at: now,
    })
    .eq("id", scan.id);

  // Disimpan terpisah: kalau kolom git_history/fowler_smells belum ada di database, hasil scan lain tetap
  // tersimpan.
  const git = sanitizeGitHistory(payload.git);
  if (git) {
    const { error } = await db.from("scans").update({ git_history: git }).eq("id", scan.id);
    if (error) console.error("git_history tidak tersimpan:", error.message);
  }
  // Jumlah yang tampil di daftar scan = jumlah di kategori halaman hasil (temuan "Di luar katalog" tidak).
  const fowlerSmells = rows.filter((r) => isFowlerSmell(r.rule)).length + gitFindings(git).length;
  {
    const { error } = await db.from("scans").update({ fowler_smells: fowlerSmells }).eq("id", scan.id);
    if (error) console.error("fowler_smells tidak tersimpan:", error.message);
  }

  return Response.json({ ok: true, stored: rows.length });
}
