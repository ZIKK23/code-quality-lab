import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import {
  analyzeGitHistory,
  candidateIssues,
  compactIssues,
  compactMeasures,
  compactTrivy,
  effortToMinutes,
  fingerprint,
  isAnalyzedSource,
  MAX_ISSUES,
  sign,
} from "./lib.mjs";

test("effortToMinutes memahami format SonarQube", () => {
  assert.equal(effortToMinutes("5min"), 5);
  assert.equal(effortToMinutes("1h30min"), 90);
  assert.equal(effortToMinutes("1d 2h"), 600);
  assert.equal(effortToMinutes(undefined), 0);
});

test("fingerprint tidak berubah walau angka di pesan berubah", () => {
  const a = fingerprint("php:S3776", "app/A.php", "Reduce Cognitive Complexity from 20 to the 15 allowed.");
  const b = fingerprint("php:S3776", "app/A.php", "Reduce Cognitive Complexity from 17 to the 15 allowed.");
  const c = fingerprint("php:S3776", "app/B.php", "Reduce Cognitive Complexity from 20 to the 15 allowed.");
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test("compactIssues memotong prefix project dan memakai severity maintainability", () => {
  const { issues, truncated } = compactIssues(
    [
      {
        rule: "php:S138",
        component: "scan:app/Http/Controllers/BookController.php",
        line: 12,
        message: "This function has 160 lines",
        effort: "20min",
        severity: "MAJOR",
        impacts: [{ softwareQuality: "MAINTAINABILITY", severity: "MEDIUM" }],
      },
      { rule: "javascript:S1481", component: "scan:resources/js/app.js", message: "Remove unused x", debt: "5min" },
    ],
    "scan",
  );
  assert.equal(truncated, false);
  assert.equal(issues[0].file, "app/Http/Controllers/BookController.php");
  assert.equal(issues[0].severity, "MEDIUM");
  assert.equal(issues[0].effort_minutes, 20);
  assert.equal(issues[1].line, null);
  assert.equal(issues[1].effort_minutes, 5);
});

test("compactIssues membatasi jumlah issue", () => {
  const raw = Array.from({ length: MAX_ISSUES + 3 }, (_, i) => ({
    rule: "php:S1",
    component: "scan:a.php",
    message: `m${i}`,
  }));
  const { issues, truncated } = compactIssues(raw, "scan");
  assert.equal(issues.length, MAX_ISSUES);
  assert.equal(truncated, true);
});

test("compactMeasures mengubah rating angka jadi huruf", () => {
  const m = compactMeasures({
    component: {
      measures: [
        { metric: "sqale_index", value: "345" },
        { metric: "sqale_rating", value: "2.0" },
        { metric: "duplicated_lines_density", value: "4.7" },
      ],
    },
  });
  assert.deepEqual(m, { sqale_index: 345, sqale_rating: "B", duplicated_lines_density: 4.7 });
});

test("compactTrivy menghitung per severity dan mengabaikan misconfig yang lulus", () => {
  const { counts, items } = compactTrivy({
    Results: [
      {
        Target: "composer.lock",
        Vulnerabilities: [
          { VulnerabilityID: "CVE-1", PkgName: "guzzle", InstalledVersion: "7.0", FixedVersion: "7.4", Severity: "HIGH", Title: "x" },
          { VulnerabilityID: "CVE-2", PkgName: "lodash", InstalledVersion: "4", Severity: "CRITICAL" },
        ],
      },
      { Target: ".env.example", Secrets: [{ RuleID: "aws-key", Severity: "CRITICAL", Title: "AWS key" }] },
      {
        Target: "Dockerfile",
        Misconfigurations: [
          { ID: "DS002", Severity: "HIGH", Title: "root user", Status: "FAIL" },
          { ID: "DS001", Severity: "LOW", Title: "ok", Status: "PASS" },
        ],
      },
    ],
  });
  assert.deepEqual(counts, { CRITICAL: 2, HIGH: 2, MEDIUM: 0, LOW: 0, UNKNOWN: 0 });
  assert.equal(items.length, 4);
  assert.equal(items[0].severity, "CRITICAL");
  assert.equal(items.find((i) => i.id === "CVE-2").title, "CVE-2");
});

test("sign cocok dengan HMAC yang dicek web app", () => {
  const body = JSON.stringify({ a: 1 });
  const expected = createHmac("sha256", "rahasia").update(body).digest("hex");
  assert.equal(sign(body, "rahasia"), `sha256=${expected}`);
});

test("isAnalyzedSource hanya menghitung kode aplikasi", () => {
  assert.equal(isAnalyzedSource("app/Http/Controllers/OrderController.php"), true);
  assert.equal(isAnalyzedSource("src/components/Cart.tsx"), true);
  assert.equal(isAnalyzedSource("tests/Feature/OrderTest.php"), false);
  assert.equal(isAnalyzedSource("src/cart.test.ts"), false);
  assert.equal(isAnalyzedSource("vendor/laravel/x.php"), false);
  assert.equal(isAnalyzedSource("database/migrations/2024_create.php"), false);
  assert.equal(isAnalyzedSource("database/seeders/DemoSeeder.php"), false);
  assert.equal(isAnalyzedSource("config/database.php"), false);
  assert.equal(isAnalyzedSource("src/config/routes.ts"), true);
  assert.equal(isAnalyzedSource("README.md"), false);
  assert.equal(isAnalyzedSource("next.config.ts"), false);
});

test("analyzeGitHistory menemukan file yang sering berubah bersama dan hotspot", () => {
  const commit = (author, ...files) => `@@@${author}

${files.join("\n")}
`;
  const log = [
    commit("a@x", "app/Order.php", "app/Invoice.php", "app/Mail.php"),
    commit("b@x", "app/Order.php", "app/Invoice.php"),
    commit("a@x", "app/Order.php", "app/Invoice.php", "tests/OrderTest.php"),
    commit("c@x", "app/Order.php", "app/User.php"),
    commit("a@x", "app/Order.php"),
    commit("a@x", "app/Deleted.php", "app/Order.php"),
  ].join("");
  const existing = new Set(["app/Order.php", "app/Invoice.php", "app/Mail.php", "app/User.php", "tests/OrderTest.php"]);
  const limits = { maxCommits: 100, maxChangeset: 30, minShared: 3, minDegree: 50, minRevisions: 5, maxPairs: 15, maxHotspots: 10 };
  const result = analyzeGitHistory(log, existing, limits);

  assert.equal(result.commits, 6);
  // Order 6 revisi, Invoice 3 revisi, bersama 3x → 3 / 4.5 = 67%
  assert.deepEqual(result.coupling, [{ a: "app/Invoice.php", b: "app/Order.php", shared: 3, degree: 67 }]);
  assert.deepEqual(result.hotspots, [{ file: "app/Order.php", revisions: 6, authors: 3, partners: 3 }]);
});

test("analyzeGitHistory mengabaikan commit raksasa", () => {
  const files = Array.from({ length: 40 }, (_, i) => `src/f${i}.js`);
  const log = `@@@a@x

${files.join("\n")}
`;
  const result = analyzeGitHistory(log, new Set(files));
  assert.equal(result.commits, 0);
  assert.equal(result.skipped_large, 1);
  assert.deepEqual(result.coupling, []);
});

test("candidateIssues mengubah kandidat PHP jadi issue tanpa debt", () => {
  const issues = candidateIssues({
    findings: [
      { smell: "feature-envy", class: "MapController", file: "app/Http/Controllers/MapController.php", line: 19,
        priority: 3, measure: "1 methods; worst ATFD 10", evidence: ["sites: ATFD 10, LAA 0.00"] },
      { smell: "Bad Smell!", file: "x.php", priority: 1 },
      { smell: "data-class", file: "app/Models/A.php", priority: 9, measure: "3 of 3" },
    ],
  });
  assert.equal(issues.length, 2);
  assert.deepEqual(
    { rule: issues[0].rule, severity: issues[0].severity, line: issues[0].line, effort: issues[0].effort_minutes },
    { rule: "kandidat:feature-envy", severity: "P3", line: 19, effort: 0 },
  );
  assert.equal(issues[0].message, "MapController: 1 methods; worst ATFD 10 (sites: ATFD 10, LAA 0.00)");
  assert.equal(issues[1].severity, "P5"); // prioritas di luar 1-5 jadi P5
  assert.deepEqual(candidateIssues(null), []);
});
