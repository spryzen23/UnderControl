import { z } from "zod";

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
  smartSearch: z.enum(["off", "auto", "on"]).default("auto"),
  deepRead: z.enum(["off", "auto", "on"]).default("auto"),
  embeddingQuality: z.enum(["standard", "high"]).default("standard"),
});

export const PageSummarySchema = z.object({
  title: z.string(),
  summary: z.string(),
  keyPoints: z.array(z.string()),
  actionItems: z.array(z.string()).default([]),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimatedReadTimeMinutes: z.number().int().positive(),
  tags: z.array(z.string()).default([]),
});

export const RewriteModeSchema = z.enum([
  "summary",
  "checklist",
  "eli5",
  "interview",
  "deep_notes",
  "code_explanation",
]);

export const RewrittenPageSchema = z.object({
  mode: RewriteModeSchema,
  title: z.string(),
  intro: z.string(),
  sections: z.array(
    z.object({
      heading: z.string(),
      content: z.string(),
      bullets: z.array(z.string()).optional(),
    })
  ),
  warnings: z.array(z.string()).default([]),
  nextSteps: z.array(z.string()).default([]),
});

export const STORAGE_KEY = "AiProviderConfig2b31b2d3";
export const LEGACY_API_KEY = "ApiKey2b31b2d3";
export const LEGACY_MODEL_KEY = "GeminiModel2b31b2d3";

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
