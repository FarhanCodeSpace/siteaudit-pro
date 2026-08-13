# Professional Print & PDF Report Standards

## Summary
The current report has several issues that prevent it from meeting professional print/PDF standards. This plan addresses all of them across both output modes.

## Print (`@media print`) Issues Found

1. **Missing `@page` rule** — no paper margins, A4 size declaration, or orphan/widow control
2. **Incomplete color overrides** — many elements (badges, stat boxes, wcag-tags, node-selector code) still render with dark backgrounds and light text, making them illegible on paper
3. **Score cards not readable** — colored score-good/mid/bad backgrounds are semi-transparent and render as gray blobs on white paper
4. **Resource visual bar & dots** — still visible but non-functional decorations; should be hidden
5. **Accordion bodies forced `display: block`** — but inner padding/gap isn't print-friendly, causing tight or overlapping content
6. **No `break-before`/`break-inside` on sections** — sections can split mid-card across pages
7. **`node-selector` code uses colored text** — `#38bdf8` renders invisible on white paper
8. **Table headers have dark background** — metric-table `th` uses `--bg-header` which prints black
9. **`quick-nav` hidden, but `.no-print` rule redundantly added** — harmless but sloppy

## PDF (`generateAndDownloadPdf`) Issues Found

1. **Metadata box hardcoded height (68pt)** — long URLs wrap but box doesn't grow, causing text overflow
2. **SEO detail column at fixed `marginLeft + 220`** — clips when check labels are long
3. **No repeating page header** — only footer repeats; multi-page reports have no visual anchor on page 2+
4. **`renderTable` doesn't handle multi-line cell rows** — row height is fixed at 20pt regardless of content
5. **Long selectors / HTML snippets in accessibility section** — can render outside page boundaries
6. **Score card accent bar** — colored top bar rect uses `y` but card is already drawn at `cardStartY`; logic is correct but the accent bar rect is 3pt tall without left-radius-only which creates a visual artifact
7. **Missing PDF bookmark structure** — no document outline (minor, but important for professional PDFs)
8. **Filename URL parsing** — `new URL(url)` can throw if URL is malformed; needs try/catch

## Proposed Changes

### [MODIFY] report.css
- Add `@page` rule with A4 size, proper margins, and widow/orphan control
- Override ALL colored backgrounds in print: badges, stat boxes, score cards, node samples
- Override `node-selector` color to dark
- Override metric-table `th` to white background with dark text border
- Add `break-before: auto` and `break-inside: avoid` on sections and cards
- Hide resource visual bars and color dots in print
- Add print-specific typography sizing for readability
- Ensure all elements use `color: #0f172a !important` or `#334155 !important`

### [MODIFY] report.js — PDF Generation (`generateAndDownloadPdf`)
- Fix metadata box: calculate actual height based on URL line count before drawing rect
- Fix SEO row: render label and detail in two separate rows instead of side-by-side fixed columns
- Add repeating page header (thin accent line + "SiteAudit Pro" text on pages 2+)
- Fix `renderTable` to calculate actual row heights based on wrapped text
- Add try/catch around `new URL(url)` for filename sanitization
- Fix long selector/HTML rendering with tighter wrapping and `checkNewPage` before each node
- Add a methodology note at end of Executive Summary section in PDF
- Professional score card: ensure colored border-left instead of top bar (more print-safe)

## Verification Plan
- Load the report page in Chrome, use Print Preview to verify white background, readable text, proper page breaks
- Download PDF and verify multi-page layout, header repetition, score cards, and SEO rows
