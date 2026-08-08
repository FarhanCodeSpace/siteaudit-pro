// options.js — SiteAudit Pro Settings page
'use strict';

const clearBtn    = document.getElementById('clearHistoryBtn');
const clearStatus = document.getElementById('clear-status');
const historyCount = document.getElementById('history-count');

// Show current history count
if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
  chrome.storage.local.get('auditHistory', ({ auditHistory }) => {
    const count = (auditHistory || []).length;
    historyCount.textContent = count === 0
      ? 'No audits saved yet.'
      : `${count} audit record${count === 1 ? '' : 's'} saved locally.`;
  });
} else {
  historyCount.textContent = 'No audits saved yet.';
}

// Clear all history
clearBtn.addEventListener('click', () => {
  if (!confirm('Clear all audit history? This cannot be undone.')) return;

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.remove(['auditHistory', 'latestReport'], () => {
      clearStatus.textContent = 'History cleared.';
      historyCount.textContent = 'No audits saved yet.';
      setTimeout(() => { clearStatus.textContent = ''; }, 2500);
    });
  } else {
    clearStatus.textContent = 'History cleared.';
    historyCount.textContent = 'No audits saved yet.';
    setTimeout(() => { clearStatus.textContent = ''; }, 2500);
  }
});
