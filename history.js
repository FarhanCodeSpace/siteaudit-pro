// history.js — SiteAudit Pro Audit History page
// Loads normalized audit records from chrome.storage.local and renders them.
// Records contain only summary data (not the full audit payload).

'use strict';

// ── In-memory state for client-side search ────────────────────────────────────
let rawHistoryRecords = [];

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

// ── Score color class ─────────────────────────────────────────────────────────
function scoreClass(s) {
  if (s >= 90) return 'score-good';
  if (s >= 50) return 'score-mid';
  return 'score-bad';
}

// ── Render history ────────────────────────────────────────────────────────────
function renderHistory(records) {
  const content = document.getElementById('content');
  const clearBtn = document.getElementById('clearBtn');

  if (!records || records.length === 0) {
    const isFiltered = rawHistoryRecords.length > 0;
    content.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${isFiltered ? '🔍' : '📋'}</div>
        <h2>${isFiltered ? 'No matching audits' : 'No audits yet'}</h2>
        <p>${isFiltered ? 'Try clearing your search query.' : 'Run your first audit from the SiteAudit Pro extension popup.'}</p>
      </div>`;
    if (clearBtn) clearBtn.style.display = rawHistoryRecords.length === 0 ? 'none' : 'inline-flex';
    return;
  }

  if (clearBtn) clearBtn.style.display = 'inline-flex';

  const rows = records.map(r => {
    const date = new Date(r.auditedAt);
    const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    const timeStr = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

    const overall = r.scores ? r.scores.overall : '—';
    const a11y    = r.scores ? r.scores.accessibility : '—';
    const perf    = r.scores ? r.scores.performance : '—';
    const seo     = r.scores ? r.scores.seo : '—';

    const violations  = r.summary ? r.summary.violationCount : 0;
    const incomplete  = r.summary ? r.summary.incompleteCount : 0;
    const seoErrors   = r.summary ? r.summary.seoErrorCount : 0;
    const seoWarnings = r.summary ? r.summary.seoWarningCount : 0;

    return `
      <div class="history-card">
        <div class="card-left">
          <div class="site-name">${e(r.hostname || r.url)}</div>
          <div class="page-title">${r.pageTitle ? e(r.pageTitle.slice(0, 80)) : '<em>No title</em>'}</div>
          <div class="card-url" title="${e(r.url)}">${e(r.url.slice(0, 80))}${r.url.length > 80 ? '…' : ''}</div>
          <div class="card-date">${e(dateStr)} at ${e(timeStr)}</div>
          <div class="card-summary">
            ${violations > 0  ? `<span class="tag tag-error">${e(String(violations))} a11y violation${violations !== 1 ? 's' : ''}</span>` : ''}
            ${incomplete > 0  ? `<span class="tag tag-warn">${e(String(incomplete))} needs review</span>` : ''}
            ${seoErrors > 0   ? `<span class="tag tag-error">${e(String(seoErrors))} SEO error${seoErrors !== 1 ? 's' : ''}</span>` : ''}
            ${seoWarnings > 0 ? `<span class="tag tag-warn">${e(String(seoWarnings))} SEO warning${seoWarnings !== 1 ? 's' : ''}</span>` : ''}
            ${violations === 0 && seoErrors === 0 ? '<span class="tag tag-pass">No critical issues</span>' : ''}
          </div>
        </div>
        <div class="card-right">
          <div class="overall-score ${scoreClass(overall)}">${e(String(overall))}</div>
          <div class="cat-scores">
            <div class="cat-score-item">
              <span class="cat-val">${e(String(a11y))}</span>
              <span class="cat-lbl">A11y</span>
            </div>
            <div class="cat-score-item">
              <span class="cat-val">${e(String(perf))}</span>
              <span class="cat-lbl">Perf</span>
            </div>
            <div class="cat-score-item">
              <span class="cat-val">${e(String(seo))}</span>
              <span class="cat-lbl">SEO</span>
            </div>
          </div>
        </div>
      </div>`;
  });

  content.innerHTML = `
    <div class="history-count">${e(String(records.length))} of ${e(String(rawHistoryRecords.length))} audit${rawHistoryRecords.length !== 1 ? 's' : ''} stored</div>
    <div class="history-list">${rows.join('')}</div>`;
}

// ── Search Input Event Handler ────────────────────────────────────────────────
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

// ── Clear History ─────────────────────────────────────────────────────────────
document.getElementById('clearBtn').addEventListener('click', () => {
  if (!confirm('Clear all audit history? This cannot be undone.')) return;
  rawHistoryRecords = [];
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.remove(['auditHistory', 'latestReport'], () => {
      renderHistory([]);
    });
  } else {
    renderHistory([]);
  }
});

// ── Load and Render ───────────────────────────────────────────────────────────
if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
  chrome.storage.local.get('auditHistory', ({ auditHistory }) => {
    rawHistoryRecords = auditHistory || [];
    renderHistory(rawHistoryRecords);
  });
} else {
  rawHistoryRecords = [];
  renderHistory([]);
}

