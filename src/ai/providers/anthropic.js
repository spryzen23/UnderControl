export async function completeChat(config, systemPrompt, userPrompt) {
  const baseUrl = (config.baseUrl || "https://api.anthropic.com/v1").replace(/\/$/, "");
  const url = `${baseUrl}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey || "",
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: config.chatModel,
      max_tokens: 4096,
      system: `${systemPrompt}\n\nRespond with valid JSON only. No markdown.`,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Anthropic error ${response.status}: ${errText.slice(0, 300)}`);
  }

  const data = await response.json();
  const textBlock = data.content?.find((b) => b.type === "text");
  if (!textBlock?.text) {
    throw new Error("No text in Anthropic response");
  }
  return textBlock.text;
}
