import { z } from "zod";

export const FeatureModeSchema = z.enum(["off", "auto", "on"]);
export const EmbeddingQualitySchema = z.enum(["standard", "high"]);

export const AIProviderConfigSchema = z.object({
  provider: z.enum([
    "openai",
    "anthropic",
    "gemini",
    "openrouter",
    "groq",
    "ollama",
    "lmstudio",
    "custom",
  ]),
  apiKey: z.string().optional(),
  baseUrl: z.string().url().optional(),
  chatModel: z.string(),
  embeddingModel: z.string().optional(),
  smartSearch: FeatureModeSchema.default("auto"),
  deepRead: FeatureModeSchema.default("auto"),
  embeddingQuality: EmbeddingQualitySchema.default("standard"),
});

export const STORAGE_KEY = "AiProviderConfig2b31b2d3";
export const MEMORY_STORAGE_KEY = "BrowsingMemory2b31b2d3";
export const LEGACY_API_KEY = "ApiKey2b31b2d3";
export const LEGACY_MODEL_KEY = "GeminiModel2b31b2d3";

export const LOCAL_PROVIDERS = new Set(["ollama", "lmstudio", "custom"]);
export const EMBEDDING_SUPPORTED_PROVIDERS = new Set(["openai", "gemini"]);

export const DEEP_READ_CHAR_THRESHOLD = 8000;

export const PROVIDER_MODELS = {
  openai: ["gpt-4.1-mini", "gpt-4.1", "gpt-4o", "gpt-4o-mini"],
  anthropic: [
    "claude-3-5-haiku-latest",
    "claude-3-5-sonnet-latest",
    "claude-3-opus-20240229",
  ],
  gemini: [
    "gemini-2.0-flash",            // default — stable, free tier
    "gemini-2.0-flash-lite",       // fastest / lowest cost
    "gemini-2.5-flash",            // best quality, free tier
    "gemini-2.5-flash-lite",       // lighter 2.5 variant
    "gemini-2.5-pro",              // highest quality (may need billing)
  ],
  openrouter: [
    "openai/gpt-4.1-mini",
    "openai/gpt-4o",
    "anthropic/claude-3.5-haiku",
    "google/gemini-2.0-flash-001",
  ],
  groq: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"],
  ollama: ["llama3.2", "llama3.1", "mistral", "qwen2.5", "phi3"],
  lmstudio: ["local-model", "llama-3.2-3b-instruct", "mistral-7b-instruct"],
  custom: ["default", "local-model"],
};

export const PROVIDER_DEFAULTS = {
  openai: {
    baseUrl: "https://api.openai.com/v1",
    chatModel: "gpt-4.1-mini",
    embeddingModel: "text-embedding-3-small",
  },
  anthropic: {
    baseUrl: "https://api.anthropic.com/v1",
    chatModel: "claude-3-5-haiku-latest",
  },
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    chatModel: "gemini-2.0-flash",
    embeddingModel: "text-embedding-004",
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    chatModel: "openai/gpt-4.1-mini",
  },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    chatModel: "llama-3.3-70b-versatile",
  },
  ollama: {
    baseUrl: "http://localhost:11434/v1",
    chatModel: "llama3.2",
  },
  lmstudio: {
    baseUrl: "http://localhost:1234/v1",
    chatModel: "local-model",
  },
  custom: {
    baseUrl: "http://localhost:8080/v1",
    chatModel: "default",
  },
};

export function getChatModelOptions(provider, currentModel) {
  const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.gemini;
  const models = [...(PROVIDER_MODELS[provider] || [defaults.chatModel])];
  if (currentModel && !models.includes(currentModel)) {
    models.unshift(currentModel);
  }
  return models;
}

export function shouldShowBaseUrl(provider, baseUrl) {
  if (LOCAL_PROVIDERS.has(provider)) return true;
  const defaultUrl = PROVIDER_DEFAULTS[provider]?.baseUrl;
  if (baseUrl && defaultUrl && baseUrl.trim() !== defaultUrl) return true;
  return false;
}

export function resolveEmbeddingModel(provider, quality = "standard") {
  const high = quality === "high";
  if (provider === "openai") {
    return high ? "text-embedding-3-large" : "text-embedding-3-small";
  }
  if (provider === "gemini") {
    return "text-embedding-004";
  }
  return PROVIDER_DEFAULTS.openai.embeddingModel;
}

export function supportsEmbeddings(provider) {
  return EMBEDDING_SUPPORTED_PROVIDERS.has(provider);
}

export function buildDefaultConfig(provider = "gemini") {
  const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.gemini;
  return {
    provider,
    apiKey: "",
    baseUrl: defaults.baseUrl,
    chatModel: defaults.chatModel,
    embeddingModel: resolveEmbeddingModel(provider, "standard"),
    smartSearch: "auto",
    deepRead: "auto",
    embeddingQuality: "standard",
  };
}
