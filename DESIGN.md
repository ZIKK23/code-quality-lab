---
name: Code Quality Lab
description: Friendly scan tool for student repos; smells, debt and security in plain Indonesian.
colors:
  warm-ground: "#fff4e6"
  oat-surface: "#f7ebdd"
  card-white: "#ffffff"
  biscuit-line: "#e7dacb"
  espresso-ink: "#2b241f"
  cocoa-soft: "#6f625a"
  sky-action: "#7ccbf5"
  sky-action-hover: "#5bbcf0"
  sky-wash: "#e3f4fd"
  harbor-blue: "#0369a1"
  status-ok: "#2e7d4f"
  status-ok-soft: "#e4f3ea"
  status-wait: "#9a5b00"
  status-wait-soft: "#fdf0d9"
  status-bad: "#b42318"
  status-bad-soft: "#fde7e4"
typography:
  display:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.11
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.375
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  lead:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  code:
    fontFamily: "ui-monospace, Cascadia Mono, Segoe UI Mono, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
rounded:
  tag: "6px"
  row: "12px"
  control: "14px"
  tile: "16px"
  card: "24px"
  pill: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.sky-action}"
    textColor: "{colors.espresso-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "12px 20px"
  button-primary-hover:
    backgroundColor: "{colors.sky-action-hover}"
  button-primary-disabled:
    backgroundColor: "{colors.oat-surface}"
    textColor: "{colors.cocoa-soft}"
  button-secondary:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.oat-surface}"
  button-quiet:
    textColor: "{colors.harbor-blue}"
    rounded: "{rounded.row}"
    padding: "8px 12px"
  button-quiet-hover:
    backgroundColor: "{colors.sky-wash}"
  input-field:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.control}"
    padding: "12px 16px 12px 44px"
  card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.card}"
    padding: "32px"
  status-chip-done:
    backgroundColor: "{colors.status-ok-soft}"
    textColor: "{colors.status-ok}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  status-chip-running:
    backgroundColor: "{colors.status-wait-soft}"
    textColor: "{colors.status-wait}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  status-chip-failed:
    backgroundColor: "{colors.status-bad-soft}"
    textColor: "{colors.status-bad}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  link-chip:
    textColor: "{colors.harbor-blue}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  finding-row:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.tile}"
    padding: "12px 16px"
---

# Design System: Code Quality Lab

## Overview

**Creative North Star: "The Friendly Lab Bench"**

A warm, plain-spoken working tool that a lab assistant can project in front of a class. Everything sits on a peach-cream ground; content lives in soft white cards with generous 24px corners, one idea per card. The voice is an assistant talking, not a dashboard reporting: summary sentences carry the figures ("Commit ini punya 11 code smell dengan technical debt 1 jam 6 mnt."), and numbers are set in tabular figures so they line up and trace back to a commit.

Colour is rationed. The ground, cards and ink are all warm browns and creams; the only bright colour is light sky blue, and it marks things you can press. Status (done, running, failed) has its own green, amber and red family that never doubles as action. Data bars are drawn in ink tints, so magnitude reads as weight rather than alarm.

Density is relaxed: large type for projection, 24–32px card padding, rows with breathing room, and long content folded behind native disclosure rows rather than crammed into grey rule tables.

**Key Characteristics:**
- Warm cream ground (#fff4e6) with white cards, biscuit borders and a soft two-layer shadow
- Light sky blue reserved for pressable things; status colours kept separate
- Figtree throughout, bold and slightly tight for headings; system mono only for code, paths, rules and SHAs
- Tabular numerals on every figure
- Rounded everything: 24px cards, 14px controls, 16px inner tiles, pill chips
- Lucide line icons at small sizes, decorative and `aria-hidden`

## Colors

A warm, low-chroma cream-and-cocoa palette with one cool, bright action colour and a separate traffic-light status family.

### Primary
- **Sky Action** (#7ccbf5): fill of the single primary button per view ("Scan sekarang", "Masuk dengan GitHub"), always with Espresso Ink text. Hover deepens to **Sky Action Hover** (#5bbcf0).
- **Harbor Blue** (#0369a1): the readable form of the action colour. Text links, quiet buttons ("Keluar"), link chips, commit SHA links, the global focus outline, input caret and focused input border.
- **Sky Wash** (#e3f4fd): hover background for quiet buttons and link chips, the input focus halo, text selection, and the logo tile.

### Tertiary (status)
- **Status OK** (#2e7d4f) on **OK Soft** (#e4f3ea): scan done, smells removed, debt decreased.
- **Status Wait** (#9a5b00) on **Wait Soft** (#fdf0d9): queued and running scans, the current progress step, medium severity, truncation and demo-mode notices.
- **Status Bad** (#b42318) on **Bad Soft** (#fde7e4): failed or stale scans, errors, new smells, debt increased, high severity. Critical severity inverts to white on Status Bad.

### Neutral
- **Warm Ground** (#fff4e6): page background and top bar (90% with backdrop blur); 50–70% tints for expanded disclosure bodies, row hover and stat tiles.
- **Oat Surface** (#f7ebdd): avatar fallback, icon tiles, bar tracks, low severity tags, disabled primary button.
- **Card White** (#ffffff): every card, input and finding row.
- **Biscuit Line** (#e7dacb): card borders, input borders, dividers (often at 70–80% opacity), scrollbar thumb.
- **Espresso Ink** (#2b241f): all primary text, and the data-bar ink (25% for "before", 70% for "now").
- **Cocoa Soft** (#6f625a): secondary text, hints, metadata, icons in rest state; 70% tint for category debt bars.

### Named Rules
**The Only Bright Thing Is Pressable Rule.** Sky blue appears only on elements that act: the primary button fill, links, quiet buttons, link chips, focus. Never use it for data, status, headings or decoration.

**The One Filled Action Rule.** A view carries at most one Sky Action filled button. Everything else is secondary (white with border), quiet (Harbor Blue text) or a link.

**The Status Is Not Action Rule.** Green, amber and red describe a scan's state or a finding's severity and are never used for buttons or links. Data magnitudes (debt bars) are drawn in ink tints, not status colours.

## Typography

**Display Font:** Figtree (with ui-sans-serif, system-ui, sans-serif)
**Body Font:** Figtree
**Label/Mono Font:** ui-monospace (Cascadia Mono, Segoe UI Mono) for code content only

**Character:** A rounded humanist sans that sounds friendly at large sizes and stays legible on a projector; bold weights carry hierarchy rather than size jumps alone. Monospace is content, not style: file paths, rule keys, SHAs and package versions.

### Hierarchy
- **Display** (700, 1.875rem mobile / 2.25rem from 640px, tight tracking): page H1, one per view (repo name, "Scan repo kelompok", login title).
- **Headline** (600, 1.5rem / 1.875rem, line-height 1.375, tight): the plain-language summary sentence on a finished scan, figures set at 800 inside it, max 40ch.
- **Title** (700, 1.25rem, tight): card headings ("Scan terbaru", "Code smell per kategori"). Side-column cards and category rows step down to 1.125rem bold.
- **Lead** (400, 1.125rem, Cocoa Soft): intro paragraph under an H1, max 60ch.
- **Body** (400, 1rem, line-height 1.55): paragraphs and findings, 55–65ch.
- **Label** (500–600, 0.875rem): chips, metadata lines, field captions are body-size semibold. Severity tags and stat captions drop to 0.75rem.

### Named Rules
**The Tabular Figures Rule.** Every count, duration and delta uses tabular numerals (`.tnum`), so columns and before/after pairs align.

**The Sentence Over Grid Rule.** Lead a result with a sentence that states the key figures in words; supporting figures follow in a single Cocoa Soft line, not a stat-card grid.

## Layout

Single centred column, max 72rem (`max-w-6xl`), 20px side padding on mobile and 32px from 640px; vertical page padding 32px, 48px on the home page from 640px. Cards stack with 24–32px gaps. Card padding is 24px on mobile and 32px from 640px; side-column cards keep 24px.

The result page splits from 1024px into a fluid main column and a 24rem side column (comparison, then security); below 1024px the side column follows the category list in source order. List rows use a multi-column grid from 768px (icon, name, status, smells, debt, chevron) and collapse to icon + stacked text with inline status below 768px. Form fields sit side by side from 768px (fluid URL + 14rem branch).

Spacing rhythm on a 4px base: 8, 12, 16, 24, 32px are the recurring steps; 6px for icon-to-text gaps in chips and links.

## Elevation & Depth

A hybrid of soft shadow and tonal layering. Cards lift off the cream ground with one quiet two-layer shadow plus a biscuit border; everything inside a card is flat and separated by tone (Warm Ground tints, Oat Surface tracks) or hairline dividers. Nothing else casts a shadow; focus uses a halo, not elevation.

### Shadow Vocabulary
- **Card lift** (`box-shadow: 0 1px 2px rgb(43 36 31 / 0.04), 0 8px 24px -12px rgb(43 36 31 / 0.12)`): every top-level card. Not used on nested rows or tiles.
- **Input focus halo** (`box-shadow: 0 0 0 4px #e3f4fd`): text fields on focus, paired with a Harbor Blue border.

### Named Rules
**The One Lift Rule.** Only top-level cards carry the shadow. Inner rows, tiles and chips stay flat and use border or tone.

## Shapes

Soft and consistently rounded, with radius stepping down as elements nest: cards 24px, inner tiles and finding rows 16px, controls 14px, quiet buttons and notices 12px, severity tags 6px. Status chips, link chips, avatars, bar tracks and step numbers are full pills or circles. The logo mark is a rounded square tile (11/36 radius) holding a pair of tidied braces with a check. Borders are 1px biscuit; no hard edges, no sharp corners anywhere.

## Components

### Buttons
Soft, chunky and friendly; one obvious thing to press.
- **Shape:** gently rounded (14px).
- **Primary:** Sky Action fill, Espresso Ink text, semibold, 12px 20px padding, optional 20px leading Lucide icon. One per view.
- **Hover / Focus / Active:** fill deepens to Sky Action Hover over 150ms; presses down 1px on active; global focus is a 3px Harbor Blue outline at 2px offset. Disabled turns Oat Surface with Cocoa Soft text.
- **Secondary:** white with biscuit border, medium weight, 10px 16px; hover fills Oat Surface.
- **Quiet:** Harbor Blue text with a 16px icon, 12px radius; hover gets a Sky Wash background (top bar "Keluar").

### Chips
- **Status chip:** pill, soft status background with deep status text, 14px semibold, 16px Lucide icon at stroke 2 (spinning loader for running, motion-safe only). Labels: Antre, Berjalan, Selesai, Gagal, Macet.
- **Severity tag:** 6px radius, 12px semibold. Kritis is white on Status Bad; Tinggi red soft; Sedang amber soft; Rendah and Lainnya Oat Surface.
- **Link chip:** pill outlined in biscuit, Harbor Blue 14px medium text, Sky Wash on hover; used for external reference links.

### Cards / Containers
- **Corner Style:** 24px.
- **Background:** Card White.
- **Shadow Strategy:** Card lift (see Elevation).
- **Border:** 1px Biscuit Line; a failed-scan card tints its border with Status Bad at 25%.
- **Internal Padding:** 24px, 32px from 640px. List cards drop horizontal padding into the rows, which span edge to edge with 70% biscuit dividers and a Warm Ground hover.

### Inputs / Fields
- **Style:** white, 1px biscuit border, 14px radius, 12px vertical padding, 44px left padding to clear a 20px Cocoa Soft Lucide icon. Caption above in semibold body; optional parts in regular Cocoa Soft.
- **Focus:** border turns Harbor Blue with a 4px Sky Wash halo; no outline.
- **Error:** an alert block below the fields, Bad Soft background, Status Bad medium text, 12px radius, leading alert icon.

### Navigation
Top bar on Warm Ground at 90% with backdrop blur and a 70% biscuit bottom border. Logo mark (36px) plus product name in bold left; name and role stacked right-aligned (hidden below 640px), 40px round avatar, then the quiet "Keluar" button. Back navigation is a Harbor Blue text link with a leading arrow. A demo banner, when present, sits above in Wait Soft.

### Disclosure Row (signature)
Category rows are native `details`/`summary`: bold 18px name, Cocoa Soft hint line, right-aligned count and debt in tabular figures, a chevron that rotates 180° when open, and a full-width 10px pill bar (Oat Surface track, Cocoa Soft 70% fill) scaled to the largest category's debt. The open body is a Warm Ground 50% panel of white finding rows (16px radius) with mono path:line, message, severity tag, rule key and effort.

### Comparison Card (signature)
"Dibanding scan sebelumnya": a before/after pair of 12px pill bars in ink tints (25% before, 70% now), a bold delta sentence in Status OK or Status Bad, then lists of removed smells (struck through in Cocoa Soft with an OK-tinted line, behind a filled green check disc) and new smells (behind a red-soft plus disc).

### Progress Steps
Three rounded tiles (16px) in a row from 640px: done steps show a white check on a green disc, the current step tints Wait Soft with an amber number, upcoming steps sit on Warm Ground 50% in Cocoa Soft.

## Do's and Don'ts

### Do:
- **Do** keep Sky Action (#7ccbf5) for the single filled primary button per view, with Espresso Ink text, never white text.
- **Do** use Harbor Blue (#0369a1) for every text link, quiet button and focus outline.
- **Do** give every top-level block its own white card with the 24px radius and card-lift shadow; one idea per card.
- **Do** set all figures in tabular numerals and lead results with a plain-language sentence.
- **Do** draw quantity bars in ink tints on an Oat Surface pill track.
- **Do** use Lucide line icons at 16–20px, `aria-hidden`, at stroke 1.75 beside text.
- **Do** reserve monospace for code content: paths, rule keys, SHAs, package versions.

### Don't:
- **Don't** use sky blue for status, data, headings or decoration.
- **Don't** use green, amber or red for buttons or links; they describe state only.
- **Don't** build dense grey rule tables or a sidebar dashboard; fold detail behind disclosure rows instead.
- **Don't** put shadows on nested rows, tiles or chips.
- **Don't** introduce sharp corners or radii outside the 6/12/14/16/24px and pill steps.
- **Don't** set body or headings in a system or monospace face; Figtree carries all UI text.
