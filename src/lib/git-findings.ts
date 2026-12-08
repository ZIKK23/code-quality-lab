import { formatNumber } from "@/lib/format";
import type { GitHistory } from "@/lib/scan-payload";
import type { Finding } from "@/lib/scans";

/** Di bawah jumlah commit ini pola perubahannya belum bisa dibaca. */
export const MIN_GIT_COMMITS = 10;

/**
 * Kandidat dari riwayat git dijadikan baris temuan (rule "git:<smell>") supaya tampil di kategori yang sama
 * dengan hasil SonarQube dan analisis struktur. Tidak disimpan per temuan, jadi tidak ikut perbandingan.
 */
export function gitFindings(git: GitHistory | null | undefined): Finding[] {
  if (!git || git.commits < MIN_GIT_COMMITS) return [];
  const base = { severity: null, line: null, effort_minutes: 0 };
  const coupling = git.coupling.map((pair, i) => ({
    ...base,
    id: -1 - i,
    rule: "git:shotgun-surgery",
    file: pair.a,
    message: `Sering berubah bersama ${pair.b}: ${formatNumber(pair.shared)}× bersamaan, ${pair.degree}% dari perubahan keduanya`,
    fingerprint: `git|${pair.a}|${pair.b}`,
  }));
  const hotspots = git.hotspots.map((spot, i) => ({
    ...base,
    id: -10_001 - i,
    rule: "git:divergent-change",
    file: spot.file,
    message: `Diubah di ${formatNumber(spot.revisions)} commit oleh ${formatNumber(spot.authors)} orang, bersama ${formatNumber(spot.partners)} file lain`,
    fingerprint: `git|${spot.file}`,
  }));
  return [...coupling, ...hotspots];
}
