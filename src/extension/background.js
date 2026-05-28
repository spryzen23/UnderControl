import { summarizePage, rewritePage, answerSelection } from "../ai/providerRouter.js";
import {
  saveToMemory,
  searchBrowsingMemory,
  listMemories,
  removeMemory,
} from "../ai/memory/memoryService.js";

function uuidv4() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "triggerGetSelection") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length === 0) {
        sendResponse({ error: "No active tabs available." });
        return;
      }

      const activeTabId = tabs[0].id;

      chrome.tabs.sendMessage(activeTabId, { action: "getSelection" }, (response) => {
        if (chrome.runtime.lastError) {
          sendResponse({ error: chrome.runtime.lastError.message });
        } else if (response?.selectedText) {
          const newsearch = response.selectedText;
          sendResponse({ selectedText: response.selectedText });

          const uri = `https://www.google.com/search?q=${encodeURIComponent(newsearch)}`;

          chrome.tabs.query({ active: true, currentWindow: true }, (tabs2) => {
            if (tabs2.length === 0) return;

            const activeTab = tabs2[0];
            const guid = uuidv4();
            const first8Chars = guid.substring(0, 8);

            if (activeTab.groupId === -1) {
              chrome.tabs.group({ tabIds: [activeTab.id] }, (newGroupId) => {
                chrome.tabGroups.update(newGroupId, {
                  collapsed: false,
                  title: "GRP" + first8Chars,
                  color: "blue",
                });

                chrome.tabs.create(
                  {
                    url: uri,
                    active: false,
                    index: activeTab.index + 1,
                  },
                  (newTab) => {
                    chrome.tabs.group({ groupId: newGroupId, tabIds: [newTab.id] });
                  }
                );
              });
            } else {
              chrome.tabs.create(
                {
                  url: uri,
                  active: false,
                  index: activeTab.index + 1,
                },
                (newTab) => {
                  chrome.tabs.group({ groupId: activeTab.groupId, tabIds: [newTab.id] });
                }
              );
            }
          });

          sendResponse({ status: "Key received" });
        } else {
          sendResponse({ error: "No response from content script." });
        }
      });
    });
    return true;
  }

  if (message.action === "ai:summarizePage") {
    summarizePage(message.pageTitle || "", message.pageText || "")
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message.action === "ai:rewritePage") {
    rewritePage(
      message.pageTitle || "",
      message.pageText || "",
      message.mode || "summary"
    )
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message.action === "ai:selectionAnswer") {
    answerSelection(message.selection || "", message.question || "")
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message.action === "memory:save") {
    saveToMemory({
      url: message.url || "",
      pageTitle: message.pageTitle || "",
      summary: message.summary,
      highlights: message.highlights || [],
    })
      .then((entry) => sendResponse({ ok: true, data: entry }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message.action === "memory:search") {
    searchBrowsingMemory(message.query || "")
      .then(({ results }) =>
        sendResponse({
          ok: true,
          data: results.map((r) => ({
            id: r.memory.id,
            url: r.memory.url,
            pageTitle: r.memory.pageTitle,
            summary: r.memory.summary,
            savedAt: r.memory.savedAt,
            score: r.score,
            method: r.method,
          })),
        })
      )
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message.action === "memory:list") {
    listMemories()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message.action === "memory:delete") {
    removeMemory(message.id)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  chrome.storage.local.get("SettingsToggle2b31b2d3", (result) => {
    const settings = result.SettingsToggle2b31b2d3 || [];
    const isShortsDisabled = settings.find((s) => s.name === "Youtube Shorts")?.state ?? true;

    if (
      changeInfo.status === "complete" &&
      tab.url?.includes("youtube.com/shorts/") &&
      isShortsDisabled
    ) {
      chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          window.location.href = "https://www.youtube.com/";
        },
      });
    }
  });
});
