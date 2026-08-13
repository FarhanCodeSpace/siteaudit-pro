// history.js - SiteAudit Pro Audit History page
// Loads normalized audit records from chrome.storage.local and renders them.

'use strict';

// In-memory state
let rawHistoryRecords = [];
let latestReportTimestamp = null;

// XSS Safety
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

function scoreClass(s) {
  if (s >= 90) return 'score-good';
  if (s >= 50) return 'score-mid';
  return 'score-bad';
}

function renderHistory(records) {
  const content = document.getElementById('content');
  const clearBtn = document.getElementById('clearBtn');

  if (!records || records.length === 0) {
    const isFiltered = rawHistoryRecords.length > 0;
    content.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon-wrap">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
        </div>
        <h2>${isFiltered ? 'No matching audits' : 'No audits saved yet'}</h2>
        <p>${isFiltered ? 'Try adjusting your search query.' : 'Run your first webpage audit from the SiteAudit Pro extension popup.'}</p>
      </div>`;
    if (clearBtn) clearBtn.style.display = rawHistoryRecords.length === 0 ? 'none' : 'inline-flex';
    return;
  }

  if (clearBtn) clearBtn.style.display = 'inline-flex';

  const rows = records.map(r => {
    const date = new Date(r.auditedAt);
    const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    const timeStr = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

    const overall = r.scores ? r.scores.overall : 'N/A';
    const a11y    = r.scores ? r.scores.accessibility : 'N/A';
    const perf    = r.scores ? r.scores.performance : 'N/A';
    const seo     = r.scores ? r.scores.seo : 'N/A';

    const violations  = r.summary ? r.summary.violationCount : 0;
    const incomplete  = r.summary ? r.summary.incompleteCount : 0;
    const seoErrors   = r.summary ? r.summary.seoErrorCount : 0;
    const seoWarnings = r.summary ? r.summary.seoWarningCount : 0;

    const isFullReportAvailable = latestReportTimestamp && (r.auditedAt === latestReportTimestamp);

    const reportActionHtml = isFullReportAvailable
      ? `<a href="report.html" target="_blank" class="btn btn-primary btn-sm">
          <span>View Full Report</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="7" y1="17" x2="17" y2="7"></line>
            <polyline points="7 7 17 7 17 17"></polyline>
          </svg>
        </a>`
      : `<span class="tag tag-summary" title="Lightweight summary metric record stored locally.">Summary only</span>`;

    return `
      <div class="history-card">
        <div class="card-left">
          <div class="card-header-row">
            <span class="site-name">${e(r.hostname || r.url)}</span>
            <span class="card-date">${e(dateStr)} at ${e(timeStr)}</span>
          </div>
          <div class="page-title">${r.pageTitle ? e(r.pageTitle.slice(0, 80)) : '<em>No page title</em>'}</div>
          <div class="card-url" title="${e(r.url)}">${e(r.url.slice(0, 85))}${r.url.length > 85 ? '...' : ''}</div>
          
          <div class="card-summary-tags">
            ${violations > 0  ? `<span class="tag tag-error">${e(String(violations))} a11y violation${violations !== 1 ? 's' : ''}</span>` : ''}
            ${incomplete > 0  ? `<span class="tag tag-warn">${e(String(incomplete))} needs review</span>` : ''}
            ${seoErrors > 0   ? `<span class="tag tag-error">${e(String(seoErrors))} SEO error${seoErrors !== 1 ? 's' : ''}</span>` : ''}
            ${seoWarnings > 0 ? `<span class="tag tag-warn">${e(String(seoWarnings))} SEO warning${seoWarnings !== 1 ? 's' : ''}</span>` : ''}
            ${violations === 0 && seoErrors === 0 ? '<span class="tag tag-pass">No critical issues</span>' : ''}
            ${reportActionHtml}
          </div>
        </div>

        <div class="card-right">
          <div class="overall-badge ${scoreClass(overall)}">
            <span class="overall-num">${e(String(overall))}</span>
            <span class="overall-txt">Overall</span>
          </div>
          <div class="cat-scores-row">
            <div class="cat-score-item">
              <span class="cat-val ${scoreClass(a11y)}">${e(String(a11y))}</span>
              <span class="cat-lbl">A11y</span>
            </div>
            <div class="cat-score-item">
              <span class="cat-val ${scoreClass(perf)}">${e(String(perf))}</span>
              <span class="cat-lbl">Perf</span>
            </div>
            <div class="cat-score-item">
              <span class="cat-val ${scoreClass(seo)}">${e(String(seo))}</span>
              <span class="cat-lbl">SEO</span>
            </div>
          </div>
        </div>
      </div>`;
  });

  content.innerHTML = `
    <div class="history-count-bar">
      <span>Showing ${e(String(records.length))} of ${e(String(rawHistoryRecords.length))} stored audit record${rawHistoryRecords.length !== 1 ? 's' : ''}</span>
    </div>
    <div class="history-list">${rows.join('')}</div>`;
}

// Search Input Listener
const searchInput = document.getElementById('searchInput');
if (searchInput) {
  searchInput.addEventListener('input', (evt) => {
    const query = (evt.target.value || '').trim().toLowerCase();
    if (!query) {
      renderHistory(rawHistoryRecords);
      return;
    }
    const filtered = rawHistoryRecords.filter(r => {
      const host = (r.hostname || r.url || '').toLowerCase();
      const title = (r.pageTitle || '').toLowerCase();
      const fullUrl = (r.url || '').toLowerCase();
      return host.includes(query) || title.includes(query) || fullUrl.includes(query);
    });
    renderHistory(filtered);
  });
}

// Clear History Listener
document.getElementById('clearBtn').addEventListener('click', () => {
  if (!confirm('Clear all audit history? This action cannot be undone.')) return;
  rawHistoryRecords = [];
  latestReportTimestamp = null;
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.remove(['auditHistory', 'latestReport'], () => {
      renderHistory([]);
    });
  } else {
    renderHistory([]);
  }
});

// Load Data
if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
  chrome.storage.local.get(['auditHistory', 'latestReport'], ({ auditHistory, latestReport }) => {
    rawHistoryRecords = auditHistory || [];
    latestReportTimestamp = latestReport ? latestReport.auditedAt : null;
    renderHistory(rawHistoryRecords);
  });
} else {
  rawHistoryRecords = [];
  latestReportTimestamp = null;
  renderHistory([]);
}
