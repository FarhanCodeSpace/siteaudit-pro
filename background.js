// background.js — SiteAudit Pro service worker
// Opens the report tab when the popup requests it.
// All audit processing, scoring, and storage happen in popup.js.

'use strict';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'OPEN_REPORT') {
    // The latest report data is already stored to chrome.storage.local by popup.js.
    // Just open the report page.
    chrome.tabs.create({ url: chrome.runtime.getURL('report.html') });
    return false;
  }
  return false;
});
