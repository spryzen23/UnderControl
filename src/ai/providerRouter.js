import { PageSummarySchema, RewrittenPageSchema } from "./schemas.js";
import { getProviderConfig } from "./storage.js";
import {
  buildSummarizePrompt,
  buildRewritePrompt,
  buildSelectionPrompt,
} from "./prompts.js";
import { extractJsonFromText } from "./jsonUtils.js";
import { preparePageTextForAi } from "./deepRead.js";
import { completeChat as openaiCompatible } from "./providers/openaiCompatible.js";
import { completeChat as anthropicComplete } from "./providers/anthropic.js";
import { completeChat as geminiComplete } from "./providers/gemini.js";

const SYSTEM_JSON = "You are a helpful assistant that always responds with valid JSON only.";

const OPENAI_COMPAT_PROVIDERS = new Set([
  "openai",
  "openrouter",
  "groq",
  "ollama",
  "lmstudio",
  "custom",
]);

async function completeWithProvider(config, systemPrompt, userPrompt) {
  const needsKey = !["ollama", "lmstudio"].includes(config.provider);
  if (needsKey && !config.apiKey?.trim()) {
    throw new Error("API key is required for the selected provider.");
  }

  if (config.provider === "anthropic") {
    return anthropicComplete(config, systemPrompt, userPrompt);
  }
  if (config.provider === "gemini") {
    return geminiComplete(config, systemPrompt, userPrompt);
  }
  if (OPENAI_COMPAT_PROVIDERS.has(config.provider)) {
    return openaiCompatible(config, systemPrompt, userPrompt);
  }
  throw new Error(`Unknown provider: ${config.provider}`);
}

async function completeJson(config, systemPrompt, userPrompt, schema) {
  const raw = await completeWithProvider(config, systemPrompt, userPrompt);
  const json = extractJsonFromText(raw);
  return schema.parse(json);
}

export async function summarizePage(pageTitle, pageText) {
  const config = await getProviderConfig();
  const prepared = preparePageTextForAi(pageText, config.deepRead || "auto");
  const prompt = buildSummarizePrompt(pageTitle, prepared);
  return completeJson(config, SYSTEM_JSON, prompt, PageSummarySchema);
}

export async function rewritePage(pageTitle, pageText, mode) {
  const config = await getProviderConfig();
  const prepared = preparePageTextForAi(pageText, config.deepRead || "auto");
  const prompt = buildRewritePrompt(pageTitle, prepared, mode);
  return completeJson(config, SYSTEM_JSON, prompt, RewrittenPageSchema);
}

export async function answerSelection(selection, question) {
  const config = await getProviderConfig();
  const prompt = buildSelectionPrompt(selection, question);
  return completeWithProvider(
    config,
    "You are a helpful study assistant. Answer concisely.",
    prompt
  );
}
