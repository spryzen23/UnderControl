import { embedText } from "../providers/embeddings.js";
import { supportsEmbeddings } from "../popupConfig.js";
import { loadMemories } from "./memoryStore.js";

function cosineSimilarity(a, b) {
  if (!a?.length || !b?.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export function keywordSearch(memories, query) {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 1);
  if (!terms.length) return [];

  return memories
    .map((memory) => {
      const text = memory.searchText || "";
      const score = terms.reduce((acc, term) => (text.includes(term) ? acc + 1 : acc), 0);
      return { memory, score, method: "keyword" };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

export async function semanticSearch(memories, query, config) {
  const withVectors = memories.filter((m) => m.embedding?.length);
  if (!withVectors.length) return [];

  const queryVector = await embedText(config, query);
  return withVectors
    .map((memory) => ({
      memory,
      score: cosineSimilarity(queryVector, memory.embedding),
      method: "semantic",
    }))
    .filter((r) => r.score > 0.2)
    .sort((a, b) => b.score - a.score);
}

export async function searchMemories(query, config) {
  const memories = await loadMemories();
  if (!query?.trim()) return { results: [], memories };

  const trimmed = query.trim();
  const smartMode = config.smartSearch || "auto";

  if (smartMode === "off") {
    return { results: keywordSearch(memories, trimmed).slice(0, 15), memories };
  }

  const keywordResults = keywordSearch(memories, trimmed);
  const canSemantic =
    smartMode !== "off" &&
    supportsEmbeddings(config.provider) &&
    config.apiKey?.trim();

  if (!canSemantic) {
    return { results: keywordResults.slice(0, 15), memories };
  }

  try {
    const semanticResults = await semanticSearch(memories, trimmed, config);
    if (!semanticResults.length) {
      return { results: keywordResults.slice(0, 15), memories };
    }

    const byId = new Map();
    for (const r of semanticResults) {
      byId.set(r.memory.id, r);
    }
    for (const r of keywordResults) {
      if (!byId.has(r.memory.id)) {
        byId.set(r.memory.id, { ...r, score: r.score * 0.5 });
      }
    }
    const merged = [...byId.values()].sort((a, b) => b.score - a.score);
    return { results: merged.slice(0, 15), memories };
  } catch {
    return { results: keywordSearch(memories, trimmed).slice(0, 15), memories };
  }
}
