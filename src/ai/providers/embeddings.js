import { resolveEmbeddingModel } from "../popupConfig.js";

export async function embedText(config, text) {
  const input = (text || "").slice(0, 8000);
  if (!input.trim()) {
    throw new Error("Nothing to embed");
  }

  const model =
    config.embeddingModel ||
    resolveEmbeddingModel(config.provider, config.embeddingQuality);

  if (config.provider === "gemini") {
    return embedGemini(config, input, model);
  }
  if (config.provider === "openai") {
    return embedOpenAI(config, input, model);
  }
  throw new Error(
    `Semantic search requires OpenAI or Gemini. Current provider: ${config.provider}`
  );
}

async function embedOpenAI(config, text, model) {
  const baseUrl = (config.baseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
  const response = await fetch(`${baseUrl}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey || ""}`,
    },
    body: JSON.stringify({ model, input: text }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Embedding error ${response.status}: ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const vector = data.data?.[0]?.embedding;
  if (!vector?.length) throw new Error("No embedding in OpenAI response");
  return vector;
}

async function embedGemini(config, text, model) {
  const baseUrl = (
    config.baseUrl || "https://generativelanguage.googleapis.com/v1beta"
  ).replace(/\/$/, "");
  const url = `${baseUrl}/models/${model}:embedContent?key=${encodeURIComponent(config.apiKey || "")}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: { parts: [{ text }] },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Embedding error ${response.status}: ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const vector = data.embedding?.values;
  if (!vector?.length) throw new Error("No embedding in Gemini response");
  return vector;
}
