// scoring.js — SiteAudit Pro Scoring Engine
// ============================================================
// All scores produced here are SiteAudit Pro's own transparent
// heuristic scores (0–100). They are NOT Google Lighthouse scores.
//
// Algorithm overview:
//   Raw findings → normalize severity → weighted penalty → category score
//   Category scores → weighted average → overall score
//
// Overall score weights:
//   Accessibility 35% | Performance 35% | SEO 30%
// ============================================================

'use strict';

// ── Performance Thresholds ─────────────────────────────────────────────────
// Based on Web Vitals guidance from web.dev/vitals.
// Each metric has:
//   good  — at or below this value is "good"
//   poor  — above this value is "poor" (between good–poor = "needs improvement")
//   unit  — display unit
//   label — human-readable name
const PERF_THRESHOLDS = {
  fcp:  { good: 1800, poor: 3000, unit: 'ms', label: 'First Contentful Paint' },
  lcp:  { good: 2500, poor: 4000, unit: 'ms', label: 'Largest Contentful Paint' },
  cls:  { good: 0.1,  poor: 0.25, unit: '',   label: 'Cumulative Layout Shift' },
  ttfb: { good: 800,  poor: 1800, unit: 'ms', label: 'Time to First Byte' },
  dcl:  { good: 2000, poor: 5000, unit: 'ms', label: 'DOM Content Loaded' },
  load: { good: 3000, poor: 7000, unit: 'ms', label: 'Page Load' },
};

/**
 * Returns the Web Vitals rating for a given metric value.
 * @param {string} metric — key from PERF_THRESHOLDS
 * @param {number|null} value
 * @returns {'good'|'needs-improvement'|'poor'|'na'}
 */
function getMetricRating(metric, value) {
  if (value === null || value === undefined) return 'na';
  const t = PERF_THRESHOLDS[metric];
  if (!t) return 'na';
  if (value <= t.good) return 'good';
  if (value <= t.poor) return 'needs-improvement';
  return 'poor';
}

/**
 * Accessibility score (0–100).
 *
 * Penalty per violation:
 *   critical = 10 pts × min(affectedNodes, 5)
 *   serious  =  6 pts × min(affectedNodes, 5)
 *   moderate =  3 pts × min(affectedNodes, 5)
 *   minor    =  1 pt  × min(affectedNodes, 5)
 *
 * Incomplete findings (unconfirmed) apply 30% of the violation weight.
 * Total penalty is capped at 100 to prevent absurd results on pages with many minor issues.
 *
 * @param {Array} violations — confirmed axe violations
 * @param {Array} incomplete — axe incomplete (needs review)
 * @returns {number} 0–100
 */
function scoreAccessibility(violations, incomplete) {
  const impactWeight = { critical: 10, serious: 6, moderate: 3, minor: 1 };

  let penalty = 0;

  for (const v of (violations || [])) {
    const w = impactWeight[v.impact] || 2;
    const nodeMultiplier = Math.min(v.affectedCount || 1, 5);
    penalty += w * nodeMultiplier;
  }

  // Incomplete = unconfirmed failures → partial penalty
  for (const v of (incomplete || [])) {
    const w = (impactWeight[v.impact] || 2) * 0.3;
    penalty += w;
  }

  penalty = Math.min(penalty, 100);
  return Math.max(0, Math.round(100 - penalty));
}

/**
 * Performance score (0–100).
 *
 * Metric contributions (total possible deduction = 100):
 *   FCP  — up to 20 pts
 *   LCP  — up to 25 pts
 *   CLS  — up to 20 pts
 *   TTFB — up to 15 pts
 *   Page weight (KB) — up to 10 pts
 *   DOM node count   — up to  5 pts
 *   Resource count   — up to  5 pts
 *
 * Metrics unavailable (null) do not deduct points.
 *
 * @param {Object} perf — performance data from content script
 * @returns {number} 0–100
 */
function scorePerformance(perf) {
  let score = 100;

  function deductMetric(metric, value, niPenalty, poorPenalty) {
    const rating = getMetricRating(metric, value);
    if (rating === 'poor') score -= poorPenalty;
    else if (rating === 'needs-improvement') score -= niPenalty;
    // 'good' and 'na' → no deduction
  }

  deductMetric('fcp',  perf.fcp,  10, 20);
  deductMetric('lcp',  perf.lcp,  12, 25);
  deductMetric('cls',  perf.cls,  10, 20);
  deductMetric('ttfb', perf.ttfb,  7, 15);

  // Page weight
  if (perf.totalTransferKB > 5000)      score -= 10;
  else if (perf.totalTransferKB > 3000) score -= 5;

  // DOM size
  if (perf.domNodes > 1500)      score -= 5;
  else if (perf.domNodes > 800)  score -= 2;

  // Resource count
  if (perf.resourceCount > 100)     score -= 5;
  else if (perf.resourceCount > 50) score -= 2;

  return Math.max(0, Math.round(score));
}

/**
 * SEO score (0–100).
 *
 * Penalty per finding category:
 *   error   — 15 pts each (critical SEO problem)
 *   warning —  6 pts each (recommended improvement)
 *   info    —  0 pts      (optional enhancement, no penalty)
 *   pass    —  0 pts
 *
 * Penalty is capped at 100.
 *
 * @param {Array} findings — SEO findings from content script
 * @returns {number} 0–100
 */
function scoreSEO(findings) {
  let penalty = 0;
  for (const f of (findings || [])) {
    if (f.category === 'error')   penalty += 15;
    if (f.category === 'warning') penalty += 6;
    // info and pass: no penalty
  }
  penalty = Math.min(penalty, 100);
  return Math.max(0, Math.round(100 - penalty));
}

/**
 * Overall score — weighted average of category scores.
 * Weights: Accessibility 35% | Performance 35% | SEO 30%
 *
 * @param {number} a11y
 * @param {number} perf
 * @param {number} seo
 * @returns {number} 0–100
 */
function scoreOverall(a11y, perf, seo) {
  return Math.round(a11y * 0.35 + perf * 0.35 + seo * 0.30);
}

// ── Export via window namespace (plain script, no module system) ─────────────
window.SiteAuditScoring = {
  PERF_THRESHOLDS,
  getMetricRating,
  scoreAccessibility,
  scorePerformance,
  scoreSEO,
  scoreOverall,
};
