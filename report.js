// report.js - SiteAudit Pro Audit Report (FINAL Architectural Rebuild)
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
const CHEVRON_SVG = `<svg class="chevron-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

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

// ── Screen Report Builder ──────────────────────────────────────────────────────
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

  const sortedViolations = [...(accessibility.violations || [])].sort(
    (a, b) => (IMPACT_ORDER[a.impact] ?? 4) - (IMPACT_ORDER[b.impact] ?? 4)
  );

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

  const quickNavHtml = `
    <nav class="quick-nav no-print" aria-label="Report section navigation">
      <a href="#summary" class="nav-link">Summary</a>
      <a href="#a11y" class="nav-link">Accessibility</a>
      <a href="#manual-review" class="nav-link">Manual Review</a>
      <a href="#perf" class="nav-link">Performance</a>
      <a href="#seo" class="nav-link">SEO</a>
      <a href="#recommendations" class="nav-link">Recommendations</a>
    </nav>`;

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
      <div class="summary-highlights">
        <div class="summary-highlight-item"><span class="highlight-label">A11y Violations:</span><span class="highlight-val">${(accessibility.violations || []).length}</span></div>
        <div class="summary-highlight-item"><span class="highlight-label">Manual Review Items:</span><span class="highlight-val">${(accessibility.incomplete || []).length}</span></div>
        <div class="summary-highlight-item"><span class="highlight-label">SEO Findings:</span><span class="highlight-val">${(seo.findings || []).length}</span></div>
      </div>
    </div>`;

  let a11yBodyContent = '';
  if (sortedViolations.length === 0) {
    a11yBodyContent = `<p class="no-issues">Great job! Zero automated accessibility violations were detected on this page.</p>`;
  } else {
    a11yBodyContent = sortedViolations.map((v, idx) => {
      const impact = v.impact || 'minor';
      const badgeCls = `badge-${impact}`;
      const nodesHtml = (v.nodes || []).map(n => `
        <div class="node-sample">
          <div class="node-selector"><code>${e(n.target ? n.target.join(', ') : '')}</code></div>
          ${n.html ? `<div class="node-html"><pre><code>${e(n.html)}</code></pre></div>` : ''}
        </div>`).join('');
      
      const headerContent = `
        <span class="badge ${badgeCls}">${e(impact.toUpperCase())}</span>
        <span class="item-title">${e(v.help || v.id)}</span>
        <span class="item-count-tag">(${v.nodes ? v.nodes.length : 0} affected)</span>`;
      
      const bodyContent = `
        <p class="item-desc">${e(v.description)}</p>
        ${renderWcagGuidance(v)}
        ${nodesHtml ? `<div class="node-list"><span class="sub-heading">Affected Elements:</span>${nodesHtml}</div>` : ''}`;
      
      return buildCard(`a11y-${idx}`, headerContent, bodyContent, idx === 0);
    }).join('');
  }

  let manualBodyContent = '';
  const incompleteItems = accessibility.incomplete || [];
  if (incompleteItems.length === 0) {
    manualBodyContent = `<p class="no-issues">No items requiring manual review were identified.</p>`;
  } else {
    manualBodyContent = incompleteItems.map((item, idx) => {
      const headerContent = `<span class="badge badge-incomplete">MANUAL REVIEW</span><span class="item-title">${e(item.help || item.id)}</span>`;
      const bodyContent = `<p class="item-desc">${e(item.description)}</p>${renderWcagGuidance(item)}`;
      return buildCard(`manual-${idx}`, headerContent, bodyContent, false);
    }).join('');
  }

  const perfBodyContent = `
    <h3 class="sub-section-title">Core Web Vitals &amp; Page Metrics</h3>
    <div class="table-wrap">
      <table class="metric-table">
        <thead><tr><th>Metric</th><th>Measured Value</th><th>Benchmark</th><th>Rating</th></tr></thead>
        <tbody>
          <tr><td class="metric-name">Largest Contentful Paint (LCP)</td><td class="metric-val">${fmtMs(perf.lcp)}</td><td class="bench-text">&le; 2500 ms</td><td>${ratingBadge(getMetricRating('lcp', perf.lcp))}</td></tr>
          <tr><td class="metric-name">Cumulative Layout Shift (CLS)</td><td class="metric-val">${fmt(perf.cls ? perf.cls.toFixed(3) : null)}</td><td class="bench-text">&le; 0.100</td><td>${ratingBadge(getMetricRating('cls', perf.cls))}</td></tr>
          <tr><td class="metric-name">Total Blocking Time (TBT)</td><td class="metric-val">${fmtMs(perf.tbt)}</td><td class="bench-text">&le; 200 ms</td><td>${ratingBadge(getMetricRating('tbt', perf.tbt))}</td></tr>
          <tr><td class="metric-name">First Contentful Paint (FCP)</td><td class="metric-val">${fmtMs(perf.fcp)}</td><td class="bench-text">&le; 1800 ms</td><td>${ratingBadge(getMetricRating('fcp', perf.fcp))}</td></tr>
          <tr><td class="metric-name">Time to Interactive (TTI)</td><td class="metric-val">${fmtMs(perf.tti)}</td><td class="bench-text">&le; 3800 ms</td><td>${ratingBadge(getMetricRating('tti', perf.tti))}</td></tr>
        </tbody>
      </table>
    </div>`;

  let seoBodyContent = '';
  const seoFindings = seo.findings || [];
  if (seoFindings.length === 0) {
    seoBodyContent = `<p class="no-issues">No SEO or quality issues detected.</p>`;
  } else {
    seoBodyContent = seoFindings.map((f, idx) => {
      const headerContent = `${seoIcon(f.category)}<span class="item-title">${e(f.label)}</span>`;
      const bodyContent = `<p class="item-desc">${e(f.detail)}</p>`;
      return buildCard(`seo-${idx}`, headerContent, bodyContent, idx < 2);
    }).join('');
  }

  const recommendations = [];
  sortedViolations.forEach(v => {
    const priority = v.impact === 'critical' ? 'Critical' : v.impact === 'serious' ? 'High' : v.impact === 'moderate' ? 'Medium' : 'Low';
    recommendations.push({ priority, source: 'Accessibility', title: v.help || v.id, detail: `${v.nodes ? v.nodes.length : 0} element(s) affected. ${v.description || ''}` });
  });
  seoFindings.filter(f => f.category === 'error' || f.category === 'warning').forEach(f => {
    recommendations.push({ priority: f.category === 'error' ? 'High' : 'Medium', source: 'SEO', title: f.label || 'SEO Recommendation', detail: f.detail || '' });
  });

  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  recommendations.sort((a, b) => (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4));

  let recsBodyContent = '';
  if (recommendations.length === 0) {
    recsBodyContent = `<p class="no-issues">No high-priority recommendations detected.</p>`;
  } else {
    recsBodyContent = recommendations.map((r, idx) => {
      const headerContent = `
        <span class="badge priority-${r.priority.toLowerCase()}">${e(r.priority.toUpperCase())}</span>
        <span class="badge badge-source">${e(r.source.toUpperCase())}</span>
        <span class="item-title">${e(r.title)}</span>`;
      const bodyContent = `<p class="item-desc">${e(r.detail)}</p>`;
      return buildCard(`rec-${idx}`, headerContent, bodyContent, idx < 3);
    }).join('');
  }

  const summarySection = buildSectionAccordion('summary', '1. Executive Summary', '', summaryBodyHtml, true);
  const a11ySection = buildSectionAccordion('a11y', '2. Accessibility Audit', `${sortedViolations.length} Violations`, a11yBodyContent, true);
  const manualSection = buildSectionAccordion('manual-review', '3. Manual Review Required', `${incompleteItems.length} Items`, manualBodyContent, true);
  const perfSection = buildSectionAccordion('perf', '4. Performance Metrics', '', perfBodyContent, true);
  const seoSection = buildSectionAccordion('seo', '5. SEO & Quality Checks', `${seoFindings.length} Checks`, seoBodyContent, true);
  const recsSection = buildSectionAccordion('recommendations', '6. Prioritized Recommendations', `${recommendations.length} Action Items`, recsBodyContent, true);

  const footerHtml = `
    <footer class="report-footer">
      <div>SiteAudit Pro Technical Audit Report • Built by FarhanCodeSpace</div>
      <div class="footer-sub-text">Generated from local page audit storage</div>
    </footer>`;

  container.innerHTML = `
    ${executiveHeaderHtml}
    ${quickNavHtml}
    ${printToolbarHtml}
    ${summarySection}
    ${a11ySection}
    ${manualSection}
    ${perfSection}
    ${seoSection}
    ${recsSection}
    ${footerHtml}`;

  attachAccordionListeners(container);

  const printBtn = document.getElementById('printReport');
  if (printBtn) {
    printBtn.onclick = () => renderPrintDocument(latestReport);
  }

  const pdfBtn = document.getElementById('downloadPdf');
  if (pdfBtn) {
    pdfBtn.onclick = () => downloadPDF(latestReport);
  }
}

function attachAccordionListeners(container) {
  const accordionButtons = container.querySelectorAll('.accordion-header');
  accordionButtons.forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      const controlsId = btn.getAttribute('aria-controls');
      const bodyEl = document.getElementById(controlsId);
      if (!bodyEl) return;
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', !isExpanded);
      if (isExpanded) {
        bodyEl.setAttribute('hidden', '');
      } else {
        bodyEl.removeAttribute('hidden');
      }
    });
  });
}

// ==============================================================================
// PART 1 & PART 15: STATIC PRINT DOCUMENT RENDERER
// ==============================================================================
function renderPrintDocument(reportData) {
  const { url, hostname, pageTitle, auditedAt, performance: perf, accessibility, seo, scores } = reportData;
  const reportDate = new Date(auditedAt).toLocaleString();
  const sortedViolations = [...(accessibility.violations || [])].sort((a, b) => (IMPACT_ORDER[a.impact] ?? 4) - (IMPACT_ORDER[b.impact] ?? 4));
  const incompleteItems = accessibility.incomplete || [];
  const seoFindings = seo.findings || [];

  const recommendations = [];
  sortedViolations.forEach(v => {
    const priority = v.impact === 'critical' ? 'Critical' : v.impact === 'serious' ? 'High' : v.impact === 'moderate' ? 'Medium' : 'Low';
    recommendations.push({ priority, source: 'Accessibility', title: v.help || v.id, detail: `${v.nodes ? v.nodes.length : 0} element(s) affected. ${v.description || ''}` });
  });
  seoFindings.filter(f => f.category === 'error' || f.category === 'warning').forEach(f => {
    recommendations.push({ priority: f.category === 'error' ? 'High' : 'Medium', source: 'SEO', title: f.label || 'SEO Recommendation', detail: f.detail || '' });
  });
  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  recommendations.sort((a, b) => (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4));

  const printDiv = document.createElement('div');
  printDiv.id = 'print-document';
  printDiv.className = 'report-print-document';

  printDiv.innerHTML = `
    <div class="print-header">
      <div class="print-header-top">
        <div>
          <div class="print-brand">SiteAudit Pro</div>
          <div class="print-subbrand">by FarhanCodeSpace</div>
        </div>
        <div class="print-doc-title">Technical Audit Report</div>
      </div>
      <div class="print-meta-grid">
        <div class="print-meta-item"><span class="print-meta-label">Audited URL:</span> <span class="print-meta-val">${e(url)}</span></div>
        <div class="print-meta-item"><span class="print-meta-label">Page Title:</span> <span class="print-meta-val">${e(pageTitle) || 'N/A'}</span></div>
        <div class="print-meta-item"><span class="print-meta-label">Audit Timestamp:</span> <span class="print-meta-val">${e(reportDate)}</span></div>
        <div class="print-meta-item"><span class="print-meta-label">Overall Score:</span> <span class="print-meta-val"><strong>${e(scores.overall)}/100 (${e(scoreRatingText(scores.overall))})</strong></span></div>
      </div>
    </div>

    <div class="print-section">
      <div class="print-section-title">1. Executive Summary</div>
      <div class="print-scores-grid">
        <div class="print-score-card print-score-${scoreClass(scores.overall).replace('score-', '')}">
          <div class="print-score-val">${e(scores.overall)}</div>
          <div class="print-score-lbl">Overall</div>
        </div>
        <div class="print-score-card print-score-${scoreClass(scores.accessibility).replace('score-', '')}">
          <div class="print-score-val">${e(scores.accessibility)}</div>
          <div class="print-score-lbl">Accessibility</div>
        </div>
        <div class="print-score-card print-score-${scoreClass(scores.performance).replace('score-', '')}">
          <div class="print-score-val">${e(scores.performance)}</div>
          <div class="print-score-lbl">Performance</div>
        </div>
        <div class="print-score-card print-score-${scoreClass(scores.seo).replace('score-', '')}">
          <div class="print-score-val">${e(scores.seo)}</div>
          <div class="print-score-lbl">SEO</div>
        </div>
      </div>
      <p class="print-item-desc">Automated audit for <strong>${e(hostname || url)}</strong> conducted on ${e(reportDate)}.</p>
    </div>

    <div class="print-section">
      <div class="print-section-title">2. Accessibility Audit (${sortedViolations.length} Violations)</div>
      ${sortedViolations.length === 0 ? '<p class="print-item-desc">Zero accessibility violations detected.</p>' : sortedViolations.map(v => `
        <div class="print-card print-finding">
          <div class="print-item-header">
            <span class="print-badge print-badge-${e(v.impact || 'minor')}">${e((v.impact || 'minor').toUpperCase())}</span>
            <span class="print-item-title">${e(v.help || v.id)}</span>
          </div>
          <p class="print-item-desc">${e(v.description)}</p>
          ${v.nodes ? v.nodes.map(n => `
            <div class="print-code-block">
              <div style="color: #1e40af; font-weight: 600;">Selector: ${e(n.target ? n.target.join(', ') : '')}</div>
              ${n.html ? `<div style="color: #334155;">HTML: ${e(n.html)}</div>` : ''}
            </div>`).join('') : ''}
        </div>`).join('')}
    </div>

    <div class="print-section">
      <div class="print-section-title">3. Manual Review Required (${incompleteItems.length} Items)</div>
      ${incompleteItems.length === 0 ? '<p class="print-item-desc">No manual review items identified.</p>' : incompleteItems.map(item => `
        <div class="print-card print-review-item">
          <div class="print-item-header">
            <span class="print-badge print-badge-source">MANUAL REVIEW</span>
            <span class="print-item-title">${e(item.help || item.id)}</span>
          </div>
          <p class="print-item-desc">${e(item.description)}</p>
        </div>`).join('')}
    </div>

    <div class="print-section">
      <div class="print-section-title">4. Performance Metrics</div>
      <table class="print-table">
        <thead><tr><th>Metric</th><th>Measured Value</th><th>Benchmark</th></tr></thead>
        <tbody>
          <tr class="print-table-row"><td>Largest Contentful Paint (LCP)</td><td>${perf.lcp ? perf.lcp + ' ms' : 'N/A'}</td><td>&le; 2500 ms</td></tr>
          <tr class="print-table-row"><td>Cumulative Layout Shift (CLS)</td><td>${perf.cls !== null && perf.cls !== undefined ? perf.cls.toFixed(3) : 'N/A'}</td><td>&le; 0.100</td></tr>
          <tr class="print-table-row"><td>Total Blocking Time (TBT)</td><td>${perf.tbt ? perf.tbt + ' ms' : 'N/A'}</td><td>&le; 200 ms</td></tr>
          <tr class="print-table-row"><td>First Contentful Paint (FCP)</td><td>${perf.fcp ? perf.fcp + ' ms' : 'N/A'}</td><td>&le; 1800 ms</td></tr>
          <tr class="print-table-row"><td>Time to Interactive (TTI)</td><td>${perf.tti ? perf.tti + ' ms' : 'N/A'}</td><td>&le; 3800 ms</td></tr>
        </tbody>
      </table>
    </div>

    <div class="print-section">
      <div class="print-section-title">5. SEO &amp; Quality Checks (${seoFindings.length} Checks)</div>
      ${seoFindings.length === 0 ? '<p class="print-item-desc">No SEO issues detected.</p>' : seoFindings.map(f => `
        <div class="print-card print-seo-item">
          <div class="print-item-header">
            <span class="print-badge print-badge-${f.category === 'error' ? 'high' : f.category === 'warning' ? 'medium' : 'source'}">${e((f.category || 'info').toUpperCase())}</span>
            <span class="print-item-title">${e(f.label)}</span>
          </div>
          <p class="print-item-desc">${e(f.detail)}</p>
        </div>`).join('')}
    </div>

    <div class="print-section">
      <div class="print-section-title">6. Prioritized Recommendations (${recommendations.length} Action Items)</div>
      ${recommendations.length === 0 ? '<p class="print-item-desc">No recommendations.</p>' : recommendations.map(r => `
        <div class="print-card print-recommendation">
          <div class="print-item-header">
            <span class="print-badge print-badge-${r.priority.toLowerCase()}">${e(r.priority.toUpperCase())}</span>
            <span class="print-badge print-badge-source">${e(r.source.toUpperCase())}</span>
            <span class="print-item-title">${e(r.title)}</span>
          </div>
          <p class="print-item-desc">${e(r.detail)}</p>
        </div>`).join('')}
    </div>

    <div class="print-footer">
      <div>SiteAudit Pro Technical Audit Report | Built by FarhanCodeSpace</div>
    </div>`;

  document.body.appendChild(printDiv);

  function cleanup() {
    if (printDiv && printDiv.parentNode) {
      printDiv.parentNode.removeChild(printDiv);
    }
  }

  window.addEventListener('afterprint', cleanup, { once: true });
  window.print();
  setTimeout(cleanup, 2000);
}

// ==============================================================================
// PART 3 - 12: DIRECT PDF FLOW LAYOUT ENGINE
// ==============================================================================
function downloadPDF(reportData) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  // Load bundled NotoSans Unicode fonts
  let fontName = 'helvetica';
  if (window.NOTO_SANS_REGULAR_BASE64) {
    try {
      doc.addFileToVFS('NotoSans-Regular.ttf', window.NOTO_SANS_REGULAR_BASE64);
      doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
      if (window.NOTO_SANS_BOLD_BASE64) {
        doc.addFileToVFS('NotoSans-Bold.ttf', window.NOTO_SANS_BOLD_BASE64);
        doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
      } else {
        doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'bold');
      }
      fontName = 'NotoSans';
    } catch (_) {
      fontName = 'helvetica';
    }
  }

  const { url, hostname, pageTitle, auditedAt, performance: perf, accessibility, seo, scores } = reportData;
  const reportDate = new Date(auditedAt).toLocaleString();
  const cleanHost = (hostname || 'website').replace(/[^a-zA-Z0-9.-]/g, '_');

  const pageWidth = doc.internal.pageSize.getWidth();  // 595.28 pt
  const pageHeight = doc.internal.pageSize.getHeight(); // 841.89 pt
  const marginLeft = 36;
  const marginRight = 36;
  const marginTop = 36;
  const marginBottom = 40;
  const contentWidth = pageWidth - marginLeft - marginRight; // 523.28 pt
  const footerHeight = 30;
  const headerHeight = 28;

  const CONTENT_TOP = marginTop + headerHeight; // 64 pt
  const CONTENT_BOTTOM = pageHeight - marginBottom - footerHeight; // 771.89 pt

  let cursorY = marginTop;

  // Colors
  const C_PRIMARY = [15, 23, 42];      // #0f172a
  const C_SECONDARY = [51, 65, 85];   // #334155
  const C_MUTED = [100, 116, 139];    // #64748b
  const C_BORDER = [203, 213, 225];   // #cbd5e1
  const C_BG_HEADER = [248, 250, 252];// #f8fafc
  const C_BAD = [185, 28, 28];        // #b91c1c
  const C_MID = [180, 83, 9];         // #b45309
  const C_GOOD = [21, 128, 61];       // #15803d
  const C_INFO = [3, 105, 161];       // #0369a1

  function setFontStyle(style = 'normal', size = 9, color = C_PRIMARY) {
    try {
      doc.setFont(fontName, style);
    } catch (_) {
      try {
        doc.setFont(fontName, 'normal');
      } catch (e) {
        doc.setFont('helvetica', style);
      }
    }
    doc.setFontSize(size);
    doc.setTextColor(...color);
  }

  function drawContinuationHeader() {
    doc.setDrawColor(...C_BORDER);
    doc.setLineWidth(0.5);
    doc.line(marginLeft, CONTENT_TOP - 12, pageWidth - marginRight, CONTENT_TOP - 12);
    setFontStyle('normal', 8, C_MUTED);
    doc.text(`SiteAudit Pro | Technical Audit Report | ${cleanHost}`, marginLeft, CONTENT_TOP - 16);
  }

  function startNewPage() {
    doc.addPage();
    cursorY = CONTENT_TOP;
    drawContinuationHeader();
  }

  function ensureSpace(neededHeight) {
    if (cursorY + neededHeight > CONTENT_BOTTOM) {
      startNewPage();
    }
  }

  function drawSectionHeading(title, badgeText = '') {
    ensureSpace(28 + 40); // Heading + room for first item below to prevent orphan headings!
    cursorY += 8;

    doc.setFillColor(...C_BG_HEADER);
    doc.setDrawColor(...C_BORDER);
    doc.setLineWidth(0.5);
    doc.rect(marginLeft, cursorY, contentWidth, 24, 'FD');

    doc.setFillColor(14, 165, 233);
    doc.rect(marginLeft, cursorY, 4, 24, 'F');

    setFontStyle('bold', 11, C_PRIMARY);
    doc.text(title, marginLeft + 12, cursorY + 16);

    if (badgeText) {
      const badgeW = doc.getTextWidth(badgeText) + 12;
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(...C_BORDER);
      doc.roundedRect(marginLeft + contentWidth - badgeW - 8, cursorY + 4, badgeW, 16, 2, 2, 'FD');
      setFontStyle('bold', 7.5, C_INFO);
      doc.text(badgeText, marginLeft + contentWidth - (badgeW / 2) - 8, cursorY + 15, { align: 'center' });
    }

    cursorY += 30;
  }

  // Draw Badge Primitive
  function drawBadge(text, bgCol, textCol, x, y, h = 14) {
    setFontStyle('bold', 7);
    const tw = doc.getTextWidth(text);
    const bw = tw + 10;
    doc.setFillColor(...bgCol);
    doc.roundedRect(x, y, bw, h, 2, 2, 'F');
    doc.setTextColor(...textCol);
    doc.text(text, x + (bw / 2), y + 9.5, { align: 'center' });
    return bw;
  }

  // PART 4: Dynamic Badge & Title Alignment Primitive
  function drawBadgeRow({ leftBadges = [], title = '', rightMeta = '', y }) {
    let currentX = marginLeft + 8;

    leftBadges.forEach(b => {
      const bw = drawBadge(b.text, b.bg, b.color, currentX, y + 6);
      currentX += bw + 6;
    });

    let rightW = 0;
    if (rightMeta) {
      setFontStyle('normal', 7.5, C_MUTED);
      rightW = doc.getTextWidth(rightMeta) + 8;
      doc.text(rightMeta, marginLeft + contentWidth - rightW - 8, y + 16);
    }

    const titleLeftX = currentX;
    const availTitleW = (marginLeft + contentWidth - rightW - 8) - titleLeftX - 6;

    setFontStyle('bold', 9.5, C_PRIMARY);
    const titleLines = doc.splitTextToSize(title, Math.max(100, availTitleW));
    doc.text(titleLines, titleLeftX, y + 16);

    const titleH = titleLines.length * 11;
    return Math.max(26, 8 + titleH);
  }

  // REUSABLE TABLE ENGINE (PART 8)
  function drawTable({ headers = [], rows = [], colWidths = [] }) {
    const totalW = colWidths.reduce((a, b) => a + b, 0);
    const scale = contentWidth / totalW;
    const widths = colWidths.map(w => w * scale);

    function drawHeaderRow() {
      ensureSpace(20);
      let curX = marginLeft;
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.5);
      doc.rect(marginLeft, cursorY, contentWidth, 18, 'FD');

      headers.forEach((h, i) => {
        setFontStyle('bold', 7.5, C_SECONDARY);
        doc.text(h.toUpperCase(), curX + 6, cursorY + 12);
        curX += widths[i];
      });
      cursorY += 18;
    }

    drawHeaderRow();

    rows.forEach((r, rIdx) => {
      const cellLineLists = r.map((cellText, colIdx) => {
        setFontStyle('normal', 8, C_PRIMARY);
        return doc.splitTextToSize(String(cellText || ''), widths[colIdx] - 12);
      });

      const maxLines = Math.max(1, ...cellLineLists.map(l => l.length));
      const rowH = Math.max(18, 8 + (maxLines * 10));

      if (cursorY + rowH > CONTENT_BOTTOM) {
        startNewPage();
        drawHeaderRow();
      }

      const isEven = rIdx % 2 === 0;
      doc.setFillColor(isEven ? 255 : 250, isEven ? 255 : 251, isEven ? 255 : 253);
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.4);
      doc.rect(marginLeft, cursorY, contentWidth, rowH, 'FD');

      let curX = marginLeft;
      r.forEach((_, colIdx) => {
        const lines = cellLineLists[colIdx];
        setFontStyle(colIdx === 0 ? 'bold' : 'normal', 8, colIdx === 0 ? C_PRIMARY : C_SECONDARY);
        doc.text(lines, curX + 6, cursorY + 12);
        curX += widths[colIdx];
      });

      cursorY += rowH;
    });

    cursorY += 8;
  }

  // 1. HEADER & METADATA & EXECUTIVE SCORES
  ensureSpace(120);

  // Document Brand Header
  setFontStyle('bold', 18, C_PRIMARY);
  doc.text('SiteAudit Pro', marginLeft, cursorY + 20);
  setFontStyle('normal', 9, C_MUTED);
  doc.text('by FarhanCodeSpace', marginLeft, cursorY + 32);

  setFontStyle('bold', 14, C_INFO);
  doc.text('Technical Audit Report', pageWidth - marginRight, cursorY + 20, { align: 'right' });

  cursorY += 42;

  // Metadata Grid Box
  doc.setFillColor(...C_BG_HEADER);
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.5);
  doc.rect(marginLeft, cursorY, contentWidth, 38, 'FD');

  setFontStyle('bold', 8, C_MUTED);
  doc.text('AUDITED URL:', marginLeft + 8, cursorY + 14);
  doc.text('PAGE TITLE:', marginLeft + 8, cursorY + 28);
  doc.text('AUDIT DATE:', marginLeft + 280, cursorY + 14);
  doc.text('OVERALL SCORE:', marginLeft + 280, cursorY + 28);

  setFontStyle('normal', 8, C_PRIMARY);
  const urlTrunc = url.length > 55 ? url.substring(0, 52) + '...' : url;
  const titleTrunc = (pageTitle || 'N/A').length > 45 ? (pageTitle || '').substring(0, 42) + '...' : (pageTitle || 'N/A');

  doc.text(urlTrunc, marginLeft + 80, cursorY + 14);
  doc.text(titleTrunc, marginLeft + 80, cursorY + 28);
  doc.text(reportDate, marginLeft + 360, cursorY + 14);
  setFontStyle('bold', 8, scores.overall >= 90 ? C_GOOD : scores.overall >= 50 ? C_MID : C_BAD);
  doc.text(`${scores.overall}/100 (${scoreRatingText(scores.overall)})`, marginLeft + 360, cursorY + 28);

  cursorY += 48;

  // Executive Score Cards Row
  ensureSpace(50);
  const cardW = (contentWidth - 24) / 4;
  const scoreItems = [
    { lbl: 'Overall Score', val: scores.overall, cat: scoreClass(scores.overall) },
    { lbl: 'Accessibility', val: scores.accessibility, cat: scoreClass(scores.accessibility) },
    { lbl: 'Performance', val: scores.performance, cat: scoreClass(scores.performance) },
    { lbl: 'SEO Quality', val: scores.seo, cat: scoreClass(scores.seo) }
  ];

  scoreItems.forEach((item, idx) => {
    const cx = marginLeft + idx * (cardW + 8);
    let sColor = C_GOOD;
    if (item.cat === 'score-mid') sColor = C_MID;
    if (item.cat === 'score-bad') sColor = C_BAD;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...C_BORDER);
    doc.setLineWidth(0.5);
    doc.roundedRect(cx, cursorY, cardW, 44, 3, 3, 'FD');

    doc.setFillColor(...sColor);
    doc.rect(cx, cursorY, 4, 44, 'F');

    setFontStyle('bold', 18, sColor);
    doc.text(String(item.val), cx + (cardW / 2) + 2, cursorY + 22, { align: 'center' });

    setFontStyle('bold', 7.5, C_MUTED);
    doc.text(item.lbl.toUpperCase(), cx + (cardW / 2) + 2, cursorY + 34, { align: 'center' });
  });

  cursorY += 56;

  // 2. EXECUTIVE SUMMARY
  drawSectionHeading('1. Executive Summary');

  ensureSpace(40);
  setFontStyle('normal', 8.5, C_SECONDARY);
  const summaryNarrative = `Automated technical quality audit performed on ${hostname || url} on ${reportDate}. Overall audit rating is ${scoreRatingText(scores.overall)} (${scores.overall}/100). The page was evaluated across Web Content Accessibility Guidelines (WCAG 2.1 AA), Core Web Vitals performance benchmarks, and search engine optimization standards.`;
  const summaryLines = doc.splitTextToSize(summaryNarrative, contentWidth);
  doc.text(summaryLines, marginLeft, cursorY);
  cursorY += summaryLines.length * 11 + 12;

  // 3. ACCESSIBILITY FINDINGS (ATOMIC FLOW ENGINE - PART 5)
  const sortedViolations = [...(accessibility.violations || [])].sort((a, b) => (IMPACT_ORDER[a.impact] ?? 4) - (IMPACT_ORDER[b.impact] ?? 4));
  drawSectionHeading('2. Accessibility Audit', `${sortedViolations.length} Violations`);

  if (sortedViolations.length === 0) {
    ensureSpace(20);
    setFontStyle('italic', 8.5, C_MUTED);
    doc.text('Zero automated accessibility violations detected.', marginLeft, cursorY);
    cursorY += 20;
  } else {
    sortedViolations.forEach((v) => {
      const impact = v.impact || 'minor';
      let impBg = [224, 242, 254];
      let impCol = C_INFO;
      if (impact === 'critical' || impact === 'serious') { impBg = [254, 226, 226]; impCol = C_BAD; }
      else if (impact === 'moderate') { impBg = [254, 243, 199]; impCol = C_MID; }

      const descLines = doc.splitTextToSize(v.description || '', contentWidth - 20);
      const descH = descLines.length * 10;

      // Affected node blocks
      const nodeBlocks = (v.nodes || []).map(n => {
        const selLines = doc.splitTextToSize(`Selector: ${n.target ? n.target.join(', ') : ''}`, contentWidth - 32);
        const htmlLines = n.html ? doc.splitTextToSize(`HTML: ${n.html}`, contentWidth - 32) : [];
        const h = 12 + (selLines.length * 9) + (htmlLines.length > 0 ? (htmlLines.length * 9) + 4 : 0);
        return { selLines, htmlLines, h };
      });

      const totalNodesH = nodeBlocks.reduce((acc, nb) => acc + nb.h + 4, 0);

      // Measure total item height
      const totalItemH = 34 + descH + (totalNodesH > 0 ? totalNodesH + 12 : 0) + 12;

      // If item fits cleanly on page, draw whole; else start fresh or split node blocks
      ensureSpace(Math.min(totalItemH, 120));

      const cardStartY = cursorY;
      const cardActualH = Math.min(totalItemH, CONTENT_BOTTOM - cardStartY);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.5);
      doc.roundedRect(marginLeft, cardStartY, contentWidth, cardActualH, 3, 3, 'FD');

      doc.setFillColor(...impCol);
      doc.rect(marginLeft, cardStartY, 4, cardActualH, 'F');

      const headerH = drawBadgeRow({
        leftBadges: [{ text: impact.toUpperCase(), bg: impBg, color: impCol }],
        title: v.help || v.id,
        rightMeta: `(${v.nodes ? v.nodes.length : 0} affected)`,
        y: cardStartY
      });

      let contentY = cardStartY + headerH + 4;

      setFontStyle('normal', 8, C_SECONDARY);
      doc.text(descLines, marginLeft + 10, contentY);
      contentY += descH + 8;

      if (nodeBlocks.length > 0) {
        setFontStyle('bold', 7.5, C_MUTED);
        doc.text('AFFECTED ELEMENTS:', marginLeft + 10, contentY);
        contentY += 10;

        nodeBlocks.forEach(nb => {
          if (contentY + nb.h > CONTENT_BOTTOM - 10) {
            startNewPage();
            contentY = cursorY + 10;
          }

          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(...C_BORDER);
          doc.setLineWidth(0.4);
          doc.rect(marginLeft + 10, contentY, contentWidth - 20, nb.h, 'FD');

          setFontStyle('bold', 7.5, [30, 64, 175]);
          doc.text(nb.selLines, marginLeft + 14, contentY + 10);

          if (nb.htmlLines.length > 0) {
            const htmlY = contentY + 10 + (nb.selLines.length * 9);
            setFontStyle('normal', 7, C_SECONDARY);
            doc.text(nb.htmlLines, marginLeft + 14, htmlY);
          }

          contentY += nb.h + 4;
        });
      }

      cursorY = Math.max(cardStartY + cardActualH + 8, contentY + 6);
    });
  }

  // 4. MANUAL REVIEW ITEMS
  const incompleteItems = accessibility.incomplete || [];
  drawSectionHeading('3. Manual Review Required', `${incompleteItems.length} Items`);

  if (incompleteItems.length === 0) {
    ensureSpace(20);
    setFontStyle('italic', 8.5, C_MUTED);
    doc.text('No manual review items identified.', marginLeft, cursorY);
    cursorY += 20;
  } else {
    incompleteItems.forEach(item => {
      const descLines = doc.splitTextToSize(item.description || '', contentWidth - 20);
      const descH = descLines.length * 10;
      const cardH = 34 + descH;

      ensureSpace(cardH + 6);

      const cardStartY = cursorY;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.5);
      doc.roundedRect(marginLeft, cardStartY, contentWidth, cardH, 3, 3, 'FD');

      doc.setFillColor(...C_MUTED);
      doc.rect(marginLeft, cardStartY, 4, cardH, 'F');

      const headerH = drawBadgeRow({
        leftBadges: [{ text: 'MANUAL REVIEW', bg: [241, 245, 249], color: C_MUTED }],
        title: item.help || item.id,
        y: cardStartY
      });

      setFontStyle('normal', 8, C_SECONDARY);
      doc.text(descLines, marginLeft + 10, cardStartY + headerH + 4);

      cursorY = cardStartY + cardH + 6;
    });
  }

  // 5. PERFORMANCE METRICS
  drawSectionHeading('4. Performance Metrics');

  drawTable({
    headers: ['Metric Name', 'Measured Value', 'Benchmark Standard'],
    rows: [
      ['Largest Contentful Paint (LCP)', perf.lcp ? perf.lcp + ' ms' : 'N/A', '<= 2500 ms (Good)'],
      ['Cumulative Layout Shift (CLS)', perf.cls !== null && perf.cls !== undefined ? perf.cls.toFixed(3) : 'N/A', '<= 0.100 (Good)'],
      ['Total Blocking Time (TBT)', perf.tbt ? perf.tbt + ' ms' : 'N/A', '<= 200 ms (Good)'],
      ['First Contentful Paint (FCP)', perf.fcp ? perf.fcp + ' ms' : 'N/A', '<= 1800 ms (Good)'],
      ['Time to Interactive (TTI)', perf.tti ? perf.tti + ' ms' : 'N/A', '<= 3800 ms (Good)']
    ],
    colWidths: [200, 160, 163]
  });

  // 6. SEO FINDINGS (PART 6)
  const seoFindings = seo.findings || [];
  drawSectionHeading('5. SEO & Quality Checks', `${seoFindings.length} Checks`);

  if (seoFindings.length === 0) {
    ensureSpace(20);
    setFontStyle('italic', 8.5, C_MUTED);
    doc.text('No SEO or quality issues detected.', marginLeft, cursorY);
    cursorY += 20;
  } else {
    seoFindings.forEach(f => {
      let catBg = [241, 245, 249];
      let catCol = C_MUTED;
      if (f.category === 'error') { catBg = [254, 226, 226]; catCol = C_BAD; }
      else if (f.category === 'warning') { catBg = [254, 243, 199]; catCol = C_MID; }
      else if (f.category === 'pass') { catBg = [220, 252, 231]; catCol = C_GOOD; }

      const detailLines = doc.splitTextToSize(f.detail || '', contentWidth - 20);
      const detailH = detailLines.length * 10;
      const cardH = Math.max(34, 30 + detailH);

      ensureSpace(cardH + 6);

      const cardStartY = cursorY;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.5);
      doc.roundedRect(marginLeft, cardStartY, contentWidth, cardH, 3, 3, 'FD');

      doc.setFillColor(...catCol);
      doc.rect(marginLeft, cardStartY, 4, cardH, 'F');

      const headerH = drawBadgeRow({
        leftBadges: [{ text: (f.category || 'info').toUpperCase(), bg: catBg, color: catCol }],
        title: f.label || 'SEO Check',
        y: cardStartY
      });

      if (detailLines.length > 0 && detailLines[0]) {
        setFontStyle('normal', 8, C_SECONDARY);
        doc.text(detailLines, marginLeft + 10, cardStartY + headerH + 2);
      }

      cursorY = cardStartY + cardH + 6;
    });
  }

  // 7. RECOMMENDATIONS (PART 7)
  const recommendations = [];
  sortedViolations.forEach(v => {
    const priority = v.impact === 'critical' ? 'Critical' : v.impact === 'serious' ? 'High' : v.impact === 'moderate' ? 'Medium' : 'Low';
    recommendations.push({ priority, source: 'Accessibility', title: v.help || v.id, detail: `${v.nodes ? v.nodes.length : 0} element(s) affected. ${v.description || ''}` });
  });
  seoFindings.filter(f => f.category === 'error' || f.category === 'warning').forEach(f => {
    recommendations.push({ priority: f.category === 'error' ? 'High' : 'Medium', source: 'SEO', title: f.label || 'SEO Recommendation', detail: f.detail || '' });
  });
  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  recommendations.sort((a, b) => (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4));

  drawSectionHeading('6. Prioritized Recommendations', `${recommendations.length} Action Items`);

  if (recommendations.length === 0) {
    ensureSpace(20);
    setFontStyle('italic', 8.5, C_MUTED);
    doc.text('No high-priority recommendations detected.', marginLeft, cursorY);
    cursorY += 20;
  } else {
    recommendations.forEach(r => {
      let prioBg = [241, 245, 249];
      let prioCol = C_MUTED;
      if (r.priority === 'Critical' || r.priority === 'High') { prioBg = [254, 226, 226]; prioCol = C_BAD; }
      else if (r.priority === 'Medium') { prioBg = [254, 243, 199]; prioCol = C_MID; }
      else if (r.priority === 'Low') { prioBg = [224, 242, 254]; prioCol = C_INFO; }

      const detailLines = doc.splitTextToSize(r.detail || '', contentWidth - 20);
      const detailH = detailLines.length * 10;
      const cardH = Math.max(34, 30 + detailH);

      ensureSpace(cardH + 6);

      const cardStartY = cursorY;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.5);
      doc.roundedRect(marginLeft, cardStartY, contentWidth, cardH, 3, 3, 'FD');

      doc.setFillColor(...prioCol);
      doc.rect(marginLeft, cardStartY, 4, cardH, 'F');

      const headerH = drawBadgeRow({
        leftBadges: [
          { text: r.priority.toUpperCase(), bg: prioBg, color: prioCol },
          { text: r.source.toUpperCase(), bg: [241, 245, 249], color: C_MUTED }
        ],
        title: r.title || 'Recommendation',
        y: cardStartY
      });

      if (detailLines.length > 0 && detailLines[0]) {
        setFontStyle('normal', 8, C_SECONDARY);
        doc.text(detailLines, marginLeft + 10, cardStartY + headerH + 2);
      }

      cursorY = cardStartY + cardH + 6;
    });
  }

  // PART 10: TWO-PASS FOOTER & PAGE NUMBERING ENGINE
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...C_BORDER);
    doc.setLineWidth(0.5);
    doc.line(marginLeft, pageHeight - 30, pageWidth - marginRight, pageHeight - 30);

    setFontStyle('normal', 8, C_MUTED);
    doc.text('SiteAudit Pro Technical Audit Report | Built by FarhanCodeSpace', marginLeft, pageHeight - 16);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginRight, pageHeight - 16, { align: 'right' });
  }

  // Trigger File Download
  const dateStr = new Date(auditedAt).toISOString().split('T')[0];
  const pdfFilename = `SiteAudit-Pro-${cleanHost}-${dateStr}.pdf`;

  try {
    doc.save(pdfFilename);
  } catch (_) {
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
}

// Global initialization
if (typeof window !== 'undefined') {
  window.downloadPDF = downloadPDF;
  window.renderPrintDocument = renderPrintDocument;
}
document.addEventListener('DOMContentLoaded', loadAndBuildReport);
