# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: Next.js 16 (App Router, TypeScript, Tailwind 4) on Vercel Hobby, Supabase Free (Postgres, Auth via GitHub OAuth), GitHub Actions in a public repo as the scan engine (SonarQube Community + Trivy 0.69.3). Chosen because every piece is free and nothing sleeps except Supabase after a week of inactivity.

## Users

- **Primary: lab assistants (asisten praktikum)** during asistensi sessions. They open a group's scan with the students present, walk through which code smells exist, and later use the same data to check each student's written analysis report and run the oral confirmation. The screen may be shared or projected.
- **Students (mahasiswa)** in groups, scanning their own group repo (PHP/Laravel or JavaScript/TypeScript) before and after refactoring.
- **Lecturer (Bu Tien)** views the results; she defines the rubric and report template.

All users sign in with GitHub. UI language: Indonesian.

## Product Purpose

Support a course assignment on code quality and AI: students measure bad smells in their group project, each picks which smells to fix and why, fixes them (AI allowed), verifies with manual and automated tests that behaviour did not change, and analyses technical debt against their AI token quota. This system's first job (current scope) is the scan: paste a GitHub repo link, get the code smells, technical debt, duplication, and security findings, and compare a later scan against an earlier one to show which smells disappeared.

Success: an assistant can open any group's scan and, in one sitting, see what smells exist, which were fixed between scans, and how much debt was paid off, without anyone installing tools.

## Positioning

Smells are presented in the vocabulary the course teaches (Fowler's catalogue / refactoring.guru categories), not SonarQube rule IDs, and every scan is tied to an exact commit so before/after comparisons are trustworthy evidence for grading.

## Operating Context

- Assignment flow per student: record AI quota → scan → analyse and choose smells with reasons → fix → re-scan + tests → technical debt vs quota → Trivy security scan. AI quota numbers come from the students' written reports, not from this system.
- Assistants check reports, then do an oral confirmation that the student understands the AI-assisted work, then grade with a rubric from the lecturer (rubric and template not yet provided).
- A scan takes roughly 3–6 minutes; repos must be public.

## Capabilities and Constraints

- Current scope: GitHub login, start scan from repo URL (+ optional branch), scan status, results page, comparison with the previous scan of the same repo.
- Out of scope for now: quota logging, smell claiming, report upload, rubric/grading, lecturer dashboard.
- SonarQube cannot detect smells like Feature Envy or Shotgun Surgery; those remain manual analysis.
- Limits: one active scan per user, 20 scans per day.

## Brand Commitments

Name: **Code Quality Lab**. No lab or campus logo.

## Evidence on Hand

No real scan data, screenshots, or testimonials yet. Do not fabricate statistics or usage claims.

## Product Principles

1. Course vocabulary first: show Fowler smell names and categories, with the raw rule as detail.
2. Evidence over impression: every number traces to a specific commit and scan.
3. Readable in a room: an assistant and students looking at one screen must find the important numbers instantly.
4. Zero setup for students: a link in, results out.

## Accessibility & Inclusion

Must stay legible when projected or screen-shared (sufficient contrast, no meaning carried by colour alone).
