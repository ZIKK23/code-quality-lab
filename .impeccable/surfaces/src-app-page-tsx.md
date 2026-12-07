---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/scans/[id]/page.tsx","src/app/login/page.tsx"]
---

# Surface: Code Quality Lab app (login, scan form + list, scan result)

Mode: Operate. Primary visitor: lab assistant during asistensi, often screen-shared/projected with students; students scan their own group repo.
Job: paste a public GitHub repo link, wait 3–6 min, read smells in Fowler vocabulary, debt, duplication, Trivy findings, and what changed since the previous scan of the same repo.
Constraints: Indonesian UI; legible when projected; numbers trace to a commit; no invented stats.

## Direction contract

THESIS: A friendly, plain-language working tool, not a SonarQube clone: one idea per card, labels that sound like an assistant talking, and the only bright colour on screen is something you can press. Refuses the category default of dense grey rule tables and sidebar dashboards.

OWN-WORLD: Warm tinted ground (#FFF4E6), white cards with 20–24px radii and soft offset shadows, border #E7DACB, ink #2B241F, secondary #6F625A. Action colour is light sky blue (user override of the source's orange): filled actions #7CCBF5 with ink text, text links and focus #0369A1. Status hues stay separate from action: green done, amber running, red failed/critical. Rounded humanist sans (Figtree), tabular numerals for all figures. Lucide icons, 1.75 stroke.

STORY: The assistant sees at once whether the scan finished, how many smells and how much debt the commit carries, which Fowler categories dominate, and which smells disappeared since the last scan; then drills into files. Students start a scan with one field.

FIRST VIEWPORT: Top bar (name left, avatar + Keluar right). Home: a single wide card with the repo URL field, optional branch, and the one sky-blue "Scan sekarang" button; below it a list card "Scan terbaru" whose rows show repo, branch@sha, status chip, smell count, debt, time. Result page: header card with repo, commit, status and a plain-language summary line of the four figures; then a two-column body: left the Fowler category list (rows with count, debt bar, expandable findings), right the comparison card and Trivy card.

FORM: Challenger "warm consumer app surface", chosen by the user over the assigned direction (position: catalog challenger, not on own list). seed:dff2bdc54c474e7f
Signature move: the comparison card ("Dibanding scan sebelumnya") — removed smells listed struck through with a check, new smells flagged, debt delta as a before/after bar pair.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
