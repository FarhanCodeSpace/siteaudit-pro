# SiteAudit Pro

A privacy-focused browser extension for auditing Accessibility, Performance, and SEO directly from the current webpage.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Manifest](https://img.shields.io/badge/manifest-V3-green.svg)
![License](https://img.shields.io/badge/license-Pending-orange.svg)

---

## Overview

**SiteAudit Pro** is a Chrome extension designed for web developers, accessibility advocates, and digital marketers who need fast, on-demand audits of active web pages. Built on Chrome Manifest V3, SiteAudit Pro operates entirely locally within your browser—delivering instant scores, actionable diagnostic findings, and printable PDF reports without requiring accounts, remote API keys, or external server dependencies.

---

## Feature Overview

- **Accessibility Auditing** — Instant scans powered by the bundled [axe-core](https://github.com/dequelabs/axe-core) engine testing against WCAG 2.0, 2.1, and 2.2 rules.
- **Performance Analysis** — Real-world metric collection using native browser Performance APIs (FCP, LCP, CLS, TTFB, page weight, DOM size, and resource breakdowns).
- **Page-Level SEO Checks** — Automated verification of search engine metadata, document structure, heading hierarchy, Open Graph tags, and mobile readiness.
- **Unified & Category Scores** — 0–100 heuristic scoring for each category alongside an overall weighted health score.
- **Detailed Audit Reports** — Comprehensive HTML report featuring diagnostic breakdowns, affected code snippets, and remediation recommendations.
- **Print & PDF Export** — CSS-optimized printable report format for saving or sharing audit deliverables.
- **Local Audit History** — Automatic local retention of past 20 audits for tracking improvements across sessions.
- **Local-First & Privacy-Focused** — Zero data collection, zero tracking, and zero remote code execution.

---

## Audit Categories

### 1. Accessibility (a11y)
Powered by the bundled `axe-core` accessibility engine:
- **Violations**: Confirmed WCAG standard failures (WCAG 2.0/2.1/2.2 Level A/AA and best practices).
- **Incomplete / Needs Review**: Potential issues requiring manual human verification.
- **Affected Elements**: Inspect selector paths and raw HTML code snippets (up to 3 samples per finding).
- **Impact Severity**: Findings classified as `critical`, `serious`, `moderate`, or `minor`.
- **Accessibility Score**: Calculated from 100 with weighted deductions per violation and incomplete item.

### 2. Performance
Captured directly from Chrome's native `PerformanceObserver` and `performance.getEntriesByType()` APIs:
- **First Contentful Paint (FCP)**: Time until the first DOM content is rendered.
- **Largest Contentful Paint (LCP)**: Render time of the largest content element.
- **Cumulative Layout Shift (CLS)**: Visual stability score measuring unexpected layout shifts.
- **Time to First Byte (TTFB)**: Server responsiveness and initial network latency.
- **DOM & Load Timing**: Exact timestamps for `DOMContentLoaded` and `Page Load` events.
- **DOM Size**: Total DOM node count (`document.querySelectorAll('*')`).
- **Resource Count & Transfer Weight**: Total HTTP requests and total network transfer size (in KB/MB).
- **Resource Breakdown**: Transfer size breakdown across JavaScript, CSS, Images, Fonts, and other assets.
- **Large Resource Identifiers**: Highlights top network assets exceeding 100 KB transfer size.

### 3. Page-Level SEO
Heuristic DOM inspection covering key search engine optimization criteria:
- **Page Title**: Checks presence and optimal length (10–70 characters).
- **Meta Description**: Evaluates presence and recommended length (50–160 characters).
- **Viewport Meta Tag**: Verifies mobile-responsiveness configuration.
- **HTML Language Attribute**: Confirms presence of `<html lang="...">` for screen readers and regional indexing.
- **Canonical URL**: Checks `<link rel="canonical">` presence and valid `href` attributes.
- **H1 Heading**: Verifies that exactly one non-empty `<h1>` tag exists on the page.
- **Heading Hierarchy**: Detects skipped heading levels (e.g. `<h1>` followed directly by `<h3>`) and empty heading tags.
- **Image Alt Attributes**: Identifies `<img>` elements missing `alt` attributes entirely.
- **Open Graph Metadata**: Checks social sharing tags (`og:title`, `og:description`, `og:image`).
- **Robots Meta Tag**: Detects indexing restrictions such as `noindex` directives.

---

## Scoring Methodology

> **Important Note on Scores**: SiteAudit Pro uses its own transparent, heuristic scoring system (0–100). The scores produced are **NOT** official Google Lighthouse scores, Google Search rankings, or certified WCAG compliance certificates.

### Category Weighting
The overall SiteAudit Pro score is calculated as a weighted average:
$$\text{Overall Score} = (\text{Accessibility} \times 0.35) + (\text{Performance} \times 0.35) + (\text{SEO} \times 0.30)$$

### Scoring Rules

#### Accessibility Score (0–100)
Starts at **100**. Deductions are applied based on rule impact severity and affected element count:

$$\text{Violation Penalty} = \text{Impact Weight} \times \min(\text{Affected Nodes}, 5)$$

| Severity Impact | Base Weight per Violation |
| :--- | :--- |
| **Critical** | 10 pts |
| **Serious** | 6 pts |
| **Moderate** | 3 pts |
| **Minor** | 1 pt |

- **Incomplete Checks**: Apply **30%** of the standard violation penalty (unconfirmed items).
- **Penalty Cap**: Total accessibility penalty is capped at 100 points (minimum score: 0).

#### Performance Score (0–100)
Starts at **100**. Points are deducted based on Web Vitals performance thresholds:

| Metric | Good Threshold | Poor Threshold | Needs Improvement Penalty | Poor Penalty |
| :--- | :--- | :--- | :--- | :--- |
| **FCP** | $\le 1800\text{ ms}$ | $> 3000\text{ ms}$ | $-10\text{ pts}$ | $-20\text{ pts}$ |
| **LCP** | $\le 2500\text{ ms}$ | $> 4000\text{ ms}$ | $-12\text{ pts}$ | $-25\text{ pts}$ |
| **CLS** | $\le 0.10$ | $> 0.25$ | $-10\text{ pts}$ | $-20\text{ pts}$ |
| **TTFB** | $\le 800\text{ ms}$ | $> 1800\text{ ms}$ | $-7\text{ pts}$ | $-15\text{ pts}$ |

Additional deductions for page size and DOM complexity:
- **Total Transfer Size**: $> 3000\text{ KB} \implies -5\text{ pts}$; $> 5000\text{ KB} \implies -10\text{ pts}$.
- **DOM Node Count**: $> 800\text{ nodes} \implies -2\text{ pts}$; $> 1500\text{ nodes} \implies -5\text{ pts}$.
- **Resource Count**: $> 50\text{ requests} \implies -2\text{ pts}$; $> 100\text{ requests} \implies -5\text{ pts}$.
- *Note*: If a metric is unavailable (`null`), 0 points are deducted for that metric.

#### SEO Score (0–100)
Starts at **100**. Deductions are applied per finding category:
- **Error**: $-15\text{ pts}$ per finding (critical SEO issue).
- **Warning**: $-6\text{ pts}$ per finding (recommended improvement).
- **Info / Pass**: $0\text{ pts}$ deduction.
- **Penalty Cap**: Total SEO penalty is capped at 100 points (minimum score: 0).

---

## Architecture & Components

SiteAudit Pro is engineered with a modular, lightweight Chrome Manifest V3 architecture:

```mermaid
graph TD
    A[Popup UI popup.js / popup.html] -->|chrome.tabs.query| B[Active Tab Webpage]
    A -->|chrome.scripting.executeScript| C[Inject bundled lib/axe.min.js]
    A -->|chrome.scripting.executeScript| D[Inject content.js]
    D -->|axe.run| C
    D -->|collectPerformanceMetrics| B
    D -->|runSEOAudit| B
    D -->|Message Response| A
    A -->|window.SiteAuditScoring| E[scoring.js Engine]
    A -->|chrome.storage.local| F[Local Chrome Storage]
    A -->|chrome.runtime.sendMessage| G[background.js Service Worker]
    G -->|chrome.tabs.create| H[report.html / report.js]
    F -->|Read/Write History| I[history.html / history.js]
    F -->|Read/Write Settings| J[options.html / options.js]
```

### Component Roles
- **Manifest V3 (`manifest.json`)**: Defines extension permissions (`activeTab`, `scripting`, `storage`), background service worker, icons, and action popup.
- **Popup Interface (`popup.html`, `popup.js`, `popup.css`)**: Main user view providing audit trigger button, live progress status, quick score gauges, and links to full reports and history.
- **Content Script (`content.js`)**: Injected into the target page on demand. Coordinates `axe-core` execution, collects raw Performance API timings, and conducts DOM-level SEO checks.
- **Bundled Engine (`lib/axe.min.js`)**: Pre-packaged, production-build `axe-core` script injected alongside `content.js` to avoid remote code execution.
- **Scoring Engine (`scoring.js`)**: Pure JavaScript scoring implementation executing in extension contexts to transform raw audit data into 0–100 scores.
- **Report Generator (`report.html`, `report.js`, `report.css`)**: Dedicated full-page audit report tab with filterable findings, XSS sanitization, and print-to-PDF layout rules.
- **Audit History (`history.html`, `history.js`, `history.css`)**: History viewer listing up to 20 past audits stored in `chrome.storage.local`.
- **Options & Privacy (`options.html`, `options.js`, `options.css`)**: Settings page for history management and privacy documentation.
- **Background Worker (`background.js`)**: Minimal service worker handling tab creation for full audit reports.

---

## Privacy & Security

### Privacy Guarantees
- **100% Local Execution**: All audit logic, DOM inspection, accessibility scanning, and score calculations run locally inside your browser.
- **No Remote Servers**: Audit data is never sent to, collected by, or transmitted across any external server or API.
- **No User Tracking or Accounts**: SiteAudit Pro requires no registration, user accounts, email addresses, or telemetry tracking.
- **Local Storage Only**: Audit history is stored exclusively in `chrome.storage.local` on your local machine and can be cleared at any time via Settings.
- **No External Dependencies**: The core extension loads no external scripts, CDNs, or remote JavaScript resources.
- *Active Webpage Reading*: When you click "Audit This Page", the extension temporarily reads the DOM structure and Performance entries of the currently active tab solely to generate the audit report.

### Security Controls
- **XSS Protection**: All user-controlled and page-controlled strings (titles, URLs, element selectors, raw HTML snippets, SEO details) are strictly passed through HTML entity escaping (`escapeHtml()`) before rendering in reports.
- **Safe DOM APIs**: Application code avoids `eval()`, `new Function()`, `document.write()`, and unescaped `insertAdjacentHTML()` calls.
- **MV3 Compliance**: Strictly enforces Chrome Manifest V3 Content Security Policy (CSP) by bundling all code (`axe.min.js`) locally.

---

## Permissions Explained

SiteAudit Pro requests only the minimal necessary permissions required for core functionality:

| Permission | Justification |
| :--- | :--- |
| `activeTab` | Grants temporary access to the active browser tab's URL and DOM only when the user explicitly clicks the extension popup. |
| `scripting` | Allows programmatic injection of `lib/axe.min.js` and `content.js` into the audited page via `chrome.scripting.executeScript`. |
| `storage` | Enables local saving and retrieval of audit results, user preferences, and audit history via `chrome.storage.local`. |

*No host permissions (e.g. `<all_urls>`) or background tracking permissions are requested.*

---

## Installation (Development / Unpacked)

To install SiteAudit Pro in Google Chrome from source code:

1. Download or clone this repository to your local machine.
2. Open Google Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** using the toggle switch in the top-right corner.
4. Click the **Load unpacked** button in the top-left menu.
5. Select the project directory (`siteaudit-pro`) containing `manifest.json`.
6. Pin **SiteAudit Pro** to your Chrome extension toolbar for quick access.

---

## Usage Guide

1. **Navigate to a Webpage**: Open any standard public webpage (`http://` or `https://`) in Chrome.
2. **Open Extension Popup**: Click the **SiteAudit Pro** icon in your toolbar.
3. **Start Audit**: Click **Audit This Page**.
4. **View Immediate Summary**: Within seconds, view your overall score alongside category scores for Accessibility, Performance, and SEO.
5. **Inspect Full Report**: Click **View Full Report** to open a detailed breakdown in a new tab. Filters allow viewing specific rule violations or SEO warnings.
6. **Print or Save PDF**: Use your browser's Print function (`Ctrl+P` / `Cmd+P`) inside the report tab to output a clean PDF audit document.
7. **Review Audit History**: Access past audit records at any time via the extension popup or options page.

---

## Limitations

- **Environment-Dependent Performance**: Performance API metrics reflect the current browser session, network speed, device hardware, extensions, and cache state. They are real-world client measurements rather than synthetic lab benchmarks.
- **Metric Availability**: Metrics like LCP or CLS may be unavailable (`N/A`) if the page has not finished layout shifting or rendered candidate elements prior to auditing.
- **Automated Accessibility Scope**: Automated scans with `axe-core` detect approximately 30–50% of accessibility barriers. Full WCAG compliance requires manual keyboard and screen reader testing.
- **Page-Level SEO Scope**: SEO audits evaluate single-page HTML source code and metadata. They do not perform full-site crawling, server log analysis, or external backlink checking.
- **Restricted Chrome Pages**: Chrome security policies prevent script injection into `chrome://`, `chrome-extension://`, `about:`, the Chrome Web Store, or local `file://` URIs (unless explicitly enabled in extension settings).

---

## Project Structure

```
siteaudit-pro/
├── icons/
│   ├── icon16.png           # 16x16 extension icon
│   ├── icon48.png           # 48x48 extension icon
│   └── icon128.png          # 128x128 extension icon
├── lib/
│   └── axe.min.js           # Pre-bundled axe-core v4.10.2 library
├── .gitignore               # Git ignore rules
├── README.md                # Project documentation
├── manifest.json            # MV3 configuration & permissions
├── background.js            # Service worker for tab management
├── content.js               # Injected audit runner (axe, perf, SEO)
├── scoring.js               # Centralized 0-100 scoring engine
├── popup.html               # Extension popup HTML structure
├── popup.js                 # Popup logic & state management
├── popup.css                # Popup styling & responsive gauges
├── report.html              # Full report page HTML structure
├── report.js                # Report rendering, filtering & XSS safety
├── report.css               # Report layout & print stylesheet
├── history.html             # Audit history viewer HTML
├── history.js               # History retrieval & rendering
├── history.css              # History tab styling
├── options.html             # Extension settings & privacy HTML
├── options.js               # Options page actions & storage clearing
└── options.css              # Options page stylesheet
```

---

## Development

SiteAudit Pro is built with vanilla **HTML5**, **CSS3**, and **ES6 JavaScript**. It target Chrome Manifest V3 natively.

- **No Build System Required**: The extension runs directly from source files without Node.js, Webpack, Vite, or npm build steps.
- **Editing & Testing**: Make edits to source files, then reload the extension on `chrome://extensions` via the refresh icon.

---

## Screenshots

*(Screenshots of the popup interface, audit report page, and history viewer will be added here.)*

---

## Future Roadmap

Planned enhancements for future releases:
- **PageSpeed Insights Integration** — Optional API key support for fetching official Google PageSpeed lab scores for public URLs.
- **Audit Comparison Tool** — Side-by-side diff view comparing two historical audits of the same URL.
- **JSON & CSV Data Export** — Raw audit findings export for integration into external reporting tools or CI workflows.
- **Scheduled Background Monitoring** — Periodic background site audits using Chrome Alarms API.
- **Custom Report Branding** — Configurable white-label headers and organization logos on printable reports.

---

## Version

**SiteAudit Pro v1.0.0**

---

## License

Licensing information for SiteAudit Pro will be added separately.
