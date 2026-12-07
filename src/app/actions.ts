"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { isDemo } from "@/lib/demo";
import { dispatchScan, parseRepoUrl, RepoError, resolveRepo } from "@/lib/github";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const DAILY_LIMIT = 20;

export type ScanFormState = { error: string | null; repoUrl: string; branch: string };

export async function startScan(_prev: ScanFormState, formData: FormData): Promise<ScanFormState> {
  const profile = await requireProfile();
  const repoUrl = String(formData.get("repoUrl") ?? "");
  const branch = String(formData.get("branch") ?? "").trim();
  const fail = (error: string): ScanFormState => ({ error, repoUrl, branch });

  const parsed = parseRepoUrl(repoUrl);
  if (!parsed) return fail("Link harus berupa repo GitHub, contoh: https://github.com/kelompok3/sistem-perpustakaan");
  if (isDemo()) {
    return fail("Mode contoh: scan tidak benar-benar dijalankan. Isi env Supabase & GitHub untuk scan sungguhan.");
  }

  const db = createAdminClient();

  // Batasi penyalahgunaan: satu scan aktif per orang dan jatah harian.
  const { count: active } = await db
    .from("scans")
    .select("id", { count: "exact", head: true })
    .eq("created_by", profile.id)
    .in("status", ["queued", "running"])
    .gte("created_at", new Date(Date.now() - 30 * 60_000).toISOString());
  if (active) return fail("Scan kamu sebelumnya masih berjalan. Tunggu selesai dulu.");

  const { count: today } = await db
    .from("scans")
    .select("id", { count: "exact", head: true })
    .eq("created_by", profile.id)
    .gte("created_at", new Date(Date.now() - 24 * 3_600_000).toISOString());
  if ((today ?? 0) >= DAILY_LIMIT) return fail(`Batas ${DAILY_LIMIT} scan per hari sudah tercapai.`);

  let target;
  try {
    target = await resolveRepo(parsed.owner, parsed.repo, branch || parsed.ref);
  } catch (error) {
    if (error instanceof RepoError) return fail(error.message);
    throw error;
  }

  const { data: scan, error: insertError } = await db
    .from("scans")
    .insert({
      created_by: profile.id,
      repo_owner: target.owner,
      repo_name: target.repo,
      ref: target.ref,
      commit_sha: target.commitSha,
    })
    .select("id")
    .single();
  if (insertError || !scan) return fail("Gagal menyimpan scan. Coba lagi.");

  try {
    await dispatchScan(scan.id, target);
  } catch (error) {
    await db
      .from("scans")
      .update({ status: "failed", error: (error as Error).message, finished_at: new Date().toISOString() })
      .eq("id", scan.id);
    return fail("Gagal menghubungi GitHub Actions. Hubungi asisten.");
  }

  redirect(`/scans/${scan.id}`);
}

export async function signInWithGitHub() {
  if (isDemo()) redirect("/");
  const supabase = await createClient();
  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function signOut() {
  if (isDemo()) redirect("/");
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
