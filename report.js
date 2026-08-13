// report.js - SiteAudit Pro Audit Report
// ============================================================
// SECURITY: All page-controlled strings (URL, title, axe descriptions,
// selectors, HTML snippets, SEO finding details) are passed through
// escapeHtml() before any insertion into the document.
// ============================================================

'use strict';

// ── XSS Safety ───────────────────────────────────────────────────────────────
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const e = escapeHtml;

// ── Formatting Helpers ────────────────────────────────────────────────────────
function fmt(val, unit = '') {
  if (val === null || val === undefined) return '<span class="na">N/A</span>';
  return `<span>${e(String(val))}${e(unit)}</span>`;
}

function fmtMs(val) {
  if (val === null || val === undefined) return '<span class="na">N/A</span>';
  return `<span>${e(String(val))} ms</span>`;
}

function fmtKB(val) {
  if (val === null || val === undefined) return '<span class="na">N/A</span>';
  if (val >= 1024) return `<span>${(val / 1024).toFixed(1)} MB</span>`;
  return `<span>${e(String(val))} KB</span>`;
}

function scoreClass(s) {
  if (s >= 90) return 'score-good';
  if (s >= 50) return 'score-mid';
  return 'score-bad';
}

function scoreRatingText(s) {
  if (s >= 90) return 'Good';
  if (s >= 50) return 'Needs Improvement';
  return 'Poor';
}

function ratingBadge(rating) {
  const map = {
    'good':              ['badge-good',    'Good'],
    'needs-improvement': ['badge-mid',     'Needs Improvement'],
    'poor':              ['badge-poor',    'Poor'],
    'na':                ['badge-na',      'N/A'],
  };
  const [cls, label] = map[rating] || ['badge-na', 'N/A'];
  return `<span class="rating-badge ${cls}">${label}</span>`;
}

function seoIcon(cat) {
  if (cat === 'pass') {
    return `<svg class="status-icon icon-pass" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  }
  if (cat === 'warning') {
    return `<svg class="status-icon icon-warn" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
  }
  if (cat === 'error') {
    return `<svg class="status-icon icon-error" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
  }
  return `<svg class="status-icon icon-info" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
}

function renderWcagGuidance(rule) {
  if (!rule) return '';

  const ruleId = typeof rule === 'string' ? rule : (rule.id || '');
  const ruleHelp = typeof rule === 'object' ? (rule.help || rule.title || '') : '';
  const ruleDesc = typeof rule === 'object' ? (rule.description || rule.detail || '') : '';
  const wcagTags = typeof rule === 'object' && Array.isArray(rule.wcag) ? rule.wcag : [];

  if (!ruleHelp && !ruleDesc && !ruleId) {
    return '';
  }

  if (!ruleHelp && !ruleDesc) {
    return `
      <div class="wcag-guidance-simple">
        <svg class="info-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>WCAG rule: ${e(ruleId)}</span>
      </div>`;
  }

  const tagsHtml = wcagTags.length > 0
    ? `<div class="wcag-info-row"><span class="wcag-info-label">WCAG Criteria:</span> <span class="wcag-info-tags">${wcagTags.map(t => `<span class="wcag-tag">${e(t)}</span>`).join(' ')}</span></div>`
    : '';

  return `
    <details class="wcag-guidance-box">
      <summary class="wcag-guidance-summary">
        <svg class="info-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>WCAG Guidance</span>
      </summary>
      <div class="wcag-guidance-content">
        ${ruleHelp ? `<div class="wcag-info-row"><span class="wcag-info-label">Rule Name:</span> <span class="wcag-info-val">${e(ruleHelp)}</span></div>` : ''}
        ${ruleId ? `<div class="wcag-info-row"><span class="wcag-info-label">Rule ID:</span> <code>${e(ruleId)}</code></div>` : ''}
        ${ruleDesc ? `<div class="wcag-info-row"><span class="wcag-info-label">Explanation:</span> <span>${e(ruleDesc)}</span></div>` : ''}
        ${tagsHtml}
      </div>
    </details>`;
}

const IMPACT_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3 };

// Chevron SVG
const CHEVRON_SVG = `<svg class="chevron-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

// Helper to build collapsible card inside a section
function buildCard(id, headerContent, bodyContent, isExpanded = false) {
  return `
    <div class="accordion-item" id="item-${id}">
      <button type="button" class="accordion-header card-accordion-header" id="btn-${id}" aria-expanded="${isExpanded}" aria-controls="body-${id}">
        <div class="accordion-header-main">${headerContent}</div>
        ${CHEVRON_SVG}
      </button>
      <div id="body-${id}" class="accordion-body card-accordion-body" ${isExpanded ? '' : 'hidden'}>
        <div class="accordion-body-inner">${bodyContent}</div>
      </div>
    </div>`;
}

// Helper to build major section accordion
function buildSectionAccordion(id, titleText, badgeText, bodyContent, isExpanded = true) {
  return `
    <section class="report-section accordion-section" id="${id}">
      <button type="button" class="accordion-header section-header-btn" id="btn-sec-${id}" aria-expanded="${isExpanded}" aria-controls="sec-body-${id}">
        <div class="section-header-title-wrap">
          <h2 class="section-heading">${titleText}</h2>
          ${badgeText ? `<span class="section-count-badge">${badgeText}</span>` : ''}
        </div>
        ${CHEVRON_SVG}
      </button>
      <div id="sec-body-${id}" class="accordion-body section-body" ${isExpanded ? '' : 'hidden'}>
        <div class="accordion-body-inner section-body-inner">
          ${bodyContent}
        </div>
      </div>
    </section>`;
}

// ── Build Report ──────────────────────────────────────────────────────────────
function loadAndBuildReport() {
  const container = document.getElementById('report');

  function renderEmpty() {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <h2>No Audit Data Available</h2>
        <p>Run an audit from the SiteAudit Pro extension popup first, then open this report.</p>
      </div>`;
  }

  if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
    if (window.mockLatestReport) {
      renderReportWithData(window.mockLatestReport);
      return;
    }
    renderEmpty();
    return;
  }

  chrome.storage.local.get('latestReport', ({ latestReport }) => {
    const reportData = latestReport || window.mockLatestReport;
    if (!reportData) {
      renderEmpty();
      return;
    }
    renderReportWithData(reportData);
  });
}

function renderReportWithData(latestReport) {
  const container = document.getElementById('report');
  const { url, hostname, pageTitle, auditedAt, performance: perf, accessibility, seo, scores } = latestReport;
  const { getMetricRating, PERF_THRESHOLDS } = window.SiteAuditScoring;
  const reportDate = new Date(auditedAt).toLocaleString();

  // Sort violations by severity
  const sortedViolations = [...(accessibility.violations || [])].sort(
    (a, b) => (IMPACT_ORDER[a.impact] ?? 4) - (IMPACT_ORDER[b.impact] ?? 4)
  );

  // Executive Header (Coherent Single Header)
  const executiveHeaderHtml = `
    <header class="report-header">
      <div class="report-header-left">
        <div class="report-brand-row">
          <img class="report-brand-logo" src="icons/icon48.png" alt="SiteAudit Pro logo" />
          <div class="brand-titles-wrap">
            <span class="report-brand">SiteAudit Pro</span>
            <span class="report-subbrand">by FarhanCodeSpace</span>
          </div>
        </div>
        <h1 class="report-doc-title">Technical Audit Report</h1>
        <div class="report-meta-grid">
          <div class="meta-item"><span class="meta-key">Audited URL:</span><span class="meta-val">${e(url)}</span></div>
          <div class="meta-item"><span class="meta-key">Page Title:</span><span class="meta-val">${e(pageTitle) || '<em>No title detected</em>'}</span></div>
          <div class="meta-item"><span class="meta-key">Audit Timestamp:</span><span class="meta-val">${e(reportDate)}</span></div>
        </div>
      </div>
      <div class="report-header-right">
        <div class="header-score-card ${scoreClass(scores.overall)}">
          <span class="header-score-val">${e(String(scores.overall))}</span>
          <span class="header-score-lbl">${e(scoreRatingText(scores.overall))}</span>
          <span class="header-score-sub">Overall Score</span>
        </div>
      </div>
    </header>`;

  // Quick Navigation Bar
  const quickNavHtml = `
    <nav class="quick-nav no-print" aria-label="Report section navigation">
      <a href="#summary" class="nav-link">Summary</a>
      <a href="#a11y" class="nav-link">Accessibility</a>
      <a href="#manual-review" class="nav-link">Manual Review</a>
      <a href="#perf" class="nav-link">Performance</a>
      <a href="#seo" class="nav-link">SEO</a>
      <a href="#recommendations" class="nav-link">Recommendations</a>
    </nav>`;

  // Print Action Toolbar (Two clearly separated actions)
  const printToolbarHtml = `
    <div class="print-action-bar no-print">
      <div class="print-toolbar-buttons">
        <button id="printReport" class="btn btn-secondary" type="button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="6 9 6 2 18 2 18 9"></polyline>
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
            <rect x="6" y="14" width="12" height="8"></rect>
          </svg>
          <span>Print Report</span>
        </button>
        <button id="downloadPdf" class="btn btn-primary" type="button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          <span>Download PDF</span>
        </button>
      </div>
      <span class="print-toolbar-hint">Download PDF creates a copy of this report without opening the print dialog.</span>
    </div>`;

  // Executive Summary Body Content
  const summaryBodyHtml = `
    <div class="score-grid">
      <div class="score-card ${scoreClass(scores.overall)}">
        <span class="score-val">${e(String(scores.overall))}</span>
        <span class="score-card-rating">${e(scoreRatingText(scores.overall))}</span>
        <span class="score-lbl">Overall Score</span>
      </div>
      <div class="score-card ${scoreClass(scores.accessibility)}">
        <span class="score-val">${e(String(scores.accessibility))}</span>
        <span class="score-card-rating">${e(scoreRatingText(scores.accessibility))}</span>
        <span class="score-lbl">Accessibility</span>
      </div>
      <div class="score-card ${scoreClass(scores.performance)}">
        <span class="score-val">${e(String(scores.performance))}</span>
        <span class="score-card-rating">${e(scoreRatingText(scores.performance))}</span>
        <span class="score-lbl">Performance</span>
      </div>
      <div class="score-card ${scoreClass(scores.seo)}">
        <span class="score-val">${e(String(scores.seo))}</span>
        <span class="score-card-rating">${e(scoreRatingText(scores.seo))}</span>
        <span class="score-lbl">SEO &amp; Quality</span>
      </div>
    </div>

    <div class="exec-summary-narrative">
      <h3 class="sub-section-title">Audit Overview</h3>
      <p class="summary-paragraph">
        This technical report details the automated quality audit conducted on <strong>${e(hostname || url)}</strong> on ${e(reportDate)}. 
        The overall page quality rating is <strong>${e(scoreRatingText(scores.overall))}</strong> with a score of <strong>${e(String(scores.overall))}/100</strong>.
      </p>

      <div class="summary-grid-highlights">
        <div class="summary-highlight-item">
          <span class="highlight-label">Accessibility</span>
          <span class="highlight-val">${e(String(accessibility.violationCount))} violations, ${e(String(accessibility.incompleteCount))} for manual review</span>
        </div>
        <div class="summary-highlight-item">
          <span class="highlight-label">Performance</span>
          <span class="highlight-val">FCP: ${perf.fcp !== null ? perf.fcp + ' ms' : 'N/A'}, LCP: ${perf.lcp !== null ? perf.lcp + ' ms' : 'N/A'}</span>
        </div>
        <div class="summary-highlight-item">
          <span class="highlight-label">SEO Findings</span>
          <span class="highlight-val">${e(String(seo.findings.filter(f => f.category === 'error').length))} errors, ${e(String(seo.findings.filter(f => f.category === 'warning').length))} warnings</span>
        </div>
      </div>
    </div>

    <div class="score-note">
      <strong>SiteAudit Pro Methodology:</strong> Scores are calculated using transparent weighted scoring
      based on local axe-core audit data and browser Performance API measurements (Accessibility 35%, Performance 35%, SEO 30%).
    </div>`;

  const summarySectionHtml = buildSectionAccordion('summary', 'Executive Summary', '', summaryBodyHtml, true);

  // Section: Accessibility (Automated Violations)
  const a11yStatsHtml = `
    <div class="summary-stats">
      <div class="stat-box stat-error">
        <span class="stat-num">${e(String(accessibility.violationCount))}</span>
        <span class="stat-lbl">Violations</span>
      </div>
      <div class="stat-box stat-warn">
        <span class="stat-num">${e(String(accessibility.incompleteCount))}</span>
        <span class="stat-lbl">Needs Review</span>
      </div>
      <div class="stat-box stat-pass">
        <span class="stat-num">${e(String(accessibility.passCount))}</span>
        <span class="stat-lbl">Passed Rules</span>
      </div>
    </div>`;

  const violationsCardsHtml = sortedViolations.length === 0
    ? `<p class="no-issues">No automated accessibility violations detected. Automated scans evaluate key WCAG requirements; manual testing is recommended for full compliance.</p>`
    : sortedViolations.map((v, idx) => {
        const badgeCls = `badge-${e(v.impact)}`;
        const header = `
          <div class="item-title-row">
            <span class="badge ${badgeCls}">${e(v.impact)}</span>
            <span class="item-title">${e(v.help)}</span>
            <span class="item-count-tag">${e(String(v.affectedCount))} element(s)</span>
          </div>`;

        const wcagTags = (v.wcag || []).length > 0
          ? `<div class="wcag-tags">${v.wcag.map(t => `<span class="wcag-tag">${e(t)}</span>`).join('')}</div>`
          : '';

        const nodesHtml = (v.nodes || []).map(n => `
          <div class="node-sample">
            ${n.selector ? `<div class="node-selector"><code>${e(n.selector)}</code></div>` : ''}
            ${n.html     ? `<div class="node-html"><pre><code>${e(n.html)}</code></pre></div>` : ''}
          </div>`).join('');

        const body = `
          <p class="item-desc">${e(v.description)}</p>
          ${wcagTags}
          <div class="node-list">
            <h4 class="sub-heading">Affected Elements:</h4>
            ${nodesHtml}
          </div>
          ${renderWcagGuidance(v)}`;

        return buildCard(`viol-${idx}`, header, body, false);
      }).join('');

  const a11yBodyContent = `
    ${a11yStatsHtml}
    <h3 class="sub-section-title">Automated WCAG Violations <span class="count-badge">${e(String(accessibility.violationCount))}</span></h3>
    <div class="accordion-list">${violationsCardsHtml}</div>`;

  const a11ySectionHtml = buildSectionAccordion('a11y', 'Accessibility (axe-core)', `${accessibility.violationCount} Violations`, a11yBodyContent, true);

  // Section: Manual Review
  const incompleteCardsHtml = (!accessibility.incomplete || accessibility.incomplete.length === 0)
    ? `<p class="no-issues">No accessibility items currently require manual review.</p>`
    : accessibility.incomplete.map((v, idx) => {
        const header = `
          <div class="item-title-row">
            <span class="badge badge-incomplete">Needs Review</span>
            <span class="item-title">${e(v.help)}</span>
            <span class="item-count-tag">${e(String(v.affectedCount))} element(s)</span>
          </div>`;

        const body = `
          <p class="item-desc">${e(v.description)}</p>
          ${renderWcagGuidance(v)}`;

        return buildCard(`incomp-${idx}`, header, body, false);
      }).join('');

  const manualReviewBodyContent = `
    <p class="section-note">
      Automated testing cannot evaluate all WCAG guidelines. The following items require human verification with assistive technology to confirm accessibility compliance.
    </p>
    <div class="accordion-list">${incompleteCardsHtml}</div>`;

  const manualReviewSectionHtml = buildSectionAccordion('manual-review', 'Manual Review Items', `${accessibility.incompleteCount} Items`, manualReviewBodyContent, true);

  // Section: Performance
  function metricRow(label, metric, value, unitFn, benchmark) {
    const rating = getMetricRating(metric, value);
    const t = PERF_THRESHOLDS[metric] || {};
    const benchmarkText = t.good ? `Good ≤ ${t.good}${t.unit}, Poor > ${t.poor}${t.unit}` : (benchmark || 'Standard');
    return `
      <tr>
        <td class="metric-name">${e(label)}</td>
        <td class="metric-val">${unitFn(value)}</td>
        <td>${ratingBadge(rating)}</td>
        <td class="bench-text">${e(benchmarkText)}</td>
      </tr>`;
  }

  const totalResKB = (perf.jsKB || 0) + (perf.cssKB || 0) + (perf.imgKB || 0) + (perf.fontKB || 0);
  const jsPct   = totalResKB > 0 ? Math.round(((perf.jsKB || 0) / totalResKB) * 100) : 0;
  const cssPct  = totalResKB > 0 ? Math.round(((perf.cssKB || 0) / totalResKB) * 100) : 0;
  const imgPct  = totalResKB > 0 ? Math.round(((perf.imgKB || 0) / totalResKB) * 100) : 0;
  const fontPct = totalResKB > 0 ? Math.round(((perf.fontKB || 0) / totalResKB) * 100) : 0;

  const resourceVisualBarHtml = totalResKB > 0 ? `
    <div class="resource-visual-bar" aria-label="Resource breakdown visual bar">
      <div class="res-bar-segment res-seg-js" style="width: ${jsPct}%;" title="JS: ${jsPct}%"></div>
      <div class="res-bar-segment res-seg-css" style="width: ${cssPct}%;" title="CSS: ${cssPct}%"></div>
      <div class="res-bar-segment res-seg-img" style="width: ${imgPct}%;" title="Images: ${imgPct}%"></div>
      <div class="res-bar-segment res-seg-font" style="width: ${fontPct}%;" title="Fonts: ${fontPct}%"></div>
    </div>` : '';

  const resourceBreakdownHtml = `
    ${resourceVisualBarHtml}
    <div class="resource-breakdown-grid">
      <div class="res-card"><span class="res-color-dot dot-js"></span><span class="res-type">JavaScript (${jsPct}%)</span><span class="res-val">${fmtKB(perf.jsKB)}</span></div>
      <div class="res-card"><span class="res-color-dot dot-css"></span><span class="res-type">CSS (${cssPct}%)</span><span class="res-val">${fmtKB(perf.cssKB)}</span></div>
      <div class="res-card"><span class="res-color-dot dot-img"></span><span class="res-type">Images (${imgPct}%)</span><span class="res-val">${fmtKB(perf.imgKB)}</span></div>
      <div class="res-card"><span class="res-color-dot dot-font"></span><span class="res-type">Fonts (${fontPct}%)</span><span class="res-val">${fmtKB(perf.fontKB)}</span></div>
    </div>`;

  const largeResourcesContent = (perf.largeResources && perf.largeResources.length > 0)
    ? `<table class="metric-table">
        <thead><tr><th>Resource URL</th><th>Type</th><th>Transfer Size</th></tr></thead>
        <tbody>
          ${perf.largeResources.map(r =>
            `<tr><td class="res-url"><code>${e(r.url)}</code></td><td>${e(r.type)}</td><td>${e(String(r.sizeKB))} KB</td></tr>`
          ).join('')}
        </tbody>
      </table>`
    : `<p class="no-issues">No individual resources exceeding 100 KB detected.</p>`;

  const largeResHeader = `
    <div class="item-title-row">
      <span class="item-title">Large Resources (&gt; 100 KB)</span>
      <span class="item-count-tag">${e(String(perf.largeResources ? perf.largeResources.length : 0))} items</span>
    </div>`;

  const largeResCardHtml = buildCard('large-res', largeResHeader, largeResourcesContent, false);

  const perfBodyContent = `
    <p class="section-note">
      Performance metrics are measured directly from your browser session using standard Navigation &amp; Resource Timing APIs.
    </p>

    <h3 class="sub-section-title">Core Web Vitals</h3>
    <div class="table-wrap">
      <table class="metric-table">
        <thead><tr><th>Metric</th><th>Value</th><th>Rating</th><th>Threshold</th></tr></thead>
        <tbody>
          ${metricRow('First Contentful Paint (FCP)', 'fcp',  perf.fcp,  fmtMs, '')}
          ${metricRow('Largest Contentful Paint (LCP)', 'lcp', perf.lcp,  fmtMs, '')}
          ${metricRow('Cumulative Layout Shift (CLS)', 'cls',  perf.cls,  v => fmt(v, ''), '')}
          ${metricRow('Time to First Byte (TTFB)', 'ttfb', perf.ttfb,  fmtMs, '')}
        </tbody>
      </table>
    </div>

    <h3 class="sub-section-title">Navigation Timing</h3>
    <div class="table-wrap">
      <table class="metric-table">
        <thead><tr><th>Metric</th><th>Value</th><th>Rating</th><th>Threshold</th></tr></thead>
        <tbody>
          ${metricRow('DOM Content Loaded', 'dcl',  perf.dcl,  fmtMs, '')}
          ${metricRow('Page Load Complete', 'load', perf.load, fmtMs, '')}
        </tbody>
      </table>
    </div>

    <h3 class="sub-section-title">Resource Transfer Breakdown</h3>
    ${resourceBreakdownHtml}

    <div class="accordion-list" style="margin-top: 16px;">
      ${largeResCardHtml}
    </div>`;

  const perfSectionHtml = buildSectionAccordion('perf', 'Performance (Browser API)', `Score: ${scores.performance}`, perfBodyContent, true);

  // Section: SEO & Page Structure
  const seoFindings = seo.findings || [];
  const seoErrors   = seoFindings.filter(f => f.category === 'error');
  const seoWarnings = seoFindings.filter(f => f.category === 'warning');
  const seoInfos    = seoFindings.filter(f => f.category === 'info');
  const seoPasses   = seoFindings.filter(f => f.category === 'pass');

  const seoRowsHtml = [...seoErrors, ...seoWarnings, ...seoInfos, ...seoPasses].map((f, idx) => {
    const icon = seoIcon(f.category);
    const header = `
      <div class="seo-row-header">
        ${icon}
        <span class="seo-check-name">${e(f.label)}</span>
        <span class="seo-check-detail">${e(f.detail)}</span>
      </div>`;

    const body = `
      <div class="seo-detail-box">
        <p><strong>Check:</strong> ${e(f.label)}</p>
        <p><strong>Result:</strong> ${e(f.detail)}</p>
        <p><strong>Category:</strong> ${e(f.category)}</p>
      </div>`;

    return buildCard(`seo-${idx}`, header, body, false);
  }).join('');

  const seoBodyContent = `
    <div class="summary-stats">
      <div class="stat-box stat-error"><span class="stat-num">${e(String(seoErrors.length))}</span><span class="stat-lbl">Errors</span></div>
      <div class="stat-box stat-warn"><span class="stat-num">${e(String(seoWarnings.length))}</span><span class="stat-lbl">Warnings</span></div>
      <div class="stat-box stat-info"><span class="stat-num">${e(String(seoInfos.length))}</span><span class="stat-lbl">Info</span></div>
      <div class="stat-box stat-pass"><span class="stat-num">${e(String(seoPasses.length))}</span><span class="stat-lbl">Passed</span></div>
    </div>
    <div class="accordion-list">${seoRowsHtml || '<p class="no-issues">No SEO findings detected.</p>'}</div>`;

  const seoSectionHtml = buildSectionAccordion('seo', 'SEO &amp; Page Structure', `${seoErrors.length} Errors`, seoBodyContent, true);

  // Section: Recommendations
  const recommendations = [];

  sortedViolations.forEach(v => {
    const priority =
      v.impact === 'critical' ? 'Critical' :
      v.impact === 'serious'  ? 'High' :
      v.impact === 'moderate' ? 'Medium' : 'Low';
    recommendations.push({
      priority,
      source: 'Accessibility',
      title: v.help,
      detail: `${v.affectedCount} element(s) affected. ${v.description}`,
      ruleObj: v,
    });
  });

  seoFindings.filter(f => f.category === 'error' || f.category === 'warning').forEach(f => {
    recommendations.push({
      priority: f.category === 'error' ? 'High' : 'Medium',
      source: 'SEO',
      title: f.label,
      detail: f.detail,
      ruleObj: null,
    });
  });

  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  recommendations.sort((a, b) => (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4));

  const recsCardsHtml = recommendations.length === 0
    ? `<p class="no-issues">No high-priority recommendations detected.</p>`
    : recommendations.map((r, idx) => {
        const header = `
          <div class="item-title-row">
            <span class="badge priority-${e(r.priority.toLowerCase())}">${e(r.priority)}</span>
            <span class="badge badge-source">${e(r.source)}</span>
            <span class="item-title">${e(r.title)}</span>
          </div>`;

        const body = `
          <p class="item-desc">${e(r.detail)}</p>
          ${r.ruleObj ? renderWcagGuidance(r.ruleObj) : ''}`;

        return buildCard(`rec-${idx}`, header, body, false);
      }).join('');

  const recsBodyContent = `
    <p class="section-note">Actionable web quality improvements ordered by priority and estimated impact.</p>
    <div class="accordion-list">${recsCardsHtml}</div>`;

  const recsSectionHtml = buildSectionAccordion('recommendations', 'Prioritized Recommendations', `${recommendations.length} Actions`, recsBodyContent, true);

  // Section: Footer
  const footerHtml = `
    <footer class="report-footer">
      <p>
        Generated by <strong>SiteAudit Pro</strong> by FarhanCodeSpace on ${e(reportDate)}.
      </p>
      <p class="footer-sub-text">
        Accessibility checks powered by local axe-core. Performance metrics provided by Browser API. Built by FarhanCodeSpace.
      </p>
    </footer>`;

  // Assemble Document
  container.innerHTML = `
    ${executiveHeaderHtml}
    ${quickNavHtml}
    ${printToolbarHtml}
    ${summarySectionHtml}
    ${a11ySectionHtml}
    ${manualReviewSectionHtml}
    ${perfSectionHtml}
    ${seoSectionHtml}
    ${recsSectionHtml}
    ${footerHtml}
  `;

  if (pageTitle) {
    document.title = 'SiteAudit Pro - ' + pageTitle.slice(0, 80);
  }

  // Attach Accordion Toggle Handlers & Report Action Handlers
  initAccordionHandlers();
  initReportActionHandlers(latestReport);
}

function initAccordionHandlers() {
  const headers = document.querySelectorAll('.accordion-header');
  headers.forEach(btn => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      const targetId = btn.getAttribute('aria-controls');
      const bodyEl = targetId ? document.getElementById(targetId) : null;

      btn.setAttribute('aria-expanded', !expanded);
      if (bodyEl) {
        bodyEl.hidden = expanded;
      }
    });

    // Keyboard navigation (Enter & Space supported natively on <button>)
    btn.addEventListener('keydown', (evt) => {
      if (evt.key === ' ' || evt.key === 'Enter') {
        if (evt.key === ' ') evt.preventDefault();
      }
    });
  });
}

// ── Print DOM State Manager ──────────────────────────────────────────────────
// Temporarily prepares DOM before printing and restores initial state afterward
function preparePrintState() {
  const savedState = {
    accordions: [],
    details: []
  };

  // Save accordion states and expand all
  document.querySelectorAll('.accordion-header').forEach(btn => {
    const targetId = btn.getAttribute('aria-controls');
    const bodyEl = targetId ? document.getElementById(targetId) : null;
    savedState.accordions.push({
      btn,
      bodyEl,
      expanded: btn.getAttribute('aria-expanded'),
      hidden: bodyEl ? bodyEl.hidden : null
    });
    btn.setAttribute('aria-expanded', 'true');
    if (bodyEl) {
      bodyEl.hidden = false;
    }
  });

  // Save details states and open all
  document.querySelectorAll('details.wcag-guidance-box').forEach(det => {
    savedState.details.push({
      det,
      open: det.open
    });
    det.open = true;
  });

  return savedState;
}

function restorePrintState(savedState) {
  if (!savedState) return;

  if (savedState.accordions) {
    savedState.accordions.forEach(({ btn, bodyEl, expanded, hidden }) => {
      if (btn) btn.setAttribute('aria-expanded', expanded);
      if (bodyEl && hidden !== null) bodyEl.hidden = hidden;
    });
  }

  if (savedState.details) {
    savedState.details.forEach(({ det, open }) => {
      if (det) det.open = open;
    });
  }
}

let activePrintSavedState = null;

window.addEventListener('beforeprint', () => {
  if (!activePrintSavedState) {
    activePrintSavedState = preparePrintState();
  }
});

window.addEventListener('afterprint', () => {
  if (activePrintSavedState) {
    restorePrintState(activePrintSavedState);
    activePrintSavedState = null;
  }
});

function initReportActionHandlers(reportData) {
  const printBtn = document.getElementById('printReport');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      const saved = preparePrintState();
      try {
        window.print();
      } finally {
        setTimeout(() => {
          restorePrintState(saved);
        }, 500);
      }
    });
  }

  const downloadBtn = document.getElementById('downloadPdf');
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      generateAndDownloadPdf(reportData);
    });
  }
}

loadAndBuildReport();

// ── Direct PDF Generation Implementation ──────────────────────────────────────
function generateAndDownloadPdf(reportData) {
  if (!reportData) return;

  const jspdfModule = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf : (window.jsPDF ? { jsPDF: window.jsPDF } : null);
  if (!jspdfModule || !jspdfModule.jsPDF) {
    console.error('jsPDF library is not loaded');
    alert('PDF generator library is not loaded.');
    return;
  }

  const { jsPDF } = jspdfModule;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  // A4 Measurements in points (pt)
  const pageWidth    = 595.28;
  const pageHeight   = 841.89;
  const marginLeft   = 40;
  const marginRight  = 40;
  const marginTop    = 40;
  const marginBottom = 40;
  const footerHeight = 32;

  const contentWidth = pageWidth - marginLeft - marginRight; // 515.28

  const PAGE_TOP    = 52;  // Below header on continuation pages
  const PAGE_BOTTOM = pageHeight - marginBottom - footerHeight; // 769.89 pt

  let y = marginTop;
  let currentPage = 1;

  // Colors
  const COLOR_PRIMARY    = [15, 23, 42];     // Dark Navy #0f172a
  const COLOR_SECONDARY  = [30, 41, 59];     // Slate #1e293b
  const COLOR_MUTED      = [100, 116, 139];  // Gray #64748b
  const COLOR_ACCENT     = [14, 165, 233];   // Sky blue #0ea5e9
  const COLOR_BORDER     = [226, 232, 240];  // Border #e2e8f0
  const COLOR_BG_LIGHT   = [248, 250, 252];  // #f8fafc
  const COLOR_BG_HEADER  = [241, 245, 249];  // #f1f5f9

  const COLOR_GOOD = [21, 128, 61];   // Green #15803d
  const COLOR_MID  = [217, 119, 6];   // Amber #d97706
  const COLOR_BAD  = [220, 38, 38];   // Red #dc2626
  const COLOR_INFO = [37, 99, 235];   // Blue #2563eb

  function getScoreColor(score) {
    if (score >= 90) return COLOR_GOOD;
    if (score >= 50) return COLOR_MID;
    return COLOR_BAD;
  }

  function getScoreRating(score) {
    if (score >= 90) return 'Good';
    if (score >= 50) return 'Needs Improvement';
    return 'Poor';
  }

  const { url, hostname, pageTitle, auditedAt, performance: perf, accessibility, seo, scores } = reportData;
  const reportDate = new Date(auditedAt).toLocaleString();

  let rawHost = hostname || 'report';
  if (!rawHost && url) {
    try { rawHost = new URL(url).hostname || 'report'; } catch (_) { rawHost = 'report'; }
  }
  const cleanHost = String(rawHost)
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'report';

  // Continuation Header
  function drawPageHeader() {
    doc.setFillColor(...COLOR_ACCENT);
    doc.rect(marginLeft, 18, contentWidth, 2.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text('SiteAudit Pro', marginLeft, 32);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(`Technical Audit Report  •  ${cleanHost}`, marginLeft + 72, 32);

    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.5);
    doc.line(marginLeft, 38, pageWidth - marginRight, 38);
  }

  function ensureSpace(neededHeight) {
    if (y + neededHeight > PAGE_BOTTOM) {
      doc.addPage();
      currentPage++;
      drawPageHeader();
      y = PAGE_TOP;
      return true;
    }
    return false;
  }

  // ── Cover Header (Page 1) ──────────────────────────────────────────────────
  doc.setFillColor(...COLOR_ACCENT);
  doc.rect(marginLeft, y, contentWidth, 3.5, 'F');
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text('SiteAudit Pro', marginLeft, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_MUTED);
  doc.text('Built by FarhanCodeSpace', marginLeft + 150, y - 2);
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLOR_SECONDARY);
  doc.text('Technical Audit Report', marginLeft, y);
  y += 12;

  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.75);
  doc.line(marginLeft, y, pageWidth - marginRight, y);
  y += 14;

  // ── Metadata Card (Dynamic Height Calculation) ────────────────────────────
  doc.setFontSize(8.5);
  const metaLabelX = marginLeft + 12;
  const metaValueX = marginLeft + 92;
  const metaValueW = contentWidth - 104;

  const urlText    = url || 'N/A';
  const titleText  = pageTitle || 'No title detected';

  const urlWrapped   = doc.splitTextToSize(urlText, metaValueW);
  const titleWrapped = doc.splitTextToSize(titleText, metaValueW);

  const metaLineH = 12;
  const metaPad   = 10;
  const metaBoxH  = metaPad + (urlWrapped.length * metaLineH) + 4 + (titleWrapped.length * metaLineH) + 4 + metaLineH + metaPad;

  doc.setFillColor(...COLOR_BG_LIGHT);
  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.6);
  doc.roundedRect(marginLeft, y, contentWidth, metaBoxH, 4, 4, 'FD');

  let metaY = y + metaPad + 9;

  // URL Row
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLOR_SECONDARY);
  doc.text('Audited URL:', metaLabelX, metaY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_MUTED);
  doc.text(urlWrapped, metaValueX, metaY);
  metaY += urlWrapped.length * metaLineH + 4;

  // Page Title Row
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLOR_SECONDARY);
  doc.text('Page Title:', metaLabelX, metaY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_MUTED);
  doc.text(titleWrapped, metaValueX, metaY);
  metaY += titleWrapped.length * metaLineH + 4;

  // Timestamp Row
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLOR_SECONDARY);
  doc.text('Audit Timestamp:', metaLabelX, metaY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_MUTED);
  doc.text(reportDate, metaValueX, metaY);

  y += metaBoxH + 16;

  // ── Executive Score Cards ──────────────────────────────────────────────────
  ensureSpace(72);

  const cardGap = 10;
  const cardWidth = (contentWidth - cardGap * 3) / 4;
  const cardHeight = 60;

  const scoreItems = [
    { label: 'Overall Score', score: scores.overall },
    { label: 'Accessibility', score: scores.accessibility },
    { label: 'Performance', score: scores.performance },
    { label: 'SEO & Quality', score: scores.seo }
  ];

  scoreItems.forEach((item, idx) => {
    const cardX = marginLeft + idx * (cardWidth + cardGap);
    const color = getScoreColor(item.score);
    const rating = getScoreRating(item.score);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.6);
    doc.roundedRect(cardX, y, cardWidth, cardHeight, 4, 4, 'FD');

    doc.setFillColor(...color);
    doc.rect(cardX, y, cardWidth, 3, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...color);
    doc.text(String(item.score), cardX + cardWidth / 2, y + 24, { align: 'center' });

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...color);
    doc.text(rating, cardX + cardWidth / 2, y + 38, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(item.label, cardX + cardWidth / 2, y + 51, { align: 'center' });
  });

  y += cardHeight + 18;

  let _sectionCount = 0;

  function drawSectionHeading(title, badgeText = '') {
    if (_sectionCount > 0) y += 12;
    _sectionCount++;

    ensureSpace(38);

    doc.setFillColor(...COLOR_BG_HEADER);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.5);
    doc.rect(marginLeft, y, contentWidth, 24, 'FD');

    doc.setFillColor(...COLOR_ACCENT);
    doc.rect(marginLeft, y, 4, 24, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text(title, marginLeft + 12, y + 16);

    if (badgeText) {
      const titleW = doc.getTextWidth(title);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLOR_MUTED);
      doc.text(`— ${badgeText}`, marginLeft + 12 + titleW + 6, y + 16);
    }

    y += 24 + 10;
  }

  // 1. Executive Summary
  drawSectionHeading('1. Executive Summary');

  ensureSpace(40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_SECONDARY);

  const hostDisp = hostname || url || 'page';
  const overviewText = `This technical report details the automated quality audit conducted on ${hostDisp} on ${reportDate}. The overall page quality rating is ${getScoreRating(scores.overall)} with a score of ${scores.overall}/100 based on local axe-core accessibility analysis, browser Performance API timing metrics, and automated SEO rule evaluations.`;

  const summaryLines = doc.splitTextToSize(overviewText, contentWidth);
  doc.text(summaryLines, marginLeft, y);
  y += summaryLines.length * 12 + 10;

  ensureSpace(48);
  doc.setFillColor(...COLOR_BG_LIGHT);
  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.5);
  doc.roundedRect(marginLeft, y, contentWidth, 42, 4, 4, 'FD');

  const highlightY = y + 15;
  const hColW = contentWidth / 3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text('Accessibility:', marginLeft + 10, highlightY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_MUTED);
  doc.text(`${accessibility.violationCount} violations, ${accessibility.incompleteCount} review items`, marginLeft + 10, highlightY + 13);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text('Performance:', marginLeft + hColW, highlightY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_MUTED);
  const fcpDisp = perf.fcp !== null ? `${perf.fcp} ms` : 'N/A';
  const lcpDisp = perf.lcp !== null ? `${perf.lcp} ms` : 'N/A';
  doc.text(`FCP: ${fcpDisp} | LCP: ${lcpDisp}`, marginLeft + hColW, highlightY + 13);

  const seoErrCount = (seo.findings || []).filter(f => f.category === 'error').length;
  const seoWarnCount = (seo.findings || []).filter(f => f.category === 'warning').length;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text('SEO Findings:', marginLeft + hColW * 2, highlightY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_MUTED);
  doc.text(`${seoErrCount} errors, ${seoWarnCount} warnings`, marginLeft + hColW * 2, highlightY + 13);

  y += 50;

  // Methodology Note Container (Dynamic height calculation)
  const methLines = doc.splitTextToSize('Accessibility 35% (axe-core) • Performance 35% (Browser Performance API) • SEO & Quality 30% (automated rule evaluation)', contentWidth - 85);
  const noteLines = doc.splitTextToSize('Automated scans evaluate key WCAG requirements; manual testing is recommended for full compliance.', contentWidth - 20);

  const methBoxH = 10 + (methLines.length * 11) + 4 + (noteLines.length * 10) + 8;
  ensureSpace(methBoxH + 10);

  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(186, 230, 253);
  doc.setLineWidth(0.5);
  doc.roundedRect(marginLeft, y, contentWidth, methBoxH, 3, 3, 'FD');

  let methY = y + 11;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_SECONDARY);
  doc.text('Methodology:', marginLeft + 10, methY);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_MUTED);
  doc.text(methLines, marginLeft + 75, methY);
  methY += methLines.length * 11 + 4;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text(noteLines, marginLeft + 10, methY);

  y += methBoxH + 14;

  // 2. Accessibility
  const sortedViolations = [...(accessibility.violations || [])].sort(
    (a, b) => (IMPACT_ORDER[a.impact] ?? 4) - (IMPACT_ORDER[b.impact] ?? 4)
  );

  drawSectionHeading('2. Accessibility (axe-core)', `${accessibility.violationCount} Violations`);

  if (sortedViolations.length === 0) {
    ensureSpace(25);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_MUTED);
    doc.text('No automated accessibility violations detected.', marginLeft, y);
    y += 20;
  } else {
    sortedViolations.forEach((v) => {
      const helpWrapped = doc.splitTextToSize(v.help || v.id || 'Rule Violation', contentWidth - 140);
      const descLines   = doc.splitTextToSize(v.description || '', contentWidth - 24);
      
      const headerH = Math.max(22, helpWrapped.length * 11 + 8);
      const descH   = descLines.length * 11 + 6;
      
      let wcagH = 0;
      let wcagText = '';
      if (Array.isArray(v.wcag) && v.wcag.length > 0) {
        wcagText = `WCAG Criteria: ${v.wcag.join(', ')}`;
        const wcagLines = doc.splitTextToSize(wcagText, contentWidth - 24);
        wcagH = wcagLines.length * 10 + 6;
      }

      // Check space for card header + description
      ensureSpace(headerH + descH + wcagH + 16);

      const cardStartY = y;
      let badgeColor = COLOR_MUTED;
      if (v.impact === 'critical' || v.impact === 'serious') badgeColor = COLOR_BAD;
      else if (v.impact === 'moderate') badgeColor = COLOR_MID;

      doc.setFillColor(...COLOR_BG_LIGHT);
      doc.setDrawColor(...COLOR_BORDER);
      doc.setLineWidth(0.5);
      doc.roundedRect(marginLeft, cardStartY, contentWidth, headerH, 3, 3, 'FD');

      doc.setFillColor(...badgeColor);
      doc.roundedRect(marginLeft + 8, cardStartY + 4, 52, 14, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text((v.impact || 'rule').toUpperCase(), marginLeft + 34, cardStartY + 14, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text(helpWrapped, marginLeft + 66, cardStartY + 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLOR_MUTED);
      doc.text(`${v.affectedCount || 0} element(s)`, pageWidth - marginRight - 10, cardStartY + 14, { align: 'right' });

      y += headerH + 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLOR_SECONDARY);
      doc.text(descLines, marginLeft + 8, y);
      y += descH;

      if (wcagH > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...COLOR_MUTED);
        const wcagLines = doc.splitTextToSize(wcagText, contentWidth - 24);
        doc.text(wcagLines, marginLeft + 8, y);
        y += wcagH;
      }

      // Draw Affected Element Node Blocks (Selector & HTML Snippets)
      const sampleNodes = (v.nodes || []).slice(0, 3);
      if (sampleNodes.length > 0) {
        sampleNodes.forEach(n => {
          if (n.selector) {
            const selLines = doc.splitTextToSize(`Selector: ${n.selector}`, contentWidth - 28);
            const selH = selLines.length * 10 + 6;
            ensureSpace(selH + 4);

            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.4);
            doc.rect(marginLeft + 8, y, contentWidth - 16, selH, 'FD');

            doc.setFont('courier', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(30, 64, 175);
            doc.text(selLines, marginLeft + 14, y + 9);
            y += selH + 4;
          }
          if (n.html) {
            const htmlLines = doc.splitTextToSize(`Snippet: ${n.html}`, contentWidth - 28);
            const htmlH = htmlLines.length * 9 + 6;
            ensureSpace(htmlH + 4);

            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.4);
            doc.rect(marginLeft + 8, y, contentWidth - 16, htmlH, 'FD');

            doc.setFont('courier', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(71, 85, 105);
            doc.text(htmlLines, marginLeft + 14, y + 9);
            y += htmlH + 4;
          }
        });
      }

      y += 8;
    });
  }

  // 3. Manual Review
  drawSectionHeading('3. Manual Review Items', `${accessibility.incompleteCount} Items`);

  if (!accessibility.incomplete || accessibility.incomplete.length === 0) {
    ensureSpace(25);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_MUTED);
    doc.text('No accessibility items currently require manual review.', marginLeft, y);
    y += 24;
  } else {
    accessibility.incomplete.forEach((v, idx) => {
      const helpWrapped = doc.splitTextToSize(v.help || v.id || 'Manual Review Item', contentWidth - 110);
      const descLines   = doc.splitTextToSize(v.description || '', contentWidth - 24);
      const cardH = Math.max(32, 22 + helpWrapped.length * 11 + descLines.length * 10 + 8);

      ensureSpace(cardH + 6);

      const cStartY = y;

      doc.setFillColor(idx % 2 === 0 ? 252 : 248, idx % 2 === 0 ? 252 : 250, idx % 2 === 0 ? 255 : 253);
      doc.setDrawColor(...COLOR_BORDER);
      doc.setLineWidth(0.4);
      doc.roundedRect(marginLeft, cStartY, contentWidth, cardH, 3, 3, 'FD');

      doc.setFillColor(...COLOR_INFO);
      doc.rect(marginLeft, cStartY, 4, cardH, 'F');

      doc.setFillColor(...COLOR_INFO);
      doc.roundedRect(marginLeft + 10, cStartY + 7, 72, 14, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text('NEEDS REVIEW', marginLeft + 46, cStartY + 16, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLOR_MUTED);
      doc.text(`${v.affectedCount || 0} element(s)`, pageWidth - marginRight - 10, cStartY + 16, { align: 'right' });

      let insideY = cStartY + 10 + 14;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text(helpWrapped, marginLeft + 10, insideY);
      insideY += helpWrapped.length * 11 + 4;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLOR_SECONDARY);
      doc.text(descLines, marginLeft + 10, insideY);

      y = cStartY + cardH + 8;
    });
  }

  // 4. Performance
  drawSectionHeading('4. Performance (Browser API)', `Score: ${scores.performance}`);

  ensureSpace(20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text('Metrics captured via the browser Navigation & Resource Timing APIs during the audited session.', marginLeft, y);
  y += 14;

  // Multi-Page Table Component with Header Repeating
  function renderTable(headers, colWidths, rows) {
    const numCols = headers.length;
    const actualColWidths = colWidths || headers.map(() => contentWidth / numCols);

    const hdrH = 18;
    const cellPadV = 5;
    const lineH = 10;

    function drawTableHeader() {
      doc.setFillColor(...COLOR_PRIMARY);
      doc.rect(marginLeft, y, contentWidth, hdrH, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      let curX = marginLeft;
      headers.forEach((h, i) => {
        doc.text(String(h), curX + 6, y + 12);
        curX += actualColWidths[i];
      });
      y += hdrH;
    }

    ensureSpace(hdrH + 24);
    drawTableHeader();

    rows.forEach((row, rIdx) => {
      const cellWrapped = row.map((cell, cIdx) =>
        doc.splitTextToSize(String(cell != null ? cell : 'N/A'), actualColWidths[cIdx] - 12)
      );
      const maxLines = Math.max(...cellWrapped.map(lines => lines.length), 1);
      const rh = Math.max(maxLines * lineH + cellPadV * 2, 18);

      if (ensureSpace(rh)) {
        drawTableHeader();
      }

      doc.setFillColor(rIdx % 2 === 0 ? 255 : 248, rIdx % 2 === 0 ? 255 : 250, rIdx % 2 === 0 ? 255 : 252);
      doc.setDrawColor(...COLOR_BORDER);
      doc.setLineWidth(0.4);
      doc.rect(marginLeft, y, contentWidth, rh, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLOR_SECONDARY);

      let curX = marginLeft;
      cellWrapped.forEach((lines, cIdx) => {
        doc.text(lines, curX + 6, y + cellPadV + lineH * 0.75);
        curX += actualColWidths[cIdx];
      });

      y += rh;
    });

    y += 10;
  }

  function renderSubHeading(label) {
    ensureSpace(26);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.rect(marginLeft, y, contentWidth, 16, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_SECONDARY);
    doc.text(label, marginLeft + 8, y + 11);
    y += 16 + 6;
  }

  renderSubHeading('Core Web Vitals & Key Timings');

  const fmtMsVal = v => v !== null && v !== undefined ? `${v} ms` : 'N/A';
  const cwvRows = [
    ['First Contentful Paint (FCP)', fmtMsVal(perf.fcp), perf.fcp !== null && perf.fcp <= 1800 ? 'Good' : 'Needs Improvement', 'Good <= 1800 ms'],
    ['Largest Contentful Paint (LCP)', fmtMsVal(perf.lcp), perf.lcp !== null && perf.lcp <= 2500 ? 'Good' : 'Needs Improvement', 'Good <= 2500 ms'],
    ['Cumulative Layout Shift (CLS)', perf.cls !== null && perf.cls !== undefined ? String(perf.cls) : 'N/A', perf.cls !== null && perf.cls <= 0.1 ? 'Good' : 'Needs Improvement', 'Good <= 0.1'],
    ['Time to First Byte (TTFB)', fmtMsVal(perf.ttfb), perf.ttfb !== null && perf.ttfb <= 800 ? 'Good' : 'Needs Improvement', 'Good <= 800 ms'],
    ['DOM Content Loaded', fmtMsVal(perf.dcl), 'Standard', 'N/A'],
    ['Page Load Complete', fmtMsVal(perf.load), 'Standard', 'N/A'],
  ];

  renderTable(['Metric Name', 'Measured Value', 'Rating', 'Benchmark'], null, cwvRows);

  renderSubHeading('Resource Transfer Breakdown');
  y -= 2;

  const totalResKB = (perf.jsKB || 0) + (perf.cssKB || 0) + (perf.imgKB || 0) + (perf.fontKB || 0);
  const fmtKBVal = v => v !== null && v !== undefined ? (v >= 1024 ? `${(v / 1024).toFixed(1)} MB` : `${v} KB`) : 'N/A';

  const resRows = [
    ['JavaScript', fmtKBVal(perf.jsKB), totalResKB > 0 ? `${Math.round(((perf.jsKB || 0) / totalResKB) * 100)}%` : '0%'],
    ['CSS Stylesheets', fmtKBVal(perf.cssKB), totalResKB > 0 ? `${Math.round(((perf.cssKB || 0) / totalResKB) * 100)}%` : '0%'],
    ['Images', fmtKBVal(perf.imgKB), totalResKB > 0 ? `${Math.round(((perf.imgKB || 0) / totalResKB) * 100)}%` : '0%'],
    ['Fonts', fmtKBVal(perf.fontKB), totalResKB > 0 ? `${Math.round(((perf.fontKB || 0) / totalResKB) * 100)}%` : '0%'],
    ['Total Transfer Size', fmtKBVal(totalResKB), '100%']
  ];

  renderTable(['Resource Type', 'Transfer Size', 'Percentage'], null, resRows);

  if (Array.isArray(perf.largeResources) && perf.largeResources.length > 0) {
    renderSubHeading('Large Resources (> 100 KB)');
    y -= 2;

    const largeRows = perf.largeResources.slice(0, 15).map(r => [
      r.url || 'N/A',
      r.type || 'resource',
      `${r.sizeKB} KB`
    ]);

    const largeColWidths = [contentWidth * 0.65, contentWidth * 0.18, contentWidth * 0.17];
    renderTable(['Resource URL', 'Type', 'Size'], largeColWidths, largeRows);
  }

  // 5. SEO
  drawSectionHeading('5. SEO & Page Structure', `Score: ${scores.seo}`);

  const seoFindings = seo.findings || [];
  const SEO_CAT_ORDER = { error: 0, warning: 1, info: 2, pass: 3 };
  const sortedSeo = [...seoFindings].sort((a, b) => (SEO_CAT_ORDER[a.category] ?? 4) - (SEO_CAT_ORDER[b.category] ?? 4));

  if (sortedSeo.length === 0) {
    ensureSpace(25);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_MUTED);
    doc.text('No SEO findings recorded.', marginLeft, y);
    y += 24;
  } else {
    sortedSeo.forEach((f, idx) => {
      const labelWrapped  = doc.splitTextToSize(f.label  || 'SEO Check', contentWidth - 75);
      const detailWrapped = doc.splitTextToSize(f.detail || '', contentWidth - 24);

      const labelH = labelWrapped.length * 11;
      const detailH = (detailWrapped.length > 0 && detailWrapped[0]) ? detailWrapped.length * 10 + 4 : 0;
      const cardH = Math.max(32, 10 + labelH + detailH + 6);

      ensureSpace(cardH + 6);

      const seoCardY = y;

      let catColor = COLOR_MUTED;
      let catLabel = (f.category || 'info').toUpperCase();
      let cardAccent = COLOR_BORDER;
      if (f.category === 'error')        { catColor = COLOR_BAD;  cardAccent = COLOR_BAD;  }
      else if (f.category === 'warning') { catColor = COLOR_MID;  cardAccent = COLOR_MID;  }
      else if (f.category === 'pass')    { catColor = COLOR_GOOD; cardAccent = COLOR_GOOD; }
      else if (f.category === 'info')    { catColor = COLOR_INFO; cardAccent = COLOR_INFO; }

      const isEven = idx % 2 === 0;
      doc.setFillColor(isEven ? 255 : 250, isEven ? 255 : 251, isEven ? 255 : 253);
      doc.setDrawColor(...COLOR_BORDER);
      doc.setLineWidth(0.4);
      doc.roundedRect(marginLeft, seoCardY, contentWidth, cardH, 3, 3, 'FD');

      doc.setFillColor(...cardAccent);
      doc.rect(marginLeft, seoCardY, 4, cardH, 'F');

      doc.setFillColor(...catColor);
      doc.roundedRect(marginLeft + 10, seoCardY + 7, 52, 14, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text(catLabel, marginLeft + 36, seoCardY + 16, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text(labelWrapped, marginLeft + 68, seoCardY + 16);

      let contentY = seoCardY + 10 + labelH + 4;

      if (detailWrapped.length > 0 && detailWrapped[0]) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...COLOR_SECONDARY);
        doc.text(detailWrapped, marginLeft + 10, contentY);
      }

      y = seoCardY + cardH + 6;
    });
  }

  // 6. Recommendations
  const recommendations = [];

  sortedViolations.forEach(v => {
    const priority =
      v.impact === 'critical' ? 'Critical' :
      v.impact === 'serious'  ? 'High' :
      v.impact === 'moderate' ? 'Medium' : 'Low';
    recommendations.push({
      priority,
      source: 'Accessibility',
      title: v.help || v.id,
      detail: `${v.affectedCount || 0} element(s) affected. ${v.description || ''}`
    });
  });

  (seo.findings || []).filter(f => f.category === 'error' || f.category === 'warning').forEach(f => {
    recommendations.push({
      priority: f.category === 'error' ? 'High' : 'Medium',
      source: 'SEO',
      title: f.label || 'SEO Recommendation',
      detail: f.detail || ''
    });
  });

  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  recommendations.sort((a, b) => (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4));

  drawSectionHeading('6. Prioritized Recommendations', `${recommendations.length} Action Items`);

  ensureSpace(20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text('Actionable improvements ordered by priority and estimated impact.', marginLeft, y);
  y += 14;

  if (recommendations.length === 0) {
    ensureSpace(25);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_MUTED);
    doc.text('No high-priority recommendations detected.', marginLeft, y);
    y += 24;
  } else {
    recommendations.forEach((r) => {
      const titleWrapped  = doc.splitTextToSize(r.title || '', contentWidth - 125);
      const detailLines   = doc.splitTextToSize(r.detail || '', contentWidth - 24);

      const titleH = titleWrapped.length * 11;
      const detailH = (detailLines.length > 0 && detailLines[0]) ? detailLines.length * 10 + 4 : 0;
      const cardH = Math.max(34, 10 + titleH + detailH + 6);

      ensureSpace(cardH + 6);

      const recCardY = y;

      let prioColor = COLOR_MUTED;
      if (r.priority === 'Critical' || r.priority === 'High') prioColor = COLOR_BAD;
      else if (r.priority === 'Medium') prioColor = COLOR_MID;
      else if (r.priority === 'Low')    prioColor = COLOR_INFO;

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...COLOR_BORDER);
      doc.setLineWidth(0.4);
      doc.roundedRect(marginLeft, recCardY, contentWidth, cardH, 3, 3, 'FD');

      doc.setFillColor(...prioColor);
      doc.rect(marginLeft, recCardY, 4, cardH, 'F');

      doc.setFillColor(...prioColor);
      doc.roundedRect(marginLeft + 10, recCardY + 7, 52, 14, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text(r.priority.toUpperCase(), marginLeft + 36, recCardY + 16, { align: 'center' });

      doc.setFillColor(...COLOR_BG_HEADER);
      doc.setDrawColor(...COLOR_BORDER);
      doc.setLineWidth(0.4);
      doc.roundedRect(marginLeft + 68, recCardY + 7, 44, 14, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...COLOR_MUTED);
      doc.text(r.source.toUpperCase(), marginLeft + 90, recCardY + 16, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text(titleWrapped, marginLeft + 118, recCardY + 16);

      if (detailLines.length > 0 && detailLines[0]) {
        const detailY = recCardY + 10 + titleH + 4;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...COLOR_SECONDARY);
        doc.text(detailLines, marginLeft + 10, detailY);
      }

      y = recCardY + cardH + 6;
    });
  }

  // ── Footer & Page Numbers (Applied to ALL pages) ───────────────────────────
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.5);
    doc.line(marginLeft, pageHeight - 32, pageWidth - marginRight, pageHeight - 32);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text('SiteAudit Pro Technical Report • Built by FarhanCodeSpace', marginLeft, pageHeight - 18);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginRight, pageHeight - 18, { align: 'right' });
  }

  // Sanitized Filename
  const dateStr = new Date(auditedAt).toISOString().split('T')[0];
  const pdfFilename = `SiteAudit-Pro-${cleanHost}-${dateStr}.pdf`;

  // Trigger Download
  const pdfBlob = doc.output('blob');
  const blobUrl = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = pdfFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}
