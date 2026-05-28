export function extractJsonFromText(text) {
  if (!text || typeof text !== "string") {
    throw new Error("Empty AI response");
  }

  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch) {
      return JSON.parse(fenceMatch[1].trim());
    }

    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }

    throw new Error("Could not parse JSON from AI response");
  }
}

export function truncateText(text, maxChars = 12000) {
  if (!text || text.length <= maxChars) return text || "";
  return text.slice(0, maxChars) + "\n\n[Content truncated for length]";
}
