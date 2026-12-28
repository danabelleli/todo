/* global chrome */
// Clicking the toolbar icon opens Alba, or goes to its tab if it's already open.
chrome.action.onClicked.addListener(async () => {
  const [open] = await chrome.runtime.getContexts({ contextTypes: ["TAB"] });
  if (open) {
    await chrome.tabs.update(open.tabId, { active: true });
    await chrome.windows.update(open.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url: "index.html" });
  }
});
