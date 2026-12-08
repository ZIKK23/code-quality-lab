// Data contoh untuk melihat tampilan tanpa Supabase/GitHub (DEMO_MODE=1, hanya
// untuk development). Semua angka di sini sintetis, bukan hasil scan sungguhan.
import type { Profile } from "@/lib/auth";
import type { Finding, Scan } from "@/lib/scans";

export const isDemo = () => process.env.DEMO_MODE === "1" && process.env.NODE_ENV !== "production";

export const demoProfile: Profile = {
  id: "00000000-0000-4000-8000-000000000001",
  github_login: "asisten-demo",
  name: "Asisten Demo",
  avatar_url: null,
  role: "asisten",
};

type Seed = [rule: string, file: string, line: number, message: string, effort: number, severity: string];

const BEFORE: Seed[] = [
  ["php:S3776", "app/Http/Controllers/PeminjamanController.php", 42, "Refactor this function to reduce its Cognitive Complexity from 31 to the 15 allowed.", 21, "HIGH"],
  ["php:S138", "app/Http/Controllers/PeminjamanController.php", 42, "This function store has 148 lines, which is greater than the 150 lines authorized. Split it into smaller functions.", 20, "MEDIUM"],
  ["php:S107", "app/Services/DendaService.php", 18, "This function has 9 parameters, which is greater than the 7 authorized.", 20, "MEDIUM"],
  ["php:S1192", "app/Http/Controllers/BukuController.php", 27, "Define a constant instead of duplicating this literal \"Buku tidak ditemukan\" 5 times.", 10, "MEDIUM"],
  ["php:S1192", "app/Http/Controllers/AnggotaController.php", 33, "Define a constant instead of duplicating this literal \"Data berhasil disimpan\" 4 times.", 8, "MEDIUM"],
  ["php:S1172", "app/Services/LaporanService.php", 56, "Remove the unused function parameter \"$tahun\".", 5, "MEDIUM"],
  ["php:S1481", "app/Http/Controllers/PengembalianController.php", 71, "Remove this unused \"$tanggalKembali\" local variable.", 5, "LOW"],
  ["php:S1144", "app/Models/Anggota.php", 88, "Remove this unused private \"hitungPoin\" method.", 5, "MEDIUM"],
  ["php:S125", "app/Http/Controllers/BukuController.php", 112, "Remove this commented out code.", 5, "MEDIUM"],
  ["php:S125", "routes/web.php", 40, "Remove this commented out code.", 5, "MEDIUM"],
  ["php:S1448", "app/Http/Controllers/PeminjamanController.php", 12, "Class \"PeminjamanController\" has 24 methods, which is greater than the 20 authorized. Split it into smaller classes.", 30, "MEDIUM"],
  ["php:S1479", "app/Services/DendaService.php", 64, "Reduce the number of switch cases from 14 to at most 10.", 10, "MEDIUM"],
  ["php:S109", "app/Services/DendaService.php", 77, "Assign this magic number 2500 to a well-named constant, and use the constant instead.", 5, "LOW"],
  ["php:S1066", "app/Http/Controllers/AnggotaController.php", 58, "Merge this if statement with the enclosing one.", 5, "MEDIUM"],
  ["javascript:S3776", "resources/js/pencarian.js", 9, "Refactor this function to reduce its Cognitive Complexity from 22 to the 15 allowed.", 12, "HIGH"],
  ["javascript:S1481", "resources/js/pencarian.js", 15, "Remove the declaration of the unused 'hasilLama' variable.", 5, "LOW"],
  ["javascript:S1128", "resources/js/app.js", 3, "Remove this unused import of 'axios'.", 1, "LOW"],
  // Kandidat dari analisis struktur PHP (tanpa debt).
  ["kandidat:feature-envy", "app/Http/Controllers/LaporanController.php", 24, "LaporanController: 1 methods: worst ATFD 9 (rekap: ATFD 9, LAA 0.10)", 0, "P3"],
  ["kandidat:data-class", "app/Models/Denda.php", 9, "Denda: 6 accessor, 0 behaviour", 0, "P4"],
];

// Setelah refactor: beberapa smell hilang, satu smell baru muncul.
const FIXED = new Set([0, 1, 2, 3, 5, 6, 10]);
const NEW: Seed[] = [
  ["php:S1172", "app/Services/PeminjamanService.php", 31, "Remove the unused function parameter \"$petugas\".", 5, "MEDIUM"],
];

function toFinding(seed: Seed, index: number): Finding {
  const [rule, file, line, message, effort, severity] = seed;
  return {
    id: index + 1,
    rule,
    file,
    line,
    message,
    effort_minutes: effort,
    severity,
    fingerprint: `${rule}|${file}|${message.replace(/\d+/g, "#")}`,
  };
}

const before = BEFORE.map(toFinding);
const after = [...BEFORE.filter((_, i) => !FIXED.has(i)), ...NEW].map(toFinding);
const total = (items: Finding[]) => items.reduce((sum, f) => sum + f.effort_minutes, 0);

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

const base = {
  created_by: demoProfile.id,
  error: null,
  run_url: "https://github.com/",
  issues_truncated: false,
  started_at: null,
  finished_at: null,
  creator: { github_login: "rani-k3", name: "Rani (Kelompok 3)" },
};

export const demoScans: Scan[] = [
  {
    ...base,
    id: "11111111-1111-4111-8111-111111111111",
    repo_owner: "kelompok3",
    repo_name: "sistem-perpustakaan",
    ref: "main",
    commit_sha: "9c41e0d7a2b84f1e6d3c5b2a19f08e7d6c5b4a39",
    status: "running",
    ncloc: null,
    code_smells: null,
    debt_minutes: null,
    sqale_rating: null,
    duplicated_lines_density: null,
    duplicated_blocks: null,
    vuln_counts: null,
    trivy: null,
    created_at: hoursAgo(0.05),
  },
  {
    ...base,
    id: "22222222-2222-4222-8222-222222222222",
    repo_owner: "kelompok3",
    repo_name: "sistem-perpustakaan",
    ref: "refactor-smell",
    commit_sha: "4be2a91c07d35f86e1a2b3c4d5e6f708192a3b4c",
    status: "done",
    ncloc: 3412,
    code_smells: after.length,
    debt_minutes: total(after),
    sqale_rating: "A",
    duplicated_lines_density: 2.1,
    duplicated_blocks: 3,
    vuln_counts: { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 0, UNKNOWN: 0 },
    git_history: {
      commits: 86,
      skipped_large: 2,
      coupling: [
        { a: "app/Http/Controllers/PeminjamanController.php", b: "app/Models/Peminjaman.php", shared: 9, degree: 75 },
        { a: "app/Http/Controllers/PeminjamanController.php", b: "resources/views/peminjaman/index.blade.php", shared: 7, degree: 64 },
        { a: "app/Models/Buku.php", b: "app/Services/DendaService.php", shared: 5, degree: 56 },
      ],
      hotspots: [
        { file: "app/Http/Controllers/PeminjamanController.php", revisions: 14, authors: 4, partners: 11 },
        { file: "app/Models/Peminjaman.php", revisions: 10, authors: 3, partners: 6 },
        { file: "routes/web.php", revisions: 9, authors: 4, partners: 12 },
      ],
    },
    trivy: [
      { kind: "vuln", id: "CVE-2025-21617", severity: "HIGH", title: "guzzlehttp/guzzle: cookie domain bypass", target: "composer.lock", pkg: "guzzlehttp/guzzle", installed: "7.4.5", fixed: "7.5.0" },
      { kind: "vuln", id: "CVE-2024-4068", severity: "MEDIUM", title: "braces: unbounded memory allocation", target: "package-lock.json", pkg: "braces", installed: "3.0.2", fixed: "3.0.3" },
      { kind: "misconfig", id: "DS-0002", severity: "MEDIUM", title: "Image user should not be 'root'", target: "Dockerfile" },
    ],
    created_at: hoursAgo(2),
    finished_at: hoursAgo(1.93),
  },
  {
    ...base,
    id: "33333333-3333-4333-8333-333333333333",
    repo_owner: "kelompok3",
    repo_name: "sistem-perpustakaan",
    ref: "main",
    commit_sha: "e07f3d2c1b0a99887766554433221100ffeeddcc",
    status: "done",
    ncloc: 3389,
    code_smells: before.length,
    debt_minutes: total(before),
    sqale_rating: "A",
    duplicated_lines_density: 4.8,
    duplicated_blocks: 7,
    vuln_counts: { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 0, UNKNOWN: 0 },
    trivy: [
      { kind: "vuln", id: "CVE-2025-21617", severity: "HIGH", title: "guzzlehttp/guzzle: cookie domain bypass", target: "composer.lock", pkg: "guzzlehttp/guzzle", installed: "7.4.5", fixed: "7.5.0" },
      { kind: "vuln", id: "CVE-2024-4068", severity: "MEDIUM", title: "braces: unbounded memory allocation", target: "package-lock.json", pkg: "braces", installed: "3.0.2", fixed: "3.0.3" },
      { kind: "misconfig", id: "DS-0002", severity: "MEDIUM", title: "Image user should not be 'root'", target: "Dockerfile" },
    ],
    created_at: hoursAgo(26),
    finished_at: hoursAgo(25.9),
  },
  {
    ...base,
    id: "44444444-4444-4444-8444-444444444444",
    repo_owner: "kelompok5",
    repo_name: "kasir-umkm",
    ref: "main",
    commit_sha: "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678",
    status: "failed",
    error: "Branch \"main\" tidak bisa di-clone: repo diubah ke privat setelah scan dimulai.",
    ncloc: null,
    code_smells: null,
    debt_minutes: null,
    sqale_rating: null,
    duplicated_lines_density: null,
    duplicated_blocks: null,
    vuln_counts: null,
    trivy: null,
    created_at: hoursAgo(30),
    creator: { github_login: "bimo-k5", name: "Bimo" },
  },
];

export const demoFindings: Record<string, Finding[]> = {
  "22222222-2222-4222-8222-222222222222": after,
  "33333333-3333-4333-8333-333333333333": before,
};
