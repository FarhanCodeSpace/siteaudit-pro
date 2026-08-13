// content.js — SiteAudit Pro
// Injected into the audited page on demand via chrome.scripting.executeScript.
//
// Lifecycle:
//   First audit on a tab  → popup injects axe-core + this file → listener registers → RUN_AUDIT
//   Repeat audit (same tab, no navigation) → PING succeeds → no re-injection → RUN_AUDIT
//   After page navigation/refresh → context resets → popup re-injects → listener registers fresh
//   SPA navigation (pushState) → context persists → PING still succeeds → RUN_AUDIT on new content
//
// The guard `window.__siteAuditListenerRegistered` prevents double-registration when
// content.js is injected multiple times into the same page context (e.g., rapid clicks).
// It does NOT block subsequent RUN_AUDIT messages — those are handled by the already-live listener.

(function () {
  'use strict';

  if (window.__siteAuditListenerRegistered) return;
  window.__siteAuditListenerRegistered = true;

  // ── Message Listener ──────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message.type === 'PING') {
      sendResponse({ pong: true, axeLoaded: typeof window.axe !== 'undefined' });
      return false; // synchronous response, no need to keep channel open
    }

    if (message.type === 'RUN_AUDIT') {
      runFullAudit()
        .then(data => sendResponse({ success: true, data }))
        .catch(err => sendResponse({ success: false, error: err.message || String(err) }));
      return true; // keep message channel open for the async response
    }

    return false;
  });

  // ── Full Audit Coordinator ────────────────────────────────────────────────
  async function runFullAudit() {
    // Run all three audits. Performance and SEO are synchronous; axe is async.
    const [a11yResult, perfData] = await Promise.all([
      runAccessibilityAudit(),
      Promise.resolve(collectPerformanceMetrics()),
    ]);
    const seoFindings = runSEOAudit();

    return {
      url: location.href,
      hostname: location.hostname || location.host,
      pageTitle: document.title || '',
      auditedAt: new Date().toISOString(),
      accessibility: a11yResult,
      performance: perfData,
      seo: { findings: seoFindings },
    };
  }

  // ── Accessibility Audit (axe-core) ────────────────────────────────────────
  async function runAccessibilityAudit() {
    if (typeof window.axe === 'undefined') {
      throw new Error(
        'axe-core is not loaded. This usually means the page prevented script injection. ' +
        'Try refreshing the page and auditing again.'
      );
    }

    const result = await window.axe.run(document, {
      resultTypes: ['violations', 'incomplete', 'passes'],
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
      },
    });

    // Normalize rule: extract only what we need, limit node data to keep payload small
    function normalizeRule(rule) {
      return {
        id: rule.id,
        impact: rule.impact,
        help: rule.help,
        helpUrl: rule.helpUrl,
        description: rule.description,
        wcag: (rule.tags || []).filter(t => /^wcag/.test(t)),
        affectedCount: rule.nodes.length,
        // At most 3 sample nodes, html snippet capped at 200 chars
        nodes: rule.nodes.slice(0, 3).map(n => ({
          selector: (n.target || []).join(' > '),
          html: (n.html || '').slice(0, 200),
        })),
      };
    }

    return {
      violationCount: result.violations.length,
      incompleteCount: result.incomplete.length,
      passCount: result.passes.length,
      violations: result.violations.map(normalizeRule),
      incomplete: result.incomplete.map(normalizeRule),
      // passes: count only — no detailed data stored (unnecessary bulk)
    };
  }

  // ── Performance Metrics ───────────────────────────────────────────────────
  // Collects real measured values from the browser's Performance API.
  // These reflect THIS page load in THIS browser session.
  // Results are not equivalent to a controlled Lighthouse lab test.
  function collectPerformanceMetrics() {
    try {
      const nav = performance.getEntriesByType('navigation')[0] || {};

      // FCP from paint entries
      const paintEntries = performance.getEntriesByType('paint');
      const fcpEntry = paintEntries.find(e => e.name === 'first-contentful-paint');

      // LCP and CLS — may not be available in all contexts
      let lcp = null;
      let cls = null;
      try {
        if (typeof PerformanceObserver !== 'undefined') {
          const observer = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length) {
              lcp = entries[entries.length - 1].startTime;
            }
          });
          observer.observe({ type: 'largest-contentful-paint', buffered: true });
          const records = observer.takeRecords();
          if (records.length) {
            lcp = records[records.length - 1].startTime;
          }
          observer.disconnect();
        }
      } catch (_) {}

      try {
        if (typeof PerformanceObserver !== 'undefined') {
          const shiftEntries = [];
          const observer = new PerformanceObserver((list) => {
            shiftEntries.push(...list.getEntries());
          });
          observer.observe({ type: 'layout-shift', buffered: true });
          shiftEntries.push(...observer.takeRecords());
          observer.disconnect();

          cls = shiftEntries.reduce(
            (sum, entry) => (!entry.hadRecentInput ? sum + entry.value : sum),
            0
          );
        }
      } catch (_) {
        // layout-shift entry type unsupported in this context -> cls remains null
      }

      // Resource breakdown
      const resources = performance.getEntriesByType('resource');
      const totalTransferBytes = resources.reduce((sum, r) => sum + (r.transferSize || 0), 0);

      const byType = { script: 0, css: 0, img: 0, font: 0, other: 0 };
      resources.forEach(r => {
        const kb = (r.transferSize || 0) / 1024;
        const it = r.initiatorType;
        if (it === 'script') byType.script += kb;
        else if (it === 'css' || it === 'link') byType.css += kb;
        else if (it === 'img' || it === 'image') byType.img += kb;
        else if (it === 'font' || (r.name && /\.(woff2?|ttf|otf|eot)/.test(r.name))) byType.font += kb;
        else byType.other += kb;
      });

      // Top large resources (> 100 KB transfer, max 5)
      const largeResources = [...resources]
        .filter(r => (r.transferSize || 0) > 100 * 1024)
        .sort((a, b) => (b.transferSize || 0) - (a.transferSize || 0))
        .slice(0, 5)
        .map(r => {
          // Truncate URL: strip query string and limit length
          let url = r.name || '';
          try { url = new URL(r.name).pathname; } catch (_) {}
          return {
            url: url.slice(-80),
            type: r.initiatorType || 'other',
            sizeKB: Math.round((r.transferSize || 0) / 1024),
          };
        });

      return {
        ttfb: nav.responseStart ? Math.round(nav.responseStart) : null,
        fcp: fcpEntry ? Math.round(fcpEntry.startTime) : null,
        lcp: lcp !== null ? Math.round(lcp) : null,
        cls: cls !== null ? parseFloat(cls.toFixed(4)) : null,
        dcl: nav.domContentLoadedEventEnd ? Math.round(nav.domContentLoadedEventEnd) : null,
        load: nav.loadEventEnd ? Math.round(nav.loadEventEnd) : null,
        domNodes: document.querySelectorAll('*').length,
        resourceCount: resources.length,
        totalTransferKB: Math.round(totalTransferBytes / 1024),
        jsKB: Math.round(byType.script),
        cssKB: Math.round(byType.css),
        imgKB: Math.round(byType.img),
        fontKB: Math.round(byType.font),
        largeResources,
      };
    } catch (err) {
      // If Performance API is unavailable, return null for all metrics
      return {
        ttfb: null, fcp: null, lcp: null, cls: null,
        dcl: null, load: null, domNodes: null,
        resourceCount: null, totalTransferKB: null,
        jsKB: null, cssKB: null, imgKB: null, fontKB: null,
        largeResources: [],
        _error: err.message,
      };
    }
  }

  // ── SEO / Page Quality Audit ──────────────────────────────────────────────
  // Lightweight page-level SEO checks.
  // Categories: 'error' | 'warning' | 'info' | 'pass'
  //
  // error   → significant SEO problem (affects indexing or usability)
  // warning → recommended improvement (good practice, not always critical)
  // info    → optional enhancement (no score penalty)
  // pass    → check passed
  //
  // Note: axe-core is the authoritative accessibility tool.
  // This audit focuses on SEO and page quality, not accessibility re-checking.
  function runSEOAudit() {
    const findings = [];

    function add(id, category, label, detail) {
      findings.push({ id, category, label, detail });
    }

    // ── Page Title ──────────────────────────────────────────────────────────
    const title = (document.title || '').trim();
    if (!title) {
      add('title-missing', 'error', 'Page Title', 'No title tag found. This is critical for SEO and tab identification.');
    } else if (title.length < 10) {
      add('title-short', 'warning', 'Page Title', `Title is very short (${title.length} chars). Aim for 10–70 characters.`);
    } else if (title.length > 70) {
      add('title-long', 'warning', 'Page Title', `Title may be truncated in search results (${title.length} chars). Aim for under 70 characters.`);
    } else {
      add('title-ok', 'pass', 'Page Title', `Present and ${title.length} characters.`);
    }

    // ── Meta Description ────────────────────────────────────────────────────
    const descEl = document.querySelector('meta[name="description"]');
    const desc = descEl ? (descEl.getAttribute('content') || '').trim() : '';
    if (!desc) {
      add('meta-desc-missing', 'warning', 'Meta Description', 'No meta description found. Add one (50–160 chars) to improve search result click-through rates.');
    } else if (desc.length < 50) {
      add('meta-desc-short', 'warning', 'Meta Description', `Meta description is short (${desc.length} chars). Aim for 50–160 characters.`);
    } else if (desc.length > 160) {
      add('meta-desc-long', 'info', 'Meta Description', `Meta description may be truncated in search results (${desc.length} chars). Aim for under 160 characters.`);
    } else {
      add('meta-desc-ok', 'pass', 'Meta Description', `Present, ${desc.length} characters.`);
    }

    // ── Viewport Meta ────────────────────────────────────────────────────────
    const viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) {
      add('viewport-missing', 'error', 'Viewport Meta', 'No viewport meta tag. The page may not be mobile-friendly, which affects Google rankings.');
    } else {
      add('viewport-ok', 'pass', 'Viewport Meta', 'Present.');
    }

    // ── HTML lang ────────────────────────────────────────────────────────────
    const lang = (document.documentElement.lang || '').trim();
    if (!lang) {
      add('html-lang-missing', 'warning', 'HTML Language Attribute', 'The <html> element has no lang attribute. This affects screen readers and international SEO.');
    } else {
      add('html-lang-ok', 'pass', 'HTML Language Attribute', `Set to "${lang}".`);
    }

    // ── Canonical URL ────────────────────────────────────────────────────────
    const canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      // Absence of canonical is common and not always wrong — info only
      add('canonical-missing', 'info', 'Canonical URL', 'No canonical link element found. Consider adding one to avoid duplicate content issues.');
    } else {
      const href = (canonical.getAttribute('href') || '').trim();
      if (href) {
        add('canonical-ok', 'pass', 'Canonical URL', 'Present.');
      } else {
        add('canonical-empty', 'warning', 'Canonical URL', 'Canonical link element exists but href is empty.');
      }
    }

    // ── H1 Heading ────────────────────────────────────────────────────────────
    const h1s = document.querySelectorAll('h1');
    if (h1s.length === 0) {
      add('h1-missing', 'error', 'H1 Heading', 'No H1 heading found. Every page should have exactly one H1 describing its main topic.');
    } else if (h1s.length > 1) {
      add('h1-multiple', 'warning', 'H1 Heading', `${h1s.length} H1 headings found. Best practice is exactly one H1 per page.`);
    } else {
      const text = h1s[0].textContent.trim();
      if (!text) {
        add('h1-empty', 'warning', 'H1 Heading', 'H1 heading exists but contains no text.');
      } else {
        const display = text.length > 60 ? text.slice(0, 60) + '…' : text;
        add('h1-ok', 'pass', 'H1 Heading', `Present: "${display}"`);
      }
    }

    // ── Heading Hierarchy ─────────────────────────────────────────────────────
    const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'));
    if (headings.length > 1) {
      let hierarchyOk = true;
      let prevLevel = 0;
      for (const h of headings) {
        const level = parseInt(h.tagName[1], 10);
        if (prevLevel > 0 && level > prevLevel + 1) { hierarchyOk = false; break; }
        prevLevel = level;
      }
      if (!hierarchyOk) {
        add('heading-hierarchy', 'warning', 'Heading Hierarchy', 'Heading levels skip (e.g., H1 → H3). This can confuse screen readers and SEO crawlers.');
      } else {
        add('heading-hierarchy-ok', 'pass', 'Heading Hierarchy', 'Heading levels follow a logical order.');
      }

      // Empty headings
      const emptyCount = headings.filter(h => !h.textContent.trim()).length;
      if (emptyCount > 0) {
        add('empty-headings', 'warning', 'Empty Headings', `${emptyCount} empty heading(s) found. Remove or add meaningful content.`);
      }
    }

    // ── Images missing alt attribute ──────────────────────────────────────────
    // Checks only for the complete absence of the alt attribute.
    // alt="" is valid for decorative images and is NOT flagged here.
    // Axe-core is the authority on accessibility violations for alt text content.
    const allImgs = document.querySelectorAll('img');
    const imgsNoAlt = Array.from(allImgs).filter(img => !img.hasAttribute('alt'));
    if (imgsNoAlt.length > 0) {
      add('img-no-alt-attr', 'warning', 'Image Alt Attributes', `${imgsNoAlt.length} of ${allImgs.length} image(s) are missing the alt attribute entirely. Decorative images should use alt=""; descriptive images need meaningful text.`);
    } else if (allImgs.length > 0) {
      add('img-alt-ok', 'pass', 'Image Alt Attributes', `All ${allImgs.length} image(s) have an alt attribute.`);
    }

    // ── Open Graph Tags ────────────────────────────────────────────────────────
    // Missing OG tags are common and optional — use info level only, not errors.
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDesc  = document.querySelector('meta[property="og:description"]');
    const ogImage = document.querySelector('meta[property="og:image"]');
    const ogCount = [ogTitle, ogDesc, ogImage].filter(Boolean).length;

    if (ogCount === 0) {
      add('og-missing', 'info', 'Open Graph Tags', 'No Open Graph tags found. Adding og:title, og:description, and og:image improves social media sharing previews.');
    } else if (ogCount < 3) {
      const missing = [];
      if (!ogTitle) missing.push('og:title');
      if (!ogDesc)  missing.push('og:description');
      if (!ogImage) missing.push('og:image');
      add('og-partial', 'info', 'Open Graph Tags', `Open Graph tags partially present. Missing: ${missing.join(', ')}.`);
    } else {
      add('og-ok', 'pass', 'Open Graph Tags', 'og:title, og:description, and og:image are all present.');
    }

    // ── Robots Meta ───────────────────────────────────────────────────────────
    // Absence of robots meta is normal — only flag if noindex is set.
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      const content = (robotsMeta.getAttribute('content') || '').toLowerCase();
      if (content.includes('noindex')) {
        add('robots-noindex', 'warning', 'Robots Meta', `Page has "noindex" in the robots meta tag — search engines will not index this page. Verify this is intentional.`);
      } else {
        add('robots-ok', 'pass', 'Robots Meta', `Robots directive: "${robotsMeta.getAttribute('content') || ''}".`);
      }
    }
    // No robots meta → no finding (it's the default)

    return findings;
  }

})();
