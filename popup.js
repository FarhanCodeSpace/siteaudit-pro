// popup.js - SiteAudit Pro
// Orchestrates: tab detection -> unsupported-page guard -> content script injection
// -> RUN_AUDIT message -> score computation -> display -> storage.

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
const UNSUPPORTED_PATTERNS = [
  /^chrome:/i,
  /^chrome-extension:/i,
  /^chrome-search:/i,
  /^chrome-untrusted:/i,
  /^edge:/i,
  /^brave:/i,
  /^opera:/i,
  /^vivaldi:/i,
  /^about:/i,
  /^data:/i,
  /^moz-extension:/i,
  /^devtools:/i,
  /^view-source:/i,
];

const UNSUPPORTED_HOSTS = ['chrome.google.com', 'chromewebstore.google.com'];

function isUnsupportedUrl(url) {
  if (!url) return true;
  if (UNSUPPORTED_PATTERNS.some(p => p.test(url))) return true;
  try {
    const u = new URL(url);
    if (UNSUPPORTED_HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h))) return true;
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

function meterBgClass(s) {
  if (s >= 90) return 'cat-meter-fill bg-good';
  if (s >= 50) return 'cat-meter-fill bg-mid';
  return 'cat-meter-fill bg-poor';
}

function ringClass(s) {
  if (s >= 90) return 'ring-fill ring-good';
  if (s >= 50) return 'ring-fill ring-mid';
  return 'ring-fill ring-poor';
}

// ── Content Script Injection ──────────────────────────────────────────────────
async function ensureContentScript(tabId) {
  try {
    const resp = await chrome.tabs.sendMessage(tabId, { type: 'PING' });
    if (resp && resp.pong) {
      if (!resp.axeLoaded) {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ['lib/axe.min.js'],
        });
      }
      return;
    }
  } catch (_) {}

  const [{ result: axeAlreadyLoaded }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => typeof window.axe !== 'undefined',
  });

  if (!axeAlreadyLoaded) {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['lib/axe.min.js'],
    });
  }

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content.js'],
  });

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
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = activeTab;

    if (!tab || !tab.id) {
      throw new Error('Could not access the current tab.');
    }

    if (tab.url) {
      try {
        const hostname = new URL(tab.url).hostname;
        $('header-url').textContent = hostname;
        const wrap = $('header-url-wrap');
        if (wrap) wrap.title = tab.url;
      } catch (_) {}
    }

    if (isUnsupportedUrl(tab.url)) {
      throw new Error(
        'This page cannot be audited by Chrome extensions.\n\n' +
        'Chrome restricts script injection on internal browser pages (chrome://, about:), ' +
        'extension pages, and the Chrome Web Store.\n\n' +
        'Navigate to a normal webpage and try again.'
      );
    }

    updateStep('a11y', 'running');

    t1 = setTimeout(() => {
      updateStep('a11y', 'done');
      updateStep('perf', 'running');
    }, 1200);

    t2 = setTimeout(() => {
      updateStep('perf', 'done');
      updateStep('seo', 'running');
    }, 2400);

    await ensureContentScript(tab.id);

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

    clearTimeout(t1); clearTimeout(t2);

    if (!response || !response.success) {
      throw new Error(response?.error || 'The audit returned an unexpected error. Please try again.');
    }

    updateStep('a11y', 'done');
    updateStep('perf', 'done');
    updateStep('seo',  'done');
    await new Promise(r => setTimeout(r, 350));

    const { scoreAccessibility, scorePerformance, scoreSEO, scoreOverall } = window.SiteAuditScoring;
    const data = response.data;

    const a11yScore = scoreAccessibility(data.accessibility.violations, data.accessibility.incomplete);
    const perfScore = scorePerformance(data.performance);
    const seoScore  = scoreSEO(data.seo.findings);
    const overall   = scoreOverall(a11yScore, perfScore, seoScore);

    data.scores = { overall, accessibility: a11yScore, performance: perfScore, seo: seoScore };
    lastAuditData = data;

    renderResults(data);
    showState('results');

    await saveAuditData(data);

  } catch (err) {
    clearTimeout(t1);
    clearTimeout(t2);

    const msgEl = $('error-message');
    if (msgEl) msgEl.textContent = err.message || 'An unexpected error occurred.';
    showState('error');
  } finally {
    $('runAuditBtn').disabled = false;
  }
}

// ── Render Results & Score Animation ──────────────────────────────────────────
function renderResults(data) {
  const { scores, accessibility, seo } = data;

  // Overall Score Ring Animation (Radius 42 -> Circumference = 263.89)
  const ringCircle = $('overall-ring-circle');
  if (ringCircle) {
    ringCircle.setAttribute('class', ringClass(scores.overall));
    const circumference = 264;
    const offset = circumference - (scores.overall / 100) * circumference;
    ringCircle.style.strokeDashoffset = offset;
  }

  // Count-up overall number animation
  const valueEl = $('overall-value');
  if (valueEl) {
    let current = 0;
    const target = scores.overall;
    const duration = 1000;
    const startTime = performance.now();

    function step(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      current = Math.floor(progress * target);
      valueEl.textContent = current;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        valueEl.textContent = target;
      }
    }
    requestAnimationFrame(step);
  }

  const ratingLabelEl = $('overall-rating-label');
  if (ratingLabelEl) {
    const ratingText = scores.overall >= 90 ? 'Good' : scores.overall >= 50 ? 'Needs Improvement' : 'Poor';
    const tagClass = scores.overall >= 90 ? 'r-good' : scores.overall >= 50 ? 'r-mid' : 'r-poor';
    ratingLabelEl.innerHTML = `<span class="rating-badge ${tagClass}">${ratingText}</span>`;
  }

  // Category values & meters
  function setCat(id, meterId, score) {
    const el = $(id);
    const meter = $(meterId);
    if (el) {
      el.textContent = score;
      el.className = 'cat-value ' + scoreColorClass(score);
    }
    if (meter) {
      meter.className = meterBgClass(score);
      setTimeout(() => { meter.style.width = score + '%'; }, 100);
    }
  }
  setCat('a11y-score', 'a11y-meter-bar', scores.accessibility);
  setCat('perf-score', 'perf-meter-bar', scores.performance);
  setCat('seo-score',  'seo-meter-bar',  scores.seo);

  // Findings summary
  const a11yCritical = accessibility.violations.filter(
    v => v.impact === 'critical' || v.impact === 'serious'
  ).length;
  const seoCritical = seo.findings.filter(f => f.category === 'error').length;

  const a11yWarning = accessibility.violations.filter(
    v => v.impact === 'moderate' || v.impact === 'minor'
  ).length;
  const seoWarning = seo.findings.filter(f => f.category === 'warning').length;

  const passed = accessibility.passCount + seo.findings.filter(f => f.category === 'pass').length;

  $('pill-critical').textContent = a11yCritical + seoCritical;
  $('pill-warning').textContent  = a11yWarning + accessibility.incompleteCount + seoWarning;
  $('pill-passed').textContent   = passed;
}

// ── Save Audit Data ───────────────────────────────────────────────────────────
async function saveAuditData(data) {
  try {
    await chrome.storage.local.set({ latestReport: data });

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
    const updated = [record, ...auditHistory].slice(0, 20);
    await chrome.storage.local.set({ auditHistory: updated });

  } catch (_) {}
}

// ── On Load: show current hostname ────────────────────────────────────────────
(async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      try {
        const hostname = new URL(tab.url).hostname;
        $('header-url').textContent = hostname;
        const wrap = $('header-url-wrap');
        if (wrap) wrap.title = tab.url;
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
  chrome.runtime.sendMessage({ type: 'OPEN_REPORT' });
});

$('historyBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('history.html') });
});
