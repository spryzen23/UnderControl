import { getProviderConfig } from "../storage.js";
import { embedText } from "../providers/embeddings.js";
import { supportsEmbeddings } from "../popupConfig.js";
import {
  createMemoryEntry,
  saveMemoryEntry,
  loadMemories,
  deleteMemoryEntry,
} from "./memoryStore.js";
import { searchMemories } from "./memorySearch.js";

function shouldEmbedOnSave(config) {
  const mode = config.smartSearch || "auto";
  if (mode === "off") return false;
  if (mode === "on") return true;
  return mode === "auto";
}

export async function saveToMemory({ url, pageTitle, summary, highlights = [] }) {
  const config = await getProviderConfig();
  const cleanSummary = { ...summary };
  delete cleanSummary._highlights;
  const allHighlights = [
    ...highlights,
    ...(summary?._highlights || []),
  ].filter(Boolean);

  let embedding = null;

  if (
    shouldEmbedOnSave(config) &&
    supportsEmbeddings(config.provider) &&
    config.apiKey?.trim()
  ) {
    try {
      const draft = createMemoryEntry({
        url,
        pageTitle,
        summary: cleanSummary,
        highlights: allHighlights,
      });
      embedding = await embedText(config, draft.searchText);
    } catch (err) {
      console.warn("Embedding on save failed, using keyword search only:", err);
    }
  }

  const entry = createMemoryEntry({
    url,
    pageTitle,
    summary: cleanSummary,
    highlights: allHighlights,
    embedding,
  });
  await saveMemoryEntry(entry);
  return entry;
}

export async function searchBrowsingMemory(query) {
  const config = await getProviderConfig();
  return searchMemories(query, config);
}

export async function listMemories() {
  return loadMemories();
}

export async function removeMemory(id) {
  await deleteMemoryEntry(id);
}
