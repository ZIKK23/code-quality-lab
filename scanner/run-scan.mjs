// Dijalankan di GitHub Actions: node run-scan.mjs <folder-repo-target>
// SonarQube sudah berjalan sebagai service container di localhost:9000.
// Hasil scan TIDAK dicetak ke log (repo scanner publik), hanya dikirim ke callback.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeGitHistory, candidateIssues, compactIssues, compactMeasures, compactTrivy, GIT_LIMITS, sendCallback } from "./lib.mjs";

const SONAR = "http://localhost:9000";
const PROJECT = "scan";
const SCANNER_IMAGE = "sonarsource/sonar-scanner-cli:11";
// Trivy 0.77.0 (rilis resmi, immutable, 1 Des 2026), dikunci pakai digest supaya tag yang
// ditimpa tidak ikut terpakai. Versi 0.69.4-0.69.6 dan tag trivy-action sempat dibajak (Maret 2026).
const TRIVY_IMAGE =
  "aquasec/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36";

const EXCLUSIONS = [
  "**/vendor/**",
  "**/node_modules/**",
  "**/public/build/**",
  "**/public/vendor/**",
  "**/storage/**",
  "**/bootstrap/cache/**",
  "**/dist/**",
  "**/build/**",
  "**/.next/**",
  "**/*.min.js",
  "**/*.min.css",
  "**/.sonar-home/**",
  "**/.scannerwork/**",
  // Kode test tidak dihitung: tugasnya merefaktor kode aplikasi, bukan test.
  "**/tests/**",
  "**/test/**",
  "**/__tests__/**",
  "**/*.test.*",
  "**/*.spec.*",
  "**/*Test.php",
].join(",");

// Proyek Laravel: konfigurasi, bootstrap, dan isi folder database (migrasi, seeder, data demo) sebagian
// besar bawaan framework atau data, bukan kode tulisan kelompok. Sama dengan analisis struktur PHP.
const LARAVEL_EXCLUSIONS = ["config/**", "bootstrap/**", "database/**"];

function exclusions() {
  return existsSync(join(target, "artisan")) ? `${EXCLUSIONS},${LARAVEL_EXCLUSIONS.join(",")}` : EXCLUSIONS;
}

const target = process.argv[2];
const scanId = process.env.SCAN_ID;
const runUrl = process.env.RUN_URL;

const log = (msg) => console.log(`[scan] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let auth = "Basic " + Buffer.from("admin:admin").toString("base64");

async function sonar(path, init = {}) {
  const res = await fetch(`${SONAR}${path}`, { ...init, headers: { Authorization: auth, ...init.headers } });
  return res;
}

async function sonarJson(path) {
  const res = await sonar(path);
  if (!res.ok) throw new Error(`SonarQube ${path.split("?")[0]} → ${res.status}`);
  return res.json();
}

async function waitForSonar() {
  for (let i = 0; i < 90; i++) {
    try {
      const res = await fetch(`${SONAR}/api/system/status`);
      if (res.ok && (await res.json()).status === "UP") return;
    } catch {
      // belum siap
    }
    await sleep(4000);
  }
  throw new Error("SonarQube tidak siap dalam 6 menit");
}

async function createToken() {
  // Ganti password default (beberapa versi menolak API dengan password default).
  const password = `Cq!${randomBytes(12).toString("hex")}Aa1`;
  const form = (data) => ({
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(data),
  });
  const changed = await sonar(
    "/api/users/change_password",
    form({ login: "admin", previousPassword: "admin", password }),
  );
  if (changed.ok) auth = "Basic " + Buffer.from(`admin:${password}`).toString("base64");

  const res = await sonar("/api/user_tokens/generate", form({ name: `ci-${Date.now()}` }));
  if (!res.ok) throw new Error(`Gagal membuat token SonarQube (${res.status})`);
  const { token } = await res.json();
  auth = "Basic " + Buffer.from(`${token}:`).toString("base64");
  return token;
}

// SonarQube baru memakai profil "Sonar way core" (aturan minimal) sebagai default di instalasi
// baru, sehingga hampir tidak ada code smell yang terdeteksi. Pakai profil terlengkap per bahasa.
const PREFERRED_PROFILE = "Sonar way comprehensive";

async function applyComprehensiveProfiles() {
  const { profiles } = await sonarJson("/api/qualityprofiles/search");
  const targets = profiles.filter((p) => p.name === PREFERRED_PROFILE && !p.isDefault);
  for (const profile of targets) {
    const res = await sonar(
      `/api/qualityprofiles/set_default?language=${encodeURIComponent(profile.language)}&qualityProfile=${encodeURIComponent(profile.name)}`,
      { method: "POST" },
    );
    if (!res.ok) throw new Error(`Gagal memakai profil ${PREFERRED_PROFILE} untuk ${profile.language} (${res.status})`);
  }
  log(`profil aturan: ${PREFERRED_PROFILE} (${targets.length} bahasa)`);
}

// Pesan error execFileSync memuat perintah lengkap (termasuk token): jangan diteruskan.
function run(label, args, options) {
  try {
    return execFileSync("docker", args, options);
  } catch (error) {
    const code = error.status ?? error.signal ?? "?";
    throw new Error(`${label} gagal (kode ${code}). Detail ada di log GitHub Actions.`);
  }
}

function runScanner(token) {
  // File konfigurasi milik repo mahasiswa tidak dipakai: semua setting dari sini.
  rmSync(join(target, "sonar-project.properties"), { force: true });

  const uid = execFileSync("id", ["-u"]).toString().trim();
  const gid = execFileSync("id", ["-g"]).toString().trim();
  run(
    "sonar-scanner",
    [
      "run", "--rm", "--network", "host", "--user", `${uid}:${gid}`,
      "-e", `SONAR_HOST_URL=${SONAR}`,
      "-e", `SONAR_TOKEN=${token}`,
      "-e", "SONAR_USER_HOME=/usr/src/.sonar-home",
      "-v", `${target}:/usr/src`,
      SCANNER_IMAGE,
      `-Dsonar.projectKey=${PROJECT}`,
      "-Dsonar.sources=.",
      `-Dsonar.exclusions=${exclusions()}`,
      "-Dsonar.working.directory=/usr/src/.scannerwork",
      "-Dsonar.scm.disabled=true",
      "-Dsonar.qualitygate.wait=false",
    ],
    { stdio: ["ignore", "ignore", "inherit"], timeout: 15 * 60_000 },
  );
}

async function waitForAnalysis() {
  const reportFile = join(target, ".scannerwork", "report-task.txt");
  if (!existsSync(reportFile)) throw new Error("sonar-scanner tidak menghasilkan report-task.txt");
  const taskId = /ceTaskId=(.+)/.exec(readFileSync(reportFile, "utf8"))?.[1]?.trim();
  if (!taskId) throw new Error("ceTaskId tidak ditemukan");

  for (let i = 0; i < 150; i++) {
    const { task } = await sonarJson(`/api/ce/task?id=${encodeURIComponent(taskId)}`);
    if (task.status === "SUCCESS") return;
    if (task.status === "FAILED" || task.status === "CANCELED") {
      throw new Error(`Analisis SonarQube ${task.status}: ${task.errorMessage ?? ""}`);
    }
    await sleep(4000);
  }
  throw new Error("Analisis SonarQube terlalu lama");
}

async function fetchIssues() {
  // `types=CODE_SMELL` sudah deprecated di SonarQube baru; kalau ditolak,
  // pakai filter Clean Code taxonomy (MAINTAINABILITY) yang setara.
  const filters = ["types=CODE_SMELL", "impactSoftwareQualities=MAINTAINABILITY"];
  for (const filter of filters) {
    const all = [];
    let ok = true;
    for (let page = 1; page <= 20; page++) {
      const res = await sonar(
        `/api/issues/search?componentKeys=${PROJECT}&${filter}&resolved=false&ps=500&p=${page}`,
      );
      if (!res.ok) {
        ok = false;
        break;
      }
      const data = await res.json();
      all.push(...data.issues);
      const total = data.paging?.total ?? data.total ?? 0;
      if (page * 500 >= total) break;
    }
    if (ok) return all;
  }
  throw new Error("Gagal mengambil daftar issue dari SonarQube");
}

function runTrivy() {
  const cache = join(homedir(), ".cache", "trivy");
  const output = run(
    "Trivy",
    [
      "run", "--rm",
      "-v", `${target}:/src:ro`,
      "-v", `${cache}:/root/.cache/trivy`,
      TRIVY_IMAGE,
      "fs", "--quiet", "--format", "json",
      "--scanners", "vuln,secret,misconfig",
      "--skip-dirs", "/src/vendor,/src/node_modules,/src/.scannerwork,/src/.sonar-home",
      "/src",
    ],
    { maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"], timeout: 10 * 60_000 },
  );
  return JSON.parse(output.toString() || "{}");
}

function runGitHistory() {
  // Riwayat diambil sampai commit yang di-scan saja (HEAD = SHA target).
  const git = (args) =>
    execFileSync("git", ["-C", target, ...args], { maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }).toString();
  try {
    const existing = new Set(git(["ls-files"]).split("\n").filter(Boolean));
    const log = git(["log", "--no-merges", "--name-only", "--format=@@@%aE", `-n${GIT_LIMITS.maxCommits}`]);
    return analyzeGitHistory(log, existing);
  } catch {
    return null; // riwayat tidak tersedia: scan tetap lanjut
  }
}

// Kandidat smell dari struktur kode PHP (Feature Envy, Data Clumps, dll.). Kalau gagal atau repo
// tidak punya PHP, scan tetap lanjut tanpa kandidat.
function runPhpSmells() {
  const script = fileURLToPath(new URL("./php-smells/run.py", import.meta.url));
  try {
    const output = execFileSync("python3", ["-I", "-B", script, target], {
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5 * 60_000,
    });
    return candidateIssues(JSON.parse(output.toString() || "{}"));
  } catch {
    return [];
  }
}

async function main() {
  if (!target || !scanId) throw new Error("Pemakaian: SCAN_ID=... node run-scan.mjs <folder>");

  await sendCallback({ scan_id: scanId, status: "running", run_url: runUrl });

  log("menunggu SonarQube siap…");
  await waitForSonar();
  const token = await createToken();
  await applyComprehensiveProfiles();

  log("menjalankan sonar-scanner…");
  runScanner(token);
  await waitForAnalysis();

  log("mengambil hasil SonarQube…");
  const measures = compactMeasures(
    await sonarJson(
      `/api/measures/component?component=${PROJECT}&metricKeys=ncloc,code_smells,sqale_index,sqale_rating,duplicated_lines_density,duplicated_blocks`,
    ),
  );
  const { issues, truncated } = compactIssues(await fetchIssues(), PROJECT);

  log("menganalisis riwayat git…");
  const git = runGitHistory();

  log("menganalisis struktur kode PHP…");
  const candidates = runPhpSmells();
  log(`kandidat smell: ${candidates.length}`);

  log("menjalankan Trivy…");
  const trivy = compactTrivy(runTrivy());

  log(`mengirim hasil (${issues.length} smell, ${trivy.items.length} temuan security)…`);
  await sendCallback({
    scan_id: scanId,
    status: "done",
    run_url: runUrl,
    measures,
    issues: [...issues, ...candidates],
    issues_truncated: truncated,
    trivy,
    git,
  });
  log("selesai");
}

main().catch(async (error) => {
  console.error(`[scan] gagal: ${error.message}`);
  try {
    await sendCallback({ scan_id: scanId, status: "failed", run_url: runUrl, error: error.message });
  } catch {
    // workflow step "Laporkan gagal" akan mencoba lagi
  }
  process.exit(1);
});
