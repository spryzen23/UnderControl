import { RewriteModeSchema } from "./schemas.js";

const REWRITE_MODE_LABELS = {
  summary: "TL;DR summary",
  checklist: "actionable checklist",
  eli5: "ELI5 (explain like I'm 5)",
  interview: "interview prep notes",
  deep_notes: "deep study notes",
  code_explanation: "code-focused explanation",
};

export function buildSummarizePrompt(pageTitle, pageText) {
  return `You are a study assistant. Analyze the following web page and return ONLY valid JSON matching this schema (no markdown fences):
{
  "title": "string",
  "summary": "string (2-4 sentences)",
  "keyPoints": ["string"],
  "actionItems": ["string"],
  "difficulty": "beginner" | "intermediate" | "advanced",
  "estimatedReadTimeMinutes": number,
  "tags": ["string"]
}

Page title: ${pageTitle}

Page content:
${pageText}`;
}

export function buildRewritePrompt(pageTitle, pageText, mode) {
  const modeLabel = REWRITE_MODE_LABELS[RewriteModeSchema.parse(mode)] || mode;
  return `You are a study assistant. Rewrite the following web page content as a ${modeLabel}. Return ONLY valid JSON matching this schema (no markdown fences):
{
  "mode": "${mode}",
  "title": "string",
  "intro": "string",
  "sections": [{ "heading": "string", "content": "string", "bullets": ["string"] }],
  "warnings": ["string"],
  "nextSteps": ["string"]
}

Page title: ${pageTitle}

Page content:
${pageText}`;
}

export function buildSelectionPrompt(selection, question) {
  return `phrase : ${selection}, user wants to know : ${question}`;
}
