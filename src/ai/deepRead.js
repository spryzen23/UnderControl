import { DEEP_READ_CHAR_THRESHOLD } from "./popupConfig.js";

const CHUNK_SIZE = 6000;
const MAX_SECTIONS = 4;

export function shouldUseDeepRead(deepReadMode, pageTextLength) {
  if (deepReadMode === "on") return true;
  if (deepReadMode === "auto") return pageTextLength > DEEP_READ_CHAR_THRESHOLD;
  return false;
}

export function preparePageTextForAi(pageText, deepReadMode) {
  const text = pageText || "";
  if (!shouldUseDeepRead(deepReadMode, text.length)) {
    if (text.length <= 12000) return text;
    return text.slice(0, 12000) + "\n\n[Content truncated for length]";
  }

  const chunks = [];
  for (let i = 0; i < text.length && chunks.length < MAX_SECTIONS; i += CHUNK_SIZE) {
    chunks.push(text.slice(i, i + CHUNK_SIZE));
  }

  return chunks
    .map((chunk, index) => `[Section ${index + 1} of ${chunks.length}]\n${chunk}`)
    .join("\n\n");
}
