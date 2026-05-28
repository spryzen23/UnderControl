import {
  AIProviderConfigSchema,
  STORAGE_KEY,
  LEGACY_API_KEY,
  LEGACY_MODEL_KEY,
  PROVIDER_DEFAULTS,
} from "./schemas.js";
import { buildDefaultConfig, resolveEmbeddingModel } from "./popupConfig.js";

function getDefaults(provider) {
  return PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.gemini;
}

export { buildDefaultConfig } from "./popupConfig.js";

function normalizeConfig(raw) {
  const defaults = getDefaults(raw.provider || "gemini");
  return {
    ...buildDefaultConfig(raw.provider || "gemini"),
    ...raw,
    baseUrl: raw.baseUrl || defaults.baseUrl,
    chatModel: raw.chatModel || defaults.chatModel,
    embeddingModel:
      raw.embeddingModel ||
      resolveEmbeddingModel(raw.provider, raw.embeddingQuality || "standard"),
    smartSearch: raw.smartSearch || "auto",
    deepRead: raw.deepRead || "auto",
    embeddingQuality: raw.embeddingQuality || "standard",
  };
}

export async function getProviderConfig() {
  const result = await chrome.storage.local.get([
    STORAGE_KEY,
    LEGACY_API_KEY,
    LEGACY_MODEL_KEY,
  ]);

  if (result[STORAGE_KEY]) {
    const parsed = AIProviderConfigSchema.safeParse(normalizeConfig(result[STORAGE_KEY]));
    if (parsed.success) {
      return parsed.data;
    }
  }

  const legacyKey = result[LEGACY_API_KEY];
  const legacyModel = result[LEGACY_MODEL_KEY];
  if (legacyKey || legacyModel) {
    const migrated = {
      provider: "gemini",
      apiKey: legacyKey || "",
      baseUrl: PROVIDER_DEFAULTS.gemini.baseUrl,
      chatModel: legacyModel || PROVIDER_DEFAULTS.gemini.chatModel,
    };
    await chrome.storage.local.set({ [STORAGE_KEY]: migrated });
    return AIProviderConfigSchema.parse(migrated);
  }

  return AIProviderConfigSchema.parse(buildDefaultConfig("gemini"));
}

export async function saveProviderConfig(config) {
  const parsed = AIProviderConfigSchema.parse(config);
  await chrome.storage.local.set({ [STORAGE_KEY]: parsed });
  return parsed;
}
