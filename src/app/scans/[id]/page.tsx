import {
  ArrowLeft,
  Check,
  ChevronDown,
  ExternalLink,
  GitCommitHorizontal,
  Plus,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { TopBar } from "@/components/top-bar";
import { Card, SeverityTag, StatusChip, textLink } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { compareFindings } from "@/lib/compare";
import { formatDateTime, formatNumber, shortSha, timeAgo } from "@/lib/format";
import type { GitHistory } from "@/lib/scan-payload";
import { getFindings, getPreviousScan, getScan, isStale, type Finding, type Scan } from "@/lib/scans";
import { formatMinutes, isCandidate, MANUAL_SMELLS, OUTSIDE_CATALOG, smellForRule, type Smell, type SmellCategory } from "@/lib/smells";

export default async function ScanPage({ params }: PageProps<"/scans/[id]">) {
  const profile = await requireProfile();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const scan = await getScan(id);
  if (!scan) notFound();

  const stale = isStale(scan);
  const active = (scan.status === "queued" || scan.status === "running") && !stale;
  const findings = scan.status === "done" ? await getFindings(scan.id) : [];

  return (
    <>
      <TopBar profile={profile} />
      <main className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-8 sm:px-8 sm:py-10">
        <Link href="/" className={`${textLink} inline-flex w-fit items-center gap-1.5 rounded-lg`}>
          <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
          Semua scan
        </Link>

        <ScanHeader scan={scan} stale={stale} findings={findings} />

        {active && <ProgressCard scan={scan} />}
        {(scan.status === "failed" || stale) && <FailedCard scan={scan} stale={stale} />}
        {scan.status === "done" && <Results scan={scan} findings={findings} />}
      </main>
      {active && <AutoRefresh seconds={10} />}
    </>
  );
}

/** Pisahkan smell katalog Fowler dari temuan SonarQube lain (HTML, penamaan, dll.). */
function splitFindings(findings: Finding[]) {
  const sum = (list: Finding[]) => list.reduce((n, f) => n + f.effort_minutes, 0);
  const sonar = findings.filter((f) => !isCandidate(f.rule));
  const fowler = sonar.filter((f) => smellForRule(f.rule).category !== OUTSIDE_CATALOG);
  const other = sonar.filter((f) => smellForRule(f.rule).category === OUTSIDE_CATALOG);
  const candidates = findings.filter((f) => isCandidate(f.rule));
  return {
    fowlerCount: fowler.length,
    fowlerDebt: sum(fowler),
    otherCount: other.length,
    otherDebt: sum(other),
    candidateCount: candidates.length,
    // Jenis smell kandidat, yang paling sering dulu (untuk contoh di headline).
    candidateSmells: countBySmell(candidates).map(([name]) => name),
  };
}

function ScanHeader({ scan, stale, findings }: { scan: Scan; stale: boolean; findings: Finding[] }) {
  const repoUrl = `https://github.com/${scan.repo_owner}/${scan.repo_name}`;
  const done = scan.status === "done";
  const duplication =
    scan.duplicated_lines_density == null ? "–" : `${String(scan.duplicated_lines_density).replace(".", ",")}%`;

  return (
    <Card className="rise p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">
            {scan.repo_owner}/{scan.repo_name}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-soft">
            <GitCommitHorizontal aria-hidden className="size-5" strokeWidth={1.75} />
            <span>{scan.ref}</span>
            <span aria-hidden>·</span>
            <a className={`${textLink} font-mono`} href={`${repoUrl}/commit/${scan.commit_sha}`} target="_blank" rel="noreferrer">
              {shortSha(scan.commit_sha)}
            </a>
            <span aria-hidden>·</span>
            <span>
              di-scan oleh {scan.creator?.name ?? scan.creator?.github_login ?? "–"},{" "}
              <time dateTime={scan.created_at} title={formatDateTime(scan.created_at)}>
                {timeAgo(scan.created_at)}
              </time>
            </span>
          </p>
        </div>
        <StatusChip status={stale ? "stale" : scan.status} />
      </div>

      {done && (
        <div className="mt-7 border-t border-line/70 pt-6">
          <Headline scan={scan} findings={findings} />
          <p className="tnum mt-3 text-lg text-ink-soft">
            Rating maintainability <strong className="font-bold text-ink">{scan.sqale_rating ?? "–"}</strong> ·
            duplikasi <strong className="font-bold text-ink">{duplication}</strong> ·{" "}
            {formatNumber(scan.ncloc)} baris kode
          </p>
        </div>
      )}
    </Card>
  );
}

function Headline({ scan, findings }: { scan: Scan; findings: Finding[] }) {
  const big = "tnum max-w-[40ch] text-2xl leading-snug font-semibold tracking-tight text-balance sm:text-3xl";

  // Kalau temuan terpotong (>5.000), hitungan per jenis tidak lengkap: pakai total SonarQube saja.
  if (scan.issues_truncated) {
    return (
      <p className={big}>
        Commit ini punya <strong className="font-extrabold">{formatNumber(scan.code_smells)} temuan</strong> dengan
        technical debt <strong className="font-extrabold">{formatMinutes(scan.debt_minutes)}</strong>.
      </p>
    );
  }

  const { fowlerCount, fowlerDebt, otherCount, otherDebt, candidateCount, candidateSmells } = splitFindings(findings);
  const shown = candidateSmells.slice(0, 2).join(", ");
  const examples = candidateSmells.length > 2 ? `${shown}, dan lainnya` : candidateSmells.join(" dan ");
  return (
    <>
      <p className={big}>
        {fowlerCount ? (
          <>
            Commit ini punya <strong className="font-extrabold">{formatNumber(fowlerCount)} code smell Fowler</strong>{" "}
            dengan technical debt <strong className="font-extrabold">{formatMinutes(fowlerDebt)}</strong>.
          </>
        ) : (
          <>
            SonarQube <strong className="font-extrabold">tidak menemukan code smell Fowler</strong> di commit ini.
          </>
        )}
      </p>
      {otherCount > 0 && (
        <p className="tnum mt-3 text-lg">
          Ditambah <strong className="font-bold">{formatNumber(otherCount)} temuan di luar katalog</strong> (HTML,
          penamaan, dan sejenisnya) senilai {formatMinutes(otherDebt)}. Total debt SonarQube{" "}
          <strong className="font-bold">{formatMinutes(scan.debt_minutes)}</strong>.
        </p>
      )}
      {candidateCount > 0 && (
        <p className="tnum mt-3 text-lg">
          Analisis struktur PHP juga menemukan{" "}
          <strong className="font-bold">{formatNumber(candidateCount)} kandidat smell</strong> ({examples}) yang
          perlu dicek manual. Kandidat tidak dihitung ke debt.
        </p>
      )}
    </>
  );
}

const STEPS = ["Antre di GitHub Actions", "SonarQube & Trivy berjalan", "Hasil disimpan"];

function ProgressCard({ scan }: { scan: Scan }) {
  const current = scan.status === "queued" ? 0 : 1;
  return (
    <Card className="p-6 sm:p-8" aria-live="polite">
      <h2 className="text-xl font-bold tracking-tight">Scan sedang berjalan</h2>
      <p className="mt-1 max-w-[60ch] text-ink-soft">
        Biasanya 3–6 menit. Halaman ini memperbarui dirinya sendiri; kamu boleh menutupnya dan kembali nanti.
      </p>
      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {STEPS.map((step, i) => {
          const state = i < current ? "done" : i === current ? "now" : "next";
          return (
            <li
              key={step}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                state === "now" ? "border-wait/30 bg-wait-soft" : "border-line bg-ground/50"
              }`}
            >
              <span
                aria-hidden
                className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                  state === "done"
                    ? "bg-ok text-white"
                    : state === "now"
                      ? "bg-card text-wait"
                      : "bg-card text-ink-soft"
                }`}
              >
                {state === "done" ? <Check className="size-4" strokeWidth={2.5} /> : i + 1}
              </span>
              <span className={state === "next" ? "text-ink-soft" : "font-semibold"}>{step}</span>
            </li>
          );
        })}
      </ol>
      {scan.run_url && (
        <a href={scan.run_url} target="_blank" rel="noreferrer" className={`${textLink} mt-5 inline-flex items-center gap-1.5`}>
          Lihat log di GitHub Actions
          <ExternalLink aria-hidden className="size-4" strokeWidth={1.75} />
        </a>
      )}
    </Card>
  );
}

function FailedCard({ scan, stale }: { scan: Scan; stale: boolean }) {
  return (
    <Card className="border-bad/25 p-6 sm:p-8">
      <h2 className="text-xl font-bold tracking-tight text-bad">
        {stale ? "Scan tidak selesai dalam 45 menit" : "Scan gagal"}
      </h2>
      <p className="mt-2 max-w-[65ch]">
        {stale
          ? "GitHub Actions tidak mengirim hasil. Mungkin antrean penuh atau workflow berhenti."
          : (scan.error ?? "Penyebabnya tidak tercatat.")}
      </p>
      <p className="mt-3 max-w-[65ch] text-ink-soft">
        Pastikan repo publik dan branch-nya ada, lalu mulai scan baru dari halaman utama.
      </p>
      {scan.run_url && (
        <a href={scan.run_url} target="_blank" rel="noreferrer" className={`${textLink} mt-4 inline-flex items-center gap-1.5`}>
          Lihat log di GitHub Actions
          <ExternalLink aria-hidden className="size-4" strokeWidth={1.75} />
        </a>
      )}
    </Card>
  );
}

type SmellGroup = { smell: Smell; findings: Finding[]; debt: number };
type CategoryGroup = { category: SmellCategory; smells: SmellGroup[]; count: number; debt: number };

const CATEGORY_HINT: Record<SmellCategory, string> = {
  Bloaters: "Kode yang membengkak terlalu besar",
  "Object-Orientation Abusers": "Prinsip OOP dipakai kurang tepat",
  "Change Preventers": "Satu perubahan memaksa banyak perubahan lain",
  Dispensables: "Kode yang sebenarnya tidak diperlukan",
  Couplers: "Class terlalu saling bergantung",
  "Di luar katalog": "Temuan SonarQube yang bukan code smell Fowler",
};

function groupByCategory(findings: Finding[]): CategoryGroup[] {
  const categories = new Map<SmellCategory, Map<string, SmellGroup>>();
  for (const finding of findings) {
    const smell = smellForRule(finding.rule);
    const smells = categories.get(smell.category) ?? new Map<string, SmellGroup>();
    const group = smells.get(smell.name) ?? { smell, findings: [], debt: 0 };
    group.findings.push(finding);
    group.debt += finding.effort_minutes;
    smells.set(smell.name, group);
    categories.set(smell.category, smells);
  }

  const byDebt = <T extends { debt: number }>(a: T, b: T) => b.debt - a.debt;
  return [...categories.entries()]
    .map(([category, smells]) => {
      const list = [...smells.values()].sort(byDebt);
      return {
        category,
        smells: list,
        count: list.reduce((n, g) => n + g.findings.length, 0),
        debt: list.reduce((n, g) => n + g.debt, 0),
      };
    })
    .sort((a, b) => {
      if (a.category === OUTSIDE_CATALOG) return 1;
      if (b.category === OUTSIDE_CATALOG) return -1;
      return byDebt(a, b) || b.count - a.count;
    });
}

async function Results({ scan, findings }: { scan: Scan; findings: Finding[] }) {
  const previous = await getPreviousScan(scan);
  const previousFindings = previous ? await getFindings(previous.id) : [];
  const groups = groupByCategory(findings);
  const maxDebt = Math.max(1, ...groups.map((g) => g.debt));

  // Urutan sumber: kategori → perbandingan & keamanan → analisis manual, supaya di layar
  // sempit kartu perbandingan langsung muncul setelah daftar kategori.
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr]">
      <Card className="overflow-hidden lg:col-start-1 lg:row-start-1">
        <div className="px-6 pt-6 pb-2 sm:px-8">
          <h2 className="text-xl font-bold tracking-tight">Code smell per kategori</h2>
          <p className="mt-1 max-w-[62ch] text-ink-soft">
            Lima kategori katalog Fowler / refactoring.guru, diurutkan dari debt terbesar. Buka kategori untuk
            melihat jenis smell, file, dan barisnya. File test (folder <code>tests/</code>, <code>*.test.js</code>,
            <code>*Test.php</code>, dan sejenisnya) tidak dihitung.
          </p>
          {scan.issues_truncated && (
            <p className="mt-3 rounded-xl bg-wait-soft px-4 py-2.5 text-sm font-medium text-wait">
              Temuan terlalu banyak; yang ditampilkan hanya 5.000 pertama. Angka total di atas tetap lengkap.
            </p>
          )}
        </div>
        {groups.length ? (
          <ul className="mt-2 divide-y divide-line/70 border-t border-line/70">
            {groups.map((group) => (
              <CategoryRow key={group.category} group={group} maxDebt={maxDebt} />
            ))}
          </ul>
        ) : (
          <p className="px-6 pt-2 pb-8 text-ink-soft sm:px-8">SonarQube tidak menemukan code smell pada commit ini.</p>
        )}
      </Card>

      <div className="grid gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <ComparisonCard scan={scan} previous={previous} findings={findings} previousFindings={previousFindings} />
        <SecurityCard scan={scan} />
      </div>

      <div className="grid gap-6 lg:col-start-1 lg:row-start-2">
      <GitHistoryCard git={scan.git_history} />
      <ManualCard findings={findings} git={scan.git_history} />
      </div>
    </div>
  );
}

function SmellChips({ smells }: { smells: Smell[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {smells.map((smell) => (
        <li key={smell.name}>
          <a
            href={smell.url ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="inline-flex rounded-full border border-line px-3 py-1.5 text-sm font-medium text-sky-ink transition-colors hover:bg-sky-soft"
          >
            {smell.name}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Smell yang tidak bisa dipastikan SonarQube, dipisah menurut hasil scan ini: yang sudah punya kandidat
 * (analisis struktur PHP atau riwayat git) dan yang tidak terdeteksi otomatis sama sekali.
 */
function ManualCard({ findings, git }: { findings: Finding[]; git: Scan["git_history"] }) {
  const flagged = new Set(findings.filter((f) => isCandidate(f.rule)).map((f) => smellForRule(f.rule).name));
  if (git?.coupling.length) flagged.add("Shotgun Surgery");
  if (git?.hotspots.length) flagged.add("Divergent Change");
  const found = MANUAL_SMELLS.filter((s) => flagged.has(s.name));
  const rest = MANUAL_SMELLS.filter((s) => !flagged.has(s.name));

  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-lg font-bold tracking-tight">Perlu dicek manual</h2>
      <p className="mt-1 max-w-[62ch] text-ink-soft">
        SonarQube tidak bisa memastikan smell di bawah. Analisis struktur (khusus PHP) dan riwayat git hanya
        memberi kandidat dari metrik, jadi keputusan akhirnya tetap dari membaca kode.
      </p>
      {found.length > 0 && (
        <>
          <h3 className="mt-5 font-semibold">Ada kandidat di scan ini</h3>
          <p className="mt-0.5 text-sm text-ink-soft">Lihat file dan barisnya di kategori atau riwayat git di atas.</p>
          <SmellChips smells={found} />
        </>
      )}
      {rest.length > 0 && (
        <>
          <h3 className="mt-5 font-semibold">{found.length ? "Tidak terdeteksi otomatis" : "Belum ada kandidat"}</h3>
          <p className="mt-0.5 text-sm text-ink-soft">
            Bukan berarti bebas smell: analisis struktur hanya membaca kode PHP, dan ambang metriknya bisa
            melewatkan kasus kecil. Periksa sendiri.
          </p>
          <SmellChips smells={rest} />
        </>
      )}
    </Card>
  );
}

function CategoryRow({ group, maxDebt }: { group: CategoryGroup; maxDebt: number }) {
  return (
    <li>
      <details className="group/cat">
        <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 px-6 py-5 transition-colors hover:bg-ground/60 sm:px-8 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">
            <span className="block text-lg font-bold">{group.category}</span>
            <span className="block text-ink-soft">
              {CATEGORY_HINT[group.category]} · {group.smells.map((s) => s.smell.name).join(", ")}
            </span>
          </span>
          <span className="flex items-center gap-4">
            <span className="tnum text-right">
              <span className="block font-bold">{group.count} temuan</span>
              <span className="block text-ink-soft">{formatMinutes(group.debt)}</span>
            </span>
            <ChevronDown
              aria-hidden
              className="size-5 text-ink-soft transition-transform group-open/cat:rotate-180"
              strokeWidth={1.75}
            />
          </span>
          <span aria-hidden className="col-span-2 h-2.5 overflow-hidden rounded-full bg-surface">
            <span
              className="block h-full rounded-full bg-ink-soft/70"
              style={{ width: `${Math.max(3, (group.debt / maxDebt) * 100)}%` }}
            />
          </span>
        </summary>
        <div className="grid gap-6 bg-ground/50 px-6 pt-4 pb-6 sm:px-8">
          {group.smells.map(({ smell, findings, debt }) => (
            <section key={smell.name}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="font-bold">
                  {smell.name}{" "}
                  <span className="tnum font-normal text-ink-soft">
                    · {findings.length} temuan ·{" "}
                    {findings.every((f) => isCandidate(f.rule)) ? "kandidat, tanpa debt" : formatMinutes(debt)}
                  </span>{" "}
                  <RuleList findings={findings} />
                </h3>
                {smell.url && (
                  <a href={smell.url} target="_blank" rel="noreferrer" className={`${textLink} inline-flex items-center gap-1.5 text-sm`}>
                    Baca di refactoring.guru
                    <ExternalLink aria-hidden className="size-3.5" strokeWidth={1.75} />
                  </a>
                )}
              </div>
              <div className="mt-2.5 overflow-hidden rounded-2xl border border-line/80 bg-card">
                <ShowMore
                  items={findings}
                  limit={FINDING_PREVIEW}
                  noun="temuan"
                  listClassName="divide-y divide-line/70"
                  render={(f) => <FindingRow key={f.id} finding={f} />}
                />
              </div>
            </section>
          ))}
        </div>
      </details>
    </li>
  );
}

const FINDING_PREVIEW = 5;
const TRIVY_PREVIEW = 4;
const GIT_PREVIEW = 5;
const MIN_GIT_COMMITS = 10;

/** Dua segmen terakhir path ("Controllers/OrderController.php"), path lengkap di tooltip. */
function ShortPath({ path }: { path: string }) {
  return (
    <span title={path} className="block truncate font-mono text-sm text-ink">
      {path.split("/").slice(-2).join("/")}
    </span>
  );
}

function GitHistoryCard({ git }: { git: GitHistory | null | undefined }) {
  // undefined: kolom git_history belum ada di database (migrasi belum dijalankan).
  if (git === undefined) return null;

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight">Riwayat perubahan (git)</h2>
        <GitCommitHorizontal aria-hidden className="size-5 text-ink-soft" strokeWidth={1.75} />
      </div>

      {!git ? (
        <p className="mt-1 max-w-[62ch] text-ink-soft">
          Riwayat git belum dianalisis untuk scan ini. Scan ulang repo ini untuk melihatnya.
        </p>
      ) : git.commits < MIN_GIT_COMMITS ? (
        <p className="mt-1 max-w-[62ch] text-ink-soft">
          Baru ada {formatNumber(git.commits)} commit yang mengubah kode aplikasi. Butuh minimal {MIN_GIT_COMMITS}{" "}
          commit supaya pola perubahannya bisa dibaca.
        </p>
      ) : (
        <>
          <p className="mt-1 max-w-[62ch] text-ink-soft">
            Dari {formatNumber(git.commits)} commit terakhir (file test, vendor, dan migrasi tidak dihitung). Ini{" "}
            <strong className="font-semibold text-ink">kandidat</strong> untuk dicek di kode, bukan vonis.
          </p>

          <div className="mt-5 grid gap-6">
            <section>
              <h3 className="font-bold">Sering berubah bersamaan</h3>
              <p className="text-sm text-ink-soft">
                Kandidat{" "}
                <a className={textLink} href="https://refactoring.guru/smells/shotgun-surgery" target="_blank" rel="noreferrer">
                  Shotgun Surgery
                </a>
                : satu perubahan harus menyentuh beberapa file sekaligus.
              </p>
              {git.coupling.length ? (
                <div className="mt-3 overflow-hidden rounded-2xl border border-line/80">
                  <ShowMore
                    items={git.coupling}
                    limit={GIT_PREVIEW}
                    noun="pasangan"
                    listClassName="divide-y divide-line/70"
                    render={(pair) => (
                      <li key={`${pair.a}|${pair.b}`} className="px-4 py-3">
                        <ShortPath path={pair.a} />
                        <ShortPath path={pair.b} />
                        <p className="tnum mt-1 text-sm text-ink-soft">
                          Berubah bersama {formatNumber(pair.shared)}× · {pair.degree}% dari perubahan keduanya
                        </p>
                      </li>
                    )}
                  />
                </div>
              ) : (
                <p className="mt-3 text-sm text-ink-soft">Tidak ada pasangan file yang sering berubah bersamaan.</p>
              )}
            </section>

            <section>
              <h3 className="font-bold">Paling sering diubah</h3>
              <p className="text-sm text-ink-soft">
                Kandidat{" "}
                <a className={textLink} href="https://refactoring.guru/smells/divergent-change" target="_blank" rel="noreferrer">
                  Divergent Change
                </a>
                : satu file diubah untuk banyak alasan berbeda.
              </p>
              {git.hotspots.length ? (
                <div className="mt-3 overflow-hidden rounded-2xl border border-line/80">
                  <ShowMore
                    items={git.hotspots}
                    limit={GIT_PREVIEW}
                    noun="file"
                    listClassName="divide-y divide-line/70"
                    render={(spot) => (
                      <li key={spot.file} className="px-4 py-3">
                        <ShortPath path={spot.file} />
                        <p className="tnum mt-1 text-sm text-ink-soft">
                          {formatNumber(spot.revisions)} commit · {formatNumber(spot.authors)} orang · bersama{" "}
                          {formatNumber(spot.partners)} file lain
                        </p>
                      </li>
                    )}
                  />
                </div>
              ) : (
                <p className="mt-3 text-sm text-ink-soft">Belum ada file yang diubah lebih dari 4 kali.</p>
              )}
            </section>
          </div>
        </>
      )}
    </Card>
  );
}

/**
 * Tampilkan beberapa item pertama; sisanya dilipat di balik tombol supaya repo dengan
 * ratusan temuan tidak membuat halaman memanjang. Tanpa JavaScript (pakai <details>).
 */
function ShowMore<T>({
  items,
  limit,
  noun,
  render,
  listClassName = "",
}: {
  items: T[];
  limit: number;
  noun: string;
  render: (item: T, index: number) => React.ReactNode;
  listClassName?: string;
}) {
  const head = items.slice(0, limit);
  const rest = items.slice(limit);
  return (
    <>
      <ul className={listClassName}>{head.map((item, i) => render(item, i))}</ul>
      {rest.length > 0 && (
        <details className="group/more border-t border-line/70">
          <summary className="flex cursor-pointer list-none items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-sky-ink transition-colors hover:bg-sky-soft/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-ink [&::-webkit-details-marker]:hidden">
            <span className="tnum group-open/more:hidden">
              Tampilkan {rest.length} {noun} lainnya
            </span>
            <span className="hidden group-open/more:inline">Sembunyikan {rest.length} {noun}</span>
            <ChevronDown aria-hidden className="size-4 transition-transform group-open/more:rotate-180" strokeWidth={2} />
          </summary>
          <ul className={`border-t border-line/70 ${listClassName}`}>{rest.map((item, i) => render(item, limit + i))}</ul>
        </details>
      )}
    </>
  );
}

function FindingRow({ finding: f }: { finding: Finding }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 px-4 py-2.5">
      <div className="min-w-0">
        <p className="font-mono text-sm [overflow-wrap:anywhere]">
          {f.file}
          {f.line ? `:${f.line}` : ""}
        </p>
        <p className="mt-0.5 leading-snug">{f.message}</p>
      </div>
      <div className="flex flex-col items-end gap-1 pt-0.5 text-sm text-ink-soft">
        {f.severity && <SeverityTag severity={f.severity} />}
        <span className="tnum whitespace-nowrap">{isCandidate(f.rule) ? "kandidat" : formatMinutes(f.effort_minutes)}</span>
      </div>
    </li>
  );
}

/** Rule SonarQube untuk satu smell, cukup ditulis sekali di judulnya. */
function RuleList({ findings }: { findings: Finding[] }) {
  const rules = [...new Set(findings.map((f) => f.rule))];
  return (
    <span className="font-mono text-sm font-normal text-ink-soft" title={rules.join(", ")}>
      · {rules.length <= 2 ? rules.join(", ") : `${rules.length} rule`}
    </span>
  );
}

/** Jumlah per nama smell, urut terbanyak. Dipakai untuk meringkas smell hilang/baru. */
function countBySmell(findings: Finding[]) {
  const counts = new Map<string, number>();
  for (const f of findings) {
    const name = smellForRule(f.rule).name;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

function ChangeList({
  findings,
  kind,
}: {
  findings: Finding[];
  kind: "removed" | "added";
}) {
  const removed = kind === "removed";
  return (
    <>
      <ul className="mt-2 grid gap-1.5">
        {countBySmell(findings).map(([name, count]) => (
          <li key={name} className="flex items-center gap-2.5 text-sm">
            <span
              aria-hidden
              className={`grid size-5 shrink-0 place-items-center rounded-full ${removed ? "bg-ok text-white" : "bg-bad-soft text-bad"}`}
            >
              {removed ? <Check className="size-3.5" strokeWidth={3} /> : <Plus className="size-3.5" strokeWidth={3} />}
            </span>
            <span className={`min-w-0 flex-1 font-medium ${removed ? "text-ink-soft line-through decoration-ok/60" : ""}`}>
              {name}
            </span>
            <span className="tnum font-semibold">{count}</span>
          </li>
        ))}
      </ul>
      <details className="group/files mt-2">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md text-sm font-semibold text-sky-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-ink [&::-webkit-details-marker]:hidden">
          <span className="group-open/files:hidden">Lihat filenya</span>
          <span className="hidden group-open/files:inline">Tutup daftar file</span>
          <ChevronDown aria-hidden className="size-4 transition-transform group-open/files:rotate-180" strokeWidth={2} />
        </summary>
        <ul className="mt-2 grid max-h-72 gap-1.5 overflow-y-auto rounded-xl bg-ground/70 p-3">
          {findings.map((f) => (
            <li key={`${kind}-${f.id}`} className="min-w-0 text-sm">
              <span className="block text-ink-soft">{smellForRule(f.rule).name}</span>
              <FileName path={f.file} line={removed ? null : f.line} />
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

/**
 * Trivy sering memberi belasan versi perbaikan (semua cabang rilis). Ambil satu yang
 * paling dekat: versi terkecil di atas versi terpasang, utamakan major yang sama.
 */
function nearestFix(installed: string | undefined, fixed: string): string {
  const parse = (v: string) => v.replace(/^v/i, "").split(/[^0-9]+/).filter(Boolean).map(Number);
  const cmp = (a: number[], b: number[]) => {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const d = (a[i] ?? 0) - (b[i] ?? 0);
      if (d) return d;
    }
    return 0;
  };
  const options = fixed.split(",").map((v) => v.trim()).filter(Boolean);
  if (options.length <= 1 || !installed) return options[0] ?? fixed;
  const cur = parse(installed);
  const newer = options.filter((v) => cmp(parse(v), cur) > 0).sort((a, b) => cmp(parse(a), parse(b)));
  return newer.find((v) => parse(v)[0] === cur[0]) ?? newer[0] ?? options[0];
}

function TrivyRow({ item }: { item: NonNullable<Scan["trivy"]>[number] }) {
  return (
    <li className="px-3.5 py-3 text-sm">
      <p className="flex flex-wrap items-center gap-2">
        <SeverityTag severity={item.severity} />
        <span className="text-ink-soft">{KIND_NAME[item.kind]}</span>
      </p>
      <p className="mt-1 font-medium leading-snug">{item.title}</p>
      <p className="mt-0.5 text-ink">
        <span className="font-mono [overflow-wrap:anywhere]">
          {item.pkg ? `${item.pkg} ${item.installed}` : item.target}
        </span>
        {item.fixed && (
          <>
            {" → perbaiki ke "}
            <span className="font-mono" title={item.fixed}>
              {nearestFix(item.installed, item.fixed)}
            </span>
          </>
        )}
      </p>
    </li>
  );
}

function ComparisonCard({
  scan,
  previous,
  findings,
  previousFindings,
}: {
  scan: Scan;
  previous: Scan | null;
  findings: Finding[];
  previousFindings: Finding[];
}) {
  if (!previous) {
    return (
      <Card className="p-6">
        <h2 className="text-lg font-bold tracking-tight">Dibanding scan sebelumnya</h2>
        <p className="mt-2 text-ink-soft">
          Ini scan pertama untuk repo ini. Setelah smell diperbaiki dan di-push, scan lagi untuk melihat mana
          yang hilang dan berapa debt yang berkurang.
        </p>
      </Card>
    );
  }

  const cmp = compareFindings(previousFindings, findings);
  const before = previous.debt_minutes ?? 0;
  const after = scan.debt_minutes ?? 0;
  const max = Math.max(1, before, after);
  const delta = after - before;

  return (
    <Card className="p-6">
      <h2 className="text-lg font-bold tracking-tight">Dibanding scan sebelumnya</h2>
      <p className="mt-1 text-sm text-ink-soft">
        <Link href={`/scans/${previous.id}`} className={textLink}>
          {previous.ref} · <span className="font-mono">{shortSha(previous.commit_sha)}</span>
        </Link>{" "}
        ({timeAgo(previous.created_at)})
      </p>

      <div className="mt-5 grid gap-3">
        {(
          [
            ["Sebelum", before, "bg-ink/25"],
            ["Sekarang", after, "bg-ink/70"],
          ] as const
        ).map(([label, value, color]) => (
          <div key={label}>
            <div className="flex justify-between text-sm">
              <span className="text-ink-soft">{label}</span>
              <span className="tnum font-semibold">{formatMinutes(value)}</span>
            </div>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-surface">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className={`tnum mt-4 text-lg font-bold ${delta < 0 ? "text-ok" : delta > 0 ? "text-bad" : ""}`}>
        {delta < 0
          ? `Debt berkurang ${formatMinutes(-delta)}`
          : delta > 0
            ? `Debt bertambah ${formatMinutes(delta)}`
            : "Debt tidak berubah"}
      </p>

      <h3 className="mt-6 font-semibold">
        <span className="tnum">{cmp.removed.length}</span> smell hilang
      </h3>
      {cmp.removed.length ? (
        <ChangeList findings={cmp.removed} kind="removed" />
      ) : (
        <p className="mt-1 text-sm text-ink-soft">Belum ada smell yang hilang.</p>
      )}

      <h3 className="mt-5 font-semibold">
        <span className="tnum">{cmp.added.length}</span> smell baru
      </h3>
      {cmp.added.length ? (
        <ChangeList findings={cmp.added} kind="added" />
      ) : (
        <p className="mt-1 text-sm text-ink-soft">Tidak ada smell baru.</p>
      )}
    </Card>
  );
}

const SEVERITY_ORDER = ["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const;
const SEVERITY_NAME: Record<string, string> = { CRITICAL: "Kritis", HIGH: "Tinggi", MEDIUM: "Sedang", LOW: "Rendah" };
const KIND_NAME = { vuln: "Dependency", secret: "Secret", misconfig: "Konfigurasi" } as const;

function SecurityCard({ scan }: { scan: Scan }) {
  const items = scan.trivy ?? [];
  const counts = scan.vuln_counts ?? {};

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight">Keamanan (Trivy)</h2>
        <ShieldCheck aria-hidden className="size-5 text-ink-soft" strokeWidth={1.75} />
      </div>
      <dl className="mt-4 grid grid-cols-4 gap-2">
        {SEVERITY_ORDER.map((s) => (
          <div key={s} className="rounded-2xl bg-ground/70 px-2 py-2.5 text-center">
            <dd className={`tnum text-xl font-bold ${counts[s] && (s === "CRITICAL" || s === "HIGH") ? "text-bad" : ""}`}>
              {counts[s] ?? 0}
            </dd>
            <dt className="text-xs text-ink-soft">{SEVERITY_NAME[s]}</dt>
          </div>
        ))}
      </dl>
      {items.length ? (
        <div className="mt-4 overflow-hidden rounded-2xl border border-line/80">
          <ShowMore
            items={items}
            limit={TRIVY_PREVIEW}
            noun="temuan"
            listClassName="divide-y divide-line/70"
            render={(item, i) => <TrivyRow key={`${item.id}-${i}`} item={item} />}
          />
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-soft">
          {scan.vuln_counts ? "Tidak ada temuan keamanan pada commit ini." : "Data keamanan tidak tersedia untuk scan ini."}
        </p>
      )}
    </Card>
  );
}

/** Nama file saja (path lengkap di tooltip), supaya tidak terpotong di tengah kata. */
function FileName({ path, line }: { path: string; line: number | null }) {
  const name = path.split("/").pop() ?? path;
  return (
    <span title={path} className="block truncate font-mono text-sm text-ink">
      {name}
      {line ? `:${line}` : ""}
    </span>
  );
}
