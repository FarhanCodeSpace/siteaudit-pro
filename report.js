// report.js — SiteAudit Pro Audit Report
// ============================================================
// SECURITY: All page-controlled strings (URL, title, axe descriptions,
// selectors, HTML snippets, SEO finding details) are passed through
// escapeHtml() before any insertion into the document.
// This prevents XSS via malicious page content being reflected into the report.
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

// Short alias — used extensively below
const e = escapeHtml;

// ── Utility ───────────────────────────────────────────────────────────────────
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

function seoCategory(cat) {
  const map = {
    error:   ['seo-error',   '✗ Error'],
    warning: ['seo-warning', '⚠ Warning'],
    info:    ['seo-info',    'ℹ Info'],
    pass:    ['seo-pass',    '✓ Pass'],
  };
  const [cls, label] = map[cat] || ['seo-info', cat];
  return `<span class="seo-badge ${cls}">${label}</span>`;
}

const IMPACT_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3 };

// ── Build Report ──────────────────────────────────────────────────────────────
function loadAndBuildReport() {
  const container = document.getElementById('report');

  function renderEmpty() {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No audit data found</h2>
        <p>Run an audit from the SiteAudit Pro extension popup first, then open this page.</p>
      </div>`;
  }

  if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
    renderEmpty();
    return;
  }

  chrome.storage.local.get('latestReport', ({ latestReport }) => {
    if (!latestReport) {
      renderEmpty();
      return;
    }

  const { url, hostname, pageTitle, auditedAt, performance: perf, accessibility, seo, scores } = latestReport;
  const { getMetricRating, PERF_THRESHOLDS } = window.SiteAuditScoring;
  const reportDate = new Date(auditedAt).toLocaleString();

  // Sort violations by severity
  const sortedViolations = [...(accessibility.violations || [])].sort(
    (a, b) => (IMPACT_ORDER[a.impact] ?? 4) - (IMPACT_ORDER[b.impact] ?? 4)
  );

  // ── Quick Navigation Anchor Strip ──────────────────────────────────────────
  const quickNavHtml = `
    <nav class="quick-nav no-print" aria-label="Report section navigation">
      <a href="#summary" class="nav-link">Summary</a>
      <a href="#a11y" class="nav-link">Accessibility</a>
      <a href="#perf" class="nav-link">Performance</a>
      <a href="#seo" class="nav-link">SEO</a>
      <a href="#recommendations" class="nav-link">Recommendations</a>
    </nav>`;

  // ── Section: Header ─────────────────────────────────────────────────────────
  const headerHtml = `
    <div class="report-header">
      <div class="report-header-left">
        <div class="report-brand-row">
          <img class="report-brand-logo" src="icons/icon48.png" alt="" />
          <span class="report-brand">SiteAudit Pro</span>
        </div>
        <h1>Website Audit Report</h1>
        <div class="report-meta">
          <div class="meta-item"><span class="meta-key">URL</span><span class="meta-val">${e(url)}</span></div>
          <div class="meta-item"><span class="meta-key">Page Title</span><span class="meta-val">${e(pageTitle) || '<em>No title</em>'}</span></div>
          <div class="meta-item"><span class="meta-key">Audited</span><span class="meta-val">${e(reportDate)}</span></div>
        </div>
      </div>
      <div class="report-header-right">
        <div class="header-score-badge ${scoreClass(scores.overall)}">
          <span class="header-score-val">${e(String(scores.overall))}</span>
          <span class="header-score-lbl">${e(scoreRatingText(scores.overall))}</span>
        </div>
      </div>
    </div>`;

  // ── Section: Score Summary ───────────────────────────────────────────────────
  const scoreSummaryHtml = `
    <h2 id="summary">Executive Summary</h2>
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
        <span class="score-lbl">SEO</span>
      </div>
    </div>
    <div class="score-note">
      <strong>SiteAudit Pro Score Heuristic</strong> — These scores are produced by SiteAudit Pro's transparent
      methodology based on axe-core audit data and browser Performance API measurements.
      Weights: Accessibility 35% | Performance 35% | SEO 30%.
    </div>`;

  // ── Section: Accessibility ───────────────────────────────────────────────────
  const a11ySummaryHtml = `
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

  // Violations
  const violationsHtml = sortedViolations.length === 0
    ? `<p class="no-issues">No violations detected by automated scan. 
       Note: automated accessibility testing covers only a subset of WCAG criteria; manual testing with assistive technology is required for comprehensive conformance.</p>`
    : sortedViolations.map(v => buildViolationCard(v, false)).join('');

  // Incomplete (needs manual review)
  const incompleteHtml = !accessibility.incomplete || accessibility.incomplete.length === 0
    ? `<p class="no-issues">No items requiring manual review.</p>`
    : accessibility.incomplete.map(v => buildViolationCard(v, true)).join('');

  function buildViolationCard(v, isIncomplete) {
    const impactClass = isIncomplete ? 'impact-incomplete' : `impact-${e(v.impact)}`;
    const badge = isIncomplete
      ? `<span class="impact-badge badge-incomplete">Needs Review</span>`
      : `<span class="impact-badge badge-${e(v.impact)}">${e(v.impact)}</span>`;

    const wcagTags = (v.wcag || []).length > 0
      ? `<div class="wcag-tags">${v.wcag.map(t => `<span class="wcag-tag">${e(t)}</span>`).join('')}</div>`
      : '';

    const nodesHtml = (v.nodes || []).map(n => `
      <div class="node-sample">
        ${n.selector ? `<div class="node-selector"><code>${e(n.selector)}</code></div>` : ''}
        ${n.html     ? `<div class="node-html"><pre>${e(n.html)}</pre></div>` : ''}
      </div>`).join('');

    const affectedText = isIncomplete
      ? `${e(String(v.affectedCount))} element(s) need manual review`
      : `${e(String(v.affectedCount))} element(s) affected`;

    return `
      <div class="violation-card ${impactClass}">
        <div class="violation-header">
          <div class="violation-title-row">
            <span class="violation-help">${e(v.help)}</span>
            ${badge}
          </div>
          <div class="violation-id"><code>${e(v.id)}</code> · ${affectedText}</div>
        </div>
        <div class="violation-body">
          <p class="violation-desc">${e(v.description)}</p>
          ${wcagTags}
          ${nodesHtml}
          <a class="violation-link" href="${e(v.helpUrl)}" target="_blank" rel="noopener noreferrer">
            View documentation ↗
          </a>
        </div>
      </div>`;
  }

  const a11ySectionHtml = `
    <h2 id="a11y">Accessibility</h2>
    ${a11ySummaryHtml}

    <h3>Violations <span class="count-badge">${e(String(accessibility.violationCount))}</span></h3>
    ${violationsHtml}

    <h3>Needs Manual Review <span class="count-badge">${e(String(accessibility.incompleteCount))}</span></h3>
    <p class="section-note">These items could not be automatically confirmed as failures. Manual verification is recommended.</p>
    ${incompleteHtml}`;

  // ── Section: Performance ─────────────────────────────────────────────────────
  function metricRow(label, metric, value, unitFn, benchmark) {
    const rating = getMetricRating(metric, value);
    const t = PERF_THRESHOLDS[metric] || {};
    const benchmarkText = t.good ? `Good ≤ ${t.good}${t.unit}, Poor > ${t.poor}${t.unit}` : (benchmark || '—');
    return `
      <tr>
        <td>${e(label)}</td>
        <td class="metric-val">${unitFn(value)}</td>
        <td>${ratingBadge(rating)}</td>
        <td class="bench-text">${e(benchmarkText)}</td>
      </tr>`;
  }

  // Calculate percentages for CSS resource bar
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

  // Resource breakdown
  const resourceBreakdownHtml = `
    ${resourceVisualBarHtml}
    <div class="resource-breakdown">
      <div class="res-item"><span class="res-type">JS (${jsPct}%)</span>${fmtKB(perf.jsKB)}</div>
      <div class="res-item"><span class="res-type">CSS (${cssPct}%)</span>${fmtKB(perf.cssKB)}</div>
      <div class="res-item"><span class="res-type">Images (${imgPct}%)</span>${fmtKB(perf.imgKB)}</div>
      <div class="res-item"><span class="res-type">Fonts (${fontPct}%)</span>${fmtKB(perf.fontKB)}</div>
    </div>`;

  const largeResourcesHtml = perf.largeResources && perf.largeResources.length > 0
    ? `<div class="large-resources">
        <h4>Large Resources (&gt;100 KB)</h4>
        <table class="metric-table">
          <tr><th>Resource</th><th>Type</th><th>Size</th></tr>
          ${perf.largeResources.map(r =>
            `<tr><td class="res-url"><code>${e(r.url)}</code></td><td>${e(r.type)}</td><td>${e(String(r.sizeKB))} KB</td></tr>`
          ).join('')}
        </table>
      </div>`
    : '';

  const perfSectionHtml = `
    <h2 id="perf">Performance</h2>
    <p class="section-note">
      Metrics are measured from the current browser session. Results may vary depending on
      network conditions, device performance, browser cache, and page state.
      These are real measurements — not simulated Lighthouse lab conditions.
    </p>

    <h3>Core Web Vitals</h3>
    <table class="metric-table">
      <tr><th>Metric</th><th>Value</th><th>Rating</th><th>Thresholds</th></tr>
      ${metricRow('First Contentful Paint (FCP)', 'fcp',  perf.fcp,  fmtMs, '')}
      ${metricRow('Largest Contentful Paint (LCP)', 'lcp', perf.lcp,  fmtMs, '')}
      ${metricRow('Cumulative Layout Shift (CLS)', 'cls',  perf.cls,  v => fmt(v, ''), '')}
      ${metricRow('Time to First Byte (TTFB)', 'ttfb', perf.ttfb,  fmtMs, '')}
    </table>

    <h3>Navigation Timing</h3>
    <table class="metric-table">
      <tr><th>Metric</th><th>Value</th><th>Rating</th><th>Thresholds</th></tr>
      ${metricRow('DOM Content Loaded', 'dcl',  perf.dcl,  fmtMs, '')}
      ${metricRow('Page Load Complete', 'load', perf.load, fmtMs, '')}
    </table>

    <h3>Page Resources</h3>
    <table class="metric-table">
      <tr><th>Metric</th><th>Value</th><th></th><th>Threshold Benchmark</th></tr>
      <tr><td>Total Transfer Size</td><td class="metric-val">${fmtKB(perf.totalTransferKB)}</td><td></td><td class="bench-text">Aim for &lt; 3 MB</td></tr>
      <tr><td>Total Requests</td><td class="metric-val">${fmt(perf.resourceCount)}</td><td></td><td class="bench-text">Aim for &lt; 50</td></tr>
      <tr><td>DOM Nodes</td><td class="metric-val">${fmt(perf.domNodes)}</td><td></td><td class="bench-text">Aim for &lt; 1500</td></tr>
    </table>

    <h3>Resource Breakdown by Type</h3>
    ${resourceBreakdownHtml}
    ${largeResourcesHtml}`;

  // ── Section: SEO ─────────────────────────────────────────────────────────────
  const seoFindings = seo.findings || [];
  const seoErrors   = seoFindings.filter(f => f.category === 'error');
  const seoWarnings = seoFindings.filter(f => f.category === 'warning');
  const seoInfos    = seoFindings.filter(f => f.category === 'info');
  const seoPasses   = seoFindings.filter(f => f.category === 'pass');

  const seoTableRows = [...seoErrors, ...seoWarnings, ...seoInfos, ...seoPasses].map(f => `
    <tr class="seo-row-${e(f.category)}">
      <td>${seoCategory(f.category)}</td>
      <td class="seo-label">${e(f.label)}</td>
      <td class="seo-detail">${e(f.detail)}</td>
    </tr>`).join('');

  const seoSectionHtml = `
    <h2 id="seo">SEO &amp; Page Quality</h2>
    <div class="summary-stats">
      <div class="stat-box stat-error"><span class="stat-num">${e(String(seoErrors.length))}</span><span class="stat-lbl">Errors</span></div>
      <div class="stat-box stat-warn"><span class="stat-num">${e(String(seoWarnings.length))}</span><span class="stat-lbl">Warnings</span></div>
      <div class="stat-box stat-info"><span class="stat-num">${e(String(seoInfos.length))}</span><span class="stat-lbl">Info</span></div>
      <div class="stat-box stat-pass"><span class="stat-num">${e(String(seoPasses.length))}</span><span class="stat-lbl">Passed</span></div>
    </div>
    <table class="seo-table">
      <tr><th>Category</th><th>Check</th><th>Detail</th></tr>
      ${seoTableRows || '<tr><td colspan="3">No findings.</td></tr>'}
    </table>`;

  // ── Section: Recommendations ─────────────────────────────────────────────────
  // Unified priority list: Critical → High → Medium → Low
  const recommendations = [];

  // From accessibility violations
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
      link: v.helpUrl,
    });
  });

  // From SEO findings
  seoFindings.filter(f => f.category === 'error' || f.category === 'warning').forEach(f => {
    recommendations.push({
      priority: f.category === 'error' ? 'High' : 'Medium',
      source: 'SEO',
      title: f.label,
      detail: f.detail,
      link: null,
    });
  });

  // Sort by priority
  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  recommendations.sort((a, b) => (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4));

  const recsHtml = recommendations.length === 0
    ? `<p class="no-issues">No critical issues found.</p>`
    : recommendations.map(r => `
      <div class="rec-item priority-${e(r.priority.toLowerCase())}">
        <div class="rec-header">
          <span class="rec-priority">${e(r.priority)}</span>
          <span class="rec-source">${e(r.source)}</span>
          <span class="rec-title">${e(r.title)}</span>
        </div>
        <p class="rec-detail">${e(r.detail)}</p>
        ${r.link ? `<a class="rec-link" href="${e(r.link)}" target="_blank" rel="noopener noreferrer">Documentation ↗</a>` : ''}
      </div>`).join('');

  const recsSectionHtml = `
    <h2 id="recommendations">Recommendations</h2>
    <p class="section-note">All actionable issues, ordered by priority.</p>
    ${recsHtml}`;

  // ── Section: Footer ──────────────────────────────────────────────────────────
  const footerHtml = `
    <div class="report-footer">
      <p>
        Generated by <strong>SiteAudit Pro</strong> on ${e(reportDate)}.
        Accessibility data from axe-core. Performance data from the browser Performance API.
        SiteAudit Pro scores are this tool's own transparent heuristic — they are not official
        Google Lighthouse scores.
      </p>
      <p>
        Automated accessibility testing surfaces a meaningful subset of issues but does not
        replace manual testing with real assistive technology and users.
      </p>
    </div>`;

  // ── Assemble Full Report ─────────────────────────────────────────────────────
  // All dynamic values in the template are escaped — this innerHTML is safe.
  container.innerHTML = `
    ${quickNavHtml}
    ${headerHtml}
    ${scoreSummaryHtml}
    ${a11ySectionHtml}
    ${perfSectionHtml}
    ${seoSectionHtml}
    ${recsSectionHtml}
    ${footerHtml}
  `;

  // Set document title to the audited page title
  if (pageTitle) {
    document.title = 'SiteAudit Pro — ' + pageTitle.slice(0, 80);
  }
  });
}

loadAndBuildReport();
