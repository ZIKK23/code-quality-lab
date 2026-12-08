import { ChevronRight, FolderGit2 } from "lucide-react";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { ScanForm } from "@/components/scan-form";
import { TopBar } from "@/components/top-bar";
import { Card, StatusChip } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { formatNumber, shortSha, timeAgo } from "@/lib/format";
import { getRecentScans, isStale, type Scan } from "@/lib/scans";
import { formatMinutes } from "@/lib/smells";

export default async function Home() {
  const profile = await requireProfile();
  const scans = await getRecentScans();
  const anyActive = scans.some((s) => (s.status === "queued" || s.status === "running") && !isStale(s));

  return (
    <>
      <TopBar profile={profile} />
      <main className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-8 sm:px-8 sm:py-12">
        <Card className="rise p-6 sm:p-8">
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">Scan repo kelompok</h1>
          <p className="mt-2 mb-6 max-w-[60ch] text-lg text-ink-soft">
            Tempel link repo GitHub. Sistem akan mencari code smell, menghitung technical debt, dan
            memeriksa keamanan dependency, lalu menyimpan hasilnya per commit.
          </p>
          <ScanForm />
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-baseline justify-between gap-4 px-6 pt-6 pb-3 sm:px-8">
            <h2 className="text-xl font-bold tracking-tight">Scan terbaru</h2>
            <p className="text-sm text-ink-soft">{scans.length ? `${scans.length} terakhir` : ""}</p>
          </div>
          {scans.length ? (
            <ul className="divide-y divide-line/70">
              {scans.map((scan) => (
                <ScanRow key={scan.id} scan={scan} />
              ))}
            </ul>
          ) : (
            <div className="px-6 pb-10 pt-4 sm:px-8">
              <p className="max-w-[55ch] text-ink-soft">
                Belum ada scan. Mulai dari repo kelompok kamu di atas; hasilnya akan muncul di sini dan bisa
                dibuka oleh asisten saat asistensi.
              </p>
            </div>
          )}
        </Card>
      </main>
      {anyActive && <AutoRefresh seconds={15} />}
    </>
  );
}

function ScanRow({ scan }: { scan: Scan }) {
  const status = isStale(scan) ? "stale" : scan.status;
  const who = scan.creator?.name ?? scan.creator?.github_login ?? "–";
  return (
    <li>
      <Link
        href={`/scans/${scan.id}`}
        className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-6 py-4 transition-colors hover:bg-ground/60 sm:px-8 md:grid-cols-[auto_minmax(0,1fr)_7rem_6.5rem_7rem_auto]"
      >
        <span aria-hidden className="grid size-11 place-items-center rounded-2xl bg-surface text-ink-soft">
          <FolderGit2 className="size-5" strokeWidth={1.75} />
        </span>
        <span className="min-w-0">
          <span className="block font-semibold break-words md:truncate">
            {scan.repo_owner}/{scan.repo_name}
          </span>
          <span className="block text-sm text-ink-soft md:truncate">
            {scan.ref} · <span className="font-mono">{shortSha(scan.commit_sha)}</span> ·{" "}
            <span className="hidden md:inline">{who} · </span>
            {timeAgo(scan.created_at)}
          </span>
          <span className="tnum mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:hidden">
            <StatusChip status={status} />
            {scan.status === "done" && (
              <span className="font-semibold">
                {formatNumber(scan.fowler_smells ?? scan.code_smells)} smell · {formatMinutes(scan.debt_minutes)}
              </span>
            )}
          </span>
        </span>
        <span className="hidden md:block">
          <StatusChip status={status} />
        </span>
        <span className="tnum hidden text-right md:block">
          {scan.status === "done" ? (
            <>
              <span className="font-semibold">{formatNumber(scan.fowler_smells ?? scan.code_smells)}</span>
              <span className="block text-sm text-ink-soft">smell</span>
            </>
          ) : (
            <span className="text-ink-soft">–</span>
          )}
        </span>
        <span className="tnum hidden text-right md:block">
          {scan.status === "done" ? (
            <>
              <span className="font-semibold">{formatMinutes(scan.debt_minutes)}</span>
              <span className="block text-sm text-ink-soft">debt</span>
            </>
          ) : (
            <span className="text-ink-soft">–</span>
          )}
        </span>
        <span className="flex items-center gap-2">
          <ChevronRight
            aria-hidden
            className="size-5 text-ink-soft transition-transform group-hover:translate-x-0.5"
            strokeWidth={1.75}
          />
        </span>
      </Link>
    </li>
  );
}
