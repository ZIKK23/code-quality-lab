import "server-only";
import { env } from "@/lib/env";

const API = "https://api.github.com";

function headers() {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${env.githubDispatchToken()}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

const NAME = /^[A-Za-z0-9_.-]{1,100}$/;

/** "https://github.com/owner/repo(.git)(/tree/branch)" → {owner, repo, ref?} */
export function parseRepoUrl(input: string): { owner: string; repo: string; ref?: string } | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;

  const [owner, rawRepo, kind, ...rest] = url.pathname.split("/").filter(Boolean);
  const repo = rawRepo?.replace(/\.git$/, "");
  if (!owner || !repo || !NAME.test(owner) || !NAME.test(repo)) return null;

  const ref = kind === "tree" && rest.length ? rest.join("/") : undefined;
  return { owner, repo, ref };
}

export type RepoTarget = {
  owner: string;
  repo: string;
  ref: string;
  commitSha: string;
};

export class RepoError extends Error {}

/** Memastikan repo ada, publik, dan mengambil commit terbaru dari branch. */
export async function resolveRepo(owner: string, repo: string, ref?: string): Promise<RepoTarget> {
  const repoRes = await fetch(`${API}/repos/${owner}/${repo}`, { headers: headers(), cache: "no-store" });
  if (repoRes.status === 404) {
    throw new RepoError("Repo tidak ditemukan. Pastikan link benar dan repo-nya publik.");
  }
  if (!repoRes.ok) throw new RepoError(`GitHub menolak permintaan (${repoRes.status}). Coba lagi sebentar.`);

  const info = (await repoRes.json()) as { private: boolean; default_branch: string; full_name: string };
  if (info.private) throw new RepoError("Repo masih privat. Ubah ke publik dulu supaya bisa di-scan.");

  const branch = ref?.trim() || info.default_branch;
  const commitRes = await fetch(
    `${API}/repos/${owner}/${repo}/commits/${encodeURIComponent(branch)}`,
    { headers: headers(), cache: "no-store" },
  );
  if (commitRes.status === 404 || commitRes.status === 422) {
    throw new RepoError(`Branch "${branch}" tidak ditemukan di repo ini.`);
  }
  if (!commitRes.ok) throw new RepoError(`Gagal membaca branch (${commitRes.status}).`);
  const commit = (await commitRes.json()) as { sha: string };

  const [canonicalOwner, canonicalRepo] = info.full_name.split("/");
  return { owner: canonicalOwner, repo: canonicalRepo, ref: branch, commitSha: commit.sha };
}

/** Menyuruh GitHub Actions menjalankan workflow scan.yml di repo scanner. */
export async function dispatchScan(scanId: string, target: RepoTarget) {
  const res = await fetch(
    `${API}/repos/${env.scannerRepo()}/actions/workflows/scan.yml/dispatches`,
    {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({
        ref: env.scannerRef(),
        inputs: {
          scan_id: scanId,
          repo: `${target.owner}/${target.repo}`,
          sha: target.commitSha,
        },
      }),
      cache: "no-store",
    },
  );
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Gagal menjalankan workflow scan (${res.status}): ${detail.slice(0, 300)}`);
  }
}
