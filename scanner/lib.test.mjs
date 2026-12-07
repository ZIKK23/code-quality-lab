import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import {
  compactIssues,
  compactMeasures,
  compactTrivy,
  effortToMinutes,
  fingerprint,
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
