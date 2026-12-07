export type FindingLike = {
  rule: string;
  message: string;
  file: string;
  line: number | null;
  effort_minutes: number;
  fingerprint: string;
};

export type Comparison<T extends FindingLike> = {
  /** Ada di scan sebelumnya, tidak ada lagi sekarang. */
  removed: T[];
  /** Belum ada di scan sebelumnya. */
  added: T[];
  unchanged: number;
  debtRemoved: number;
  debtAdded: number;
};

/**
 * Membandingkan dua scan berdasarkan sidik jari temuan (rule + file + pesan
 * tanpa angka). Dihitung sebagai multiset: dua temuan identik di file yang
 * sama dihitung dua kali.
 */
export function compareFindings<T extends FindingLike>(previous: T[], current: T[]): Comparison<T> {
  const remaining = new Map<string, T[]>();
  for (const finding of current) {
    const list = remaining.get(finding.fingerprint) ?? [];
    list.push(finding);
    remaining.set(finding.fingerprint, list);
  }

  const removed: T[] = [];
  let unchanged = 0;
  for (const finding of previous) {
    const list = remaining.get(finding.fingerprint);
    if (list?.length) {
      list.pop();
      unchanged += 1;
    } else {
      removed.push(finding);
    }
  }

  const added = [...remaining.values()].flat();
  const sum = (items: T[]) => items.reduce((total, f) => total + f.effort_minutes, 0);
  return { removed, added, unchanged, debtRemoved: sum(removed), debtAdded: sum(added) };
}
