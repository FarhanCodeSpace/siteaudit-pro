// popup.js — SiteAudit Pro
// Orchestrates: tab detection → unsupported-page guard → content script injection
// → RUN_AUDIT message → score computation → display → storage.
//
// Scoring is performed by scoring.js (loaded via <script> before this file).
// Content script communication uses chrome.tabs.sendMessage (message-passing pattern).

'use strict';

// ── DOM Helpers ──────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

// All state panels
const statePanels = {
  initial: $('state-initial'),
  running: $('state-running'),
  error:   $('state-error'),
  results: $('state-results'),
};

// ── Unsupported URL Detection ─────────────────────────────────────────────────
// Chrome extensions cannot inject content scripts into these page types.
const UNSUPPORTED_PATTERNS = [
  /^chrome:/i,
  /^chrome-extension:/i,
  /^edge:/i,
  /^brave:/i,
  /^about:/i,
  /^data:/i,
  /^moz-extension:/i,
  /^devtools:/i,
  /^view-source:/i,
];

const UNSUPPORTED_HOSTS = ['chrome.google.com'];

function isUnsupportedUrl(url) {
  if (!url) return true;
  if (UNSUPPORTED_PATTERNS.some(p => p.test(url))) return true;
  try {
    const u = new URL(url);
    if (UNSUPPORTED_HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h))) return true;
    // file:// pages may also block injection
    if (u.protocol === 'file:') return true;
  } catch (_) {}
  return false;
}

// ── State Management ──────────────────────────────────────────────────────────
function showState(name) {
  Object.keys(statePanels).forEach(key => {
    statePanels[key].classList.toggle('active', key === name);
  });
}

function updateStep(stepId, status) {
  const el = $('step-' + stepId);
  if (!el) return;
  // status: '' (pending) | 'running' | 'done'
  el.className = 'step' + (status ? ' ' + status : '');
}

function resetSteps() {
  ['a11y', 'perf', 'seo'].forEach(s => updateStep(s, ''));
}

// ── Score Display Helpers ─────────────────────────────────────────────────────
function scoreColorClass(s) {
  if (s >= 90) return 'c-good';
  if (s >= 50) return 'c-mid';
  return 'c-poor';
}

function ringClass(s) {
  if (s >= 90) return 'ring-good';
  if (s >= 50) return 'ring-mid';
  return 'ring-poor';
}

// ── Content Script Injection ──────────────────────────────────────────────────
// Ensures axe-core and content.js are present and the message listener is active.
// Safe to call repeatedly: guards inside content.js prevent double-registration.
async function ensureContentScript(tabId) {
  // Step 1: Try to ping an existing content script listener.
  // If the listener is already registered (same page, no navigation), we're done.
  try {
    const resp = await chrome.tabs.sendMessage(tabId, { type: 'PING' });
    if (resp && resp.pong) {
      if (!resp.axeLoaded) {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ['lib/axe.min.js'],
        });
      }
      return; // listener and axe are ready
    }
  } catch (_) {
    // "Could not establish connection" — content script not present or was destroyed.
    // Proceed with injection.
  }

  // Step 2: Check whether axe-core is already loaded in the page context.
  // This can happen if a previous audit injected axe but the page didn't navigate.
  const [{ result: axeAlreadyLoaded }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => typeof window.axe !== 'undefined',
  });

  // Step 3: Inject axe-core only if not already present.
  // Injecting it twice causes "axe is already defined" — this guard prevents that.
  if (!axeAlreadyLoaded) {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['lib/axe.min.js'],
    });
  }

  // Step 4: Inject content.js.
  // The guard inside content.js (`window.__siteAuditListenerRegistered`) prevents
  // double listener registration if this file was already executed in this context.
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content.js'],
  });

  // Step 5: Small pause to let the listener register before we send RUN_AUDIT.
  await new Promise(r => setTimeout(r, 80));
}

// ── Main Audit Flow ───────────────────────────────────────────────────────────
let lastAuditData = null;

async function runAudit() {
  $('runAuditBtn').disabled = true;
  showState('running');
  resetSteps();

  let tab = null;
  let t1 = null, t2 = null;

  try {
    // ── Get active tab ──────────────────────────────────────────────────────
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = activeTab;

    if (!tab || !tab.id) {
      throw new Error('Could not access the current tab.');
    }

    // ── Show current hostname in header ─────────────────────────────────────
    if (tab.url) {
      try {
        $('header-url').textContent = new URL(tab.url).hostname;
      } catch (_) {}
    }

    // ── Unsupported page check ──────────────────────────────────────────────
    if (isUnsupportedUrl(tab.url)) {
      throw new Error(
        'This page cannot be audited by Chrome extensions.\n\n' +
        'Chrome restricts script injection on internal browser pages (chrome://, about:), ' +
        'extension pages, and the Chrome Web Store.\n\n' +
        'Navigate to a normal http:// or https:// webpage and try again.'
      );
    }

    // ── Show simulated progress steps ───────────────────────────────────────
    // The audit runs concurrently in the content script; these timers give
    // the user visual feedback about what's happening.
    updateStep('a11y', 'running');

    t1 = setTimeout(() => {
      updateStep('a11y', 'done');
      updateStep('perf', 'running');
    }, 1400);

    t2 = setTimeout(() => {
      updateStep('perf', 'done');
      updateStep('seo', 'running');
    }, 2600);

    // ── Inject content script if needed ────────────────────────────────────
    await ensureContentScript(tab.id);

    // ── Send audit request to content script ────────────────────────────────
    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, { type: 'RUN_AUDIT' });
    } catch (msgErr) {
      throw new Error(
        'Could not communicate with the page script.\n\n' +
        'This can happen if the page navigated during the audit, or if it uses a strict ' +
        'Content Security Policy that blocks extensions. Try refreshing the page and auditing again.'
      );
    }

    // Clear progress timers — we got a result
    clearTimeout(t1); clearTimeout(t2);

    if (!response || !response.success) {
      throw new Error(response?.error || 'The audit returned an unexpected error. Please try again.');
    }

    // ── All steps complete ──────────────────────────────────────────────────
    updateStep('a11y', 'done');
    updateStep('perf', 'done');
    updateStep('seo',  'done');
    await new Promise(r => setTimeout(r, 350)); // let user see completion

    // ── Compute scores ──────────────────────────────────────────────────────
    const { scoreAccessibility, scorePerformance, scoreSEO, scoreOverall } = window.SiteAuditScoring;
    const data = response.data;

    const a11yScore = scoreAccessibility(data.accessibility.violations, data.accessibility.incomplete);
    const perfScore = scorePerformance(data.performance);
    const seoScore  = scoreSEO(data.seo.findings);
    const overall   = scoreOverall(a11yScore, perfScore, seoScore);

    data.scores = { overall, accessibility: a11yScore, performance: perfScore, seo: seoScore };
    lastAuditData = data;

    // ── Render results ──────────────────────────────────────────────────────
    renderResults(data);
    showState('results');

    // ── Persist data ────────────────────────────────────────────────────────
    await saveAuditData(data);

  } catch (err) {
    clearTimeout(t1);
    clearTimeout(t2);
    console.error('[SiteAudit Pro]', err);

    const msgEl = $('error-message');
    if (msgEl) msgEl.textContent = err.message || 'An unexpected error occurred.';
    showState('error');
  } finally {
    $('runAuditBtn').disabled = false;
  }
}

// ── Render Results ────────────────────────────────────────────────────────────
function renderResults(data) {
  const { scores, accessibility, seo } = data;

  // Overall ring
  $('overall-ring').className = 'score-ring ' + ringClass(scores.overall);
  $('overall-value').textContent = scores.overall;

  const ratingLabelEl = $('overall-rating-label');
  if (ratingLabelEl) {
    const ratingText = scores.overall >= 90 ? 'Good' : scores.overall >= 50 ? 'Needs Improvement' : 'Poor';
    const tagClass = scores.overall >= 90 ? 'r-good' : scores.overall >= 50 ? 'r-mid' : 'r-poor';
    ratingLabelEl.innerHTML = `SiteAudit Pro <span class="rating-tag ${tagClass}">${ratingText}</span>`;
  }

  // Category values
  function setCat(id, score) {
    const el = $(id);
    if (!el) return;
    el.textContent = score;
    el.className = 'cat-value ' + scoreColorClass(score);
  }
  setCat('a11y-score', scores.accessibility);
  setCat('perf-score', scores.performance);
  setCat('seo-score',  scores.seo);

  // Findings summary
  // Critical = confirmed violations (critical/serious impact) + SEO errors
  const a11yCritical = accessibility.violations.filter(
    v => v.impact === 'critical' || v.impact === 'serious'
  ).length;
  const seoCritical = seo.findings.filter(f => f.category === 'error').length;

  // Warnings = moderate/minor violations + incomplete a11y + SEO warnings
  const a11yWarning = accessibility.violations.filter(
    v => v.impact === 'moderate' || v.impact === 'minor'
  ).length;
  const seoWarning = seo.findings.filter(f => f.category === 'warning').length;

  // Passed = axe passes + SEO passes
  const passed = accessibility.passCount + seo.findings.filter(f => f.category === 'pass').length;

  $('pill-critical').textContent = a11yCritical + seoCritical;
  $('pill-warning').textContent  = a11yWarning + accessibility.incompleteCount + seoWarning;
  $('pill-passed').textContent   = passed;
}

// ── Save Audit Data ───────────────────────────────────────────────────────────
async function saveAuditData(data) {
  try {
    // Full audit for report.html
    await chrome.storage.local.set({ latestReport: data });

    // Lightweight normalized record for history
    const record = {
      id: Date.now(),
      url: data.url,
      hostname: data.hostname,
      pageTitle: data.pageTitle,
      auditedAt: data.auditedAt,
      scores: data.scores,
      summary: {
        violationCount: data.accessibility.violationCount,
        incompleteCount: data.accessibility.incompleteCount,
        seoErrorCount:   data.seo.findings.filter(f => f.category === 'error').length,
        seoWarningCount: data.seo.findings.filter(f => f.category === 'warning').length,
      },
    };

    const { auditHistory = [] } = await chrome.storage.local.get('auditHistory');
    const updated = [record, ...auditHistory].slice(0, 20); // cap at 20
    await chrome.storage.local.set({ auditHistory: updated });

  } catch (err) {
    // Storage failure is non-fatal — audit still displayed to user
    console.warn('[SiteAudit Pro] Storage error:', err);
  }
}

// ── On Load: show current hostname ────────────────────────────────────────────
(async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      try {
        $('header-url').textContent = new URL(tab.url).hostname;
        $('header-url').title = tab.url;
      } catch (_) {}
    }
  } catch (_) {}
})();

// ── Event Listeners ───────────────────────────────────────────────────────────
$('runAuditBtn').addEventListener('click', runAudit);

$('retryBtn').addEventListener('click', () => {
  showState('initial');
});

$('auditAgainBtn').addEventListener('click', () => {
  lastAuditData = null;
  showState('initial');
});

$('generateReportBtn').addEventListener('click', () => {
  if (!lastAuditData) return;
  // Data is already saved to storage; just open the report page.
  chrome.runtime.sendMessage({ type: 'OPEN_REPORT' });
});

$('historyBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('history.html') });
});
