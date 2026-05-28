import { MEMORY_STORAGE_KEY } from "../popupConfig.js";

const MAX_MEMORIES = 200;

export function buildSearchText(summary, pageTitle, highlights = []) {
  const parts = [
    pageTitle,
    summary?.title,
    summary?.summary,
    ...(summary?.keyPoints || []),
    ...(summary?.actionItems || []),
    ...(summary?.tags || []),
    ...highlights,
  ];
  return parts.filter(Boolean).join(" ").toLowerCase();
}

export async function loadMemories() {
  const result = await chrome.storage.local.get(MEMORY_STORAGE_KEY);
  return result[MEMORY_STORAGE_KEY] || [];
}

export async function saveMemories(memories) {
  await chrome.storage.local.set({
    [MEMORY_STORAGE_KEY]: memories.slice(0, MAX_MEMORIES),
  });
}

export async function saveMemoryEntry(entry) {
  const memories = await loadMemories();
  const withoutUrl = memories.filter((m) => m.url !== entry.url);
  withoutUrl.unshift(entry);
  await saveMemories(withoutUrl);
  return entry;
}

export async function deleteMemoryEntry(id) {
  const memories = await loadMemories();
  await saveMemories(memories.filter((m) => m.id !== id));
}

export function createMemoryEntry({ url, pageTitle, summary, highlights = [], embedding = null }) {
  return {
    id: crypto.randomUUID(),
    url,
    pageTitle: pageTitle || summary?.title || "Untitled",
    savedAt: Date.now(),
    summary,
    highlights,
    searchText: buildSearchText(summary, pageTitle, highlights),
    embedding,
  };
}
