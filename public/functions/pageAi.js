const OVERLAY_ID = "undercontrol-page-ai-overlay-2b31b2d3";
const FAB_ID = "undercontrol-page-ai-fab-2b31b2d3";

let lastSummaryData = null;
let lastPageMeta = { title: "", url: "", pageText: "" };

const REWRITE_MODES = [
  { value: "summary", label: "TL;DR", icon: "⚡", desc: "Get a quick, punchy summary of the main points." },
  { value: "checklist", label: "Checklist", icon: "✅", desc: "Extract actionable steps into a neat checklist." },
  { value: "eli5", label: "ELI5", icon: "👶", desc: "Explain the text using simple, easy-to-understand words." },
  { value: "interview", label: "Interview Prep", icon: "🎤", desc: "Generate potential interview questions and answers." },
  { value: "deep_notes", label: "Deep Notes", icon: "📚", desc: "Create detailed, structured notes with key takeaways." },
  { value: "code_explanation", label: "Code Explanation", icon: "💻", desc: "Break down any technical code snippets clearly." },
];

function extractPageContent() {
  const title = document.title || "";
  const clone = document.body.cloneNode(true);
  clone
    .querySelectorAll(
      "script, style, noscript, nav, footer, iframe, [aria-hidden='true']"
    )
    .forEach((el) => el.remove());
  const article =
    clone.querySelector("article") ||
    clone.querySelector("main") ||
    clone.querySelector("[role='main']") ||
    clone;

  const pageText = (article.innerText || clone.innerText || "")
    .replace(/\s+/g, " ")
    .trim();

  return { title, pageText };
}

const FEATURE_DEFAULTS = {
  "Summarize Page": true,
  "Rewrite Page": true,
  "Enable AI features": true,
};

function isFeatureEnabled(name) {
  return new Promise((resolve) => {
    chrome.storage.local.get("SettingsToggle2b31b2d3", (result) => {
      const settings = result.SettingsToggle2b31b2d3 || [];
      const toggle = settings.find((s) => s.name === name);
      resolve(toggle?.state ?? FEATURE_DEFAULTS[name] ?? false);
    });
  });
}

function removeOverlay() {
  document.getElementById(OVERLAY_ID)?.remove();
}

function showOverlay({ title, loading, error, bodyNode }) {
  removeOverlay();

  const overlay = document.createElement("div");
  overlay.id = OVERLAY_ID;
  overlay.className = "uc-page-ai-overlay montserrat-400";

  const panel = document.createElement("div");
  panel.className = "uc-page-ai-panel";

  const header = document.createElement("div");
  header.className = "uc-page-ai-header";
  
  const titleEl = document.createElement("h3");
  titleEl.textContent = title;
  
  const closeBtn = document.createElement("button");
  closeBtn.className = "uc-page-ai-close-btn";
  closeBtn.textContent = "✕";
  closeBtn.addEventListener("click", removeOverlay);
  
  header.appendChild(titleEl);
  header.appendChild(closeBtn);

  const content = document.createElement("div");
  content.className = "uc-page-ai-content";

  if (loading) {
    const loadingEl = document.createElement("div");
    loadingEl.className = "uc-page-ai-loading";
    loadingEl.textContent = loading;
    content.appendChild(loadingEl);
  }

  if (error) {
    const errorEl = document.createElement("div");
    errorEl.className = "uc-page-ai-error";
    errorEl.textContent = error;
    content.appendChild(errorEl);
  }

  if (bodyNode) {
    content.appendChild(bodyNode);
  }

  panel.appendChild(header);
  panel.appendChild(content);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}

function renderSummary(data) {
  const body = document.createElement("div");

  const summary = document.createElement("p");
  summary.className = "uc-page-ai-summary-text";
  summary.textContent = data.summary;
  body.appendChild(summary);

  const meta = document.createElement("div");
  meta.className = "uc-page-ai-meta";
  meta.textContent = `Difficulty: ${data.difficulty} · ~${data.estimatedReadTimeMinutes} min read`;
  body.appendChild(meta);

  if (data.tags?.length) {
    const tags = document.createElement("div");
    tags.className = "uc-page-ai-tags";
    tags.textContent = data.tags.map((t) => `#${t}`).join(" ");
    body.appendChild(tags);
  }

  const addList = (heading, items) => {
    if (!items?.length) return;
    const h = document.createElement("h3");
    h.textContent = heading;
    body.appendChild(h);
    const ul = document.createElement("ul");
    items.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    });
    body.appendChild(ul);
  };

  addList("Key points", data.keyPoints);
  addList("Action items", data.actionItems);

  const actions = document.createElement("div");
  actions.className = "uc-page-ai-actions";

  const saveBtn = document.createElement("button");
  saveBtn.className = "hover-button uc-page-ai-action-btn";
  saveBtn.textContent = "Save to browsing memory";
  saveBtn.addEventListener("click", () => saveCurrentSummaryToMemory());

  const highlightBtn = document.createElement("button");
  highlightBtn.className = "hover-button uc-page-ai-action-btn";
  highlightBtn.textContent = "Save selection as highlight";
  highlightBtn.addEventListener("click", () => saveSelectionAsHighlight());

  actions.appendChild(saveBtn);
  actions.appendChild(highlightBtn);
  body.appendChild(actions);

  lastSummaryData = data;
  showOverlay({ title: data.title || "Page summary", bodyNode: body });
}

async function saveCurrentSummaryToMemory() {
  if (!lastSummaryData) return;
  const status = document.createElement("p");
  status.className = "uc-page-ai-save-status";
  status.textContent = "Savingâ€¦";

  const overlay = document.querySelector(".uc-page-ai-content");
  overlay?.appendChild(status);

  try {
    await sendAiMessage({
      action: "memory:save",
      url: lastPageMeta.url || window.location.href,
      pageTitle: lastPageMeta.title || document.title,
      summary: lastSummaryData,
      highlights: lastSummaryData._highlights || [],
    });
    status.textContent = "Saved to browsing memory.";
    status.classList.add("uc-page-ai-save-ok");
  } catch (err) {
    status.textContent = err.message;
    status.classList.add("uc-page-ai-error");
  }
}

async function saveSelectionAsHighlight() {
  const selection = window.getSelection().toString().trim();
  if (!selection) {
    alert("Select some text on the page first.");
    return;
  }
  if (!lastSummaryData) {
    alert("Summarize the page first, then save a highlight.");
    return;
  }
  lastSummaryData._highlights = lastSummaryData._highlights || [];
  if (!lastSummaryData._highlights.includes(selection)) {
    lastSummaryData._highlights.push(selection);
  }
  await saveCurrentSummaryToMemory();
}


function renderRewrite(data) {
  const body = document.createElement("div");

  const intro = document.createElement("p");
  intro.className = "uc-page-ai-summary-text";
  intro.textContent = data.intro;
  body.appendChild(intro);

  data.sections?.forEach((section) => {
    const h = document.createElement("h3");
    h.textContent = section.heading;
    body.appendChild(h);

    const p = document.createElement("p");
    p.textContent = section.content;
    body.appendChild(p);

    if (section.bullets?.length) {
      const ul = document.createElement("ul");
      section.bullets.forEach((b) => {
        const li = document.createElement("li");
        li.textContent = b;
        ul.appendChild(li);
      });
      body.appendChild(ul);
    }
  });

  const addList = (heading, items) => {
    if (!items?.length) return;
    const h = document.createElement("h3");
    h.textContent = heading;
    body.appendChild(h);
    const ul = document.createElement("ul");
    items.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    });
    body.appendChild(ul);
  };

  addList("Warnings", data.warnings);
  addList("Next steps", data.nextSteps);
  const modeLabel = REWRITE_MODES.find((m) => m.value === data.mode)?.label || data.mode;
  showOverlay({ title: `${data.title} (${modeLabel})`, bodyNode: body });
}

function sendAiMessage(payload) {
  return new Promise((resolve, reject) => {
    try {
      chrome.runtime.sendMessage(payload, (response) => {
        const err = chrome.runtime.lastError;
        if (err) {
          const msg = err.message || "";
          if (msg.includes("Extension context invalidated") || msg.includes("context invalidated")) {
            reject(new Error("Extension was updated — please refresh this page (Ctrl+R) and try again."));
          } else {
            reject(new Error(msg));
          }
          return;
        }
        if (!response?.ok) {
          reject(new Error(response?.error || "AI request failed"));
          return;
        }
        resolve(response.data);
      });
    } catch (e) {
      if (e.message?.includes("Extension context invalidated") || e.message?.includes("context invalidated")) {
        reject(new Error("Extension was updated — please refresh this page (Ctrl+R) and try again."));
      } else {
        reject(e);
      }
    }
  });
}

async function runSummarize() {
  const { title, pageText } = extractPageContent();
  if (!pageText) {
    showOverlay({ title: "Summarize page", error: "No readable text found on this page." });
    return;
  }

  lastPageMeta = { title, url: window.location.href, pageText };
  lastSummaryData = null;

  showOverlay({ title: "Summarizing page…", loading: "Analyzing page content…" });

  try {
    const data = await sendAiMessage({
      action: "ai:summarizePage",
      pageTitle: title,
      pageText,
    });
    renderSummary(data);
  } catch (err) {
    showOverlay({ title: "Summarize page", error: err.message });
  }
}

function showMemorySearchOverlay() {
  const body = document.createElement("div");
  body.className = "uc-memory-search-overlay";

  const hint = document.createElement("p");
  hint.className = "uc-page-ai-summary-text";
  hint.textContent = "Search pages you saved to browsing memory.";
  body.appendChild(hint);

  const row = document.createElement("div");
  row.className = "uc-memory-search-wrapper";

  const icon = document.createElement("div");
  icon.className = "uc-memory-search-icon";
  icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`;

  const input = document.createElement("input");
  input.className = "uc-memory-search-input";
  input.type = "text";
  input.placeholder = "Where did I read about...?";

  const searchBtn = document.createElement("button");
  searchBtn.className = "uc-memory-search-btn";
  searchBtn.textContent = "Search";
  
  row.appendChild(icon);

  const results = document.createElement("ul");
  results.className = "uc-memory-results-inline";

  searchBtn.addEventListener("click", async () => {
    const q = input.value.trim();
    if (!q) return;
    results.innerHTML = "";
    const loading = document.createElement("li");
    loading.textContent = "Searchingâ€¦";
    results.appendChild(loading);

    try {
      const items = await sendAiMessage({ action: "memory:search", query: q });
      results.innerHTML = "";
      if (!items?.length) {
        const empty = document.createElement("li");
        empty.textContent = "No matches. Save a page summary first.";
        results.appendChild(empty);
        return;
      }
      items.forEach((item) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "uc-memory-result-btn-inline";
        btn.innerHTML = `<strong>${item.summary?.title || item.pageTitle}</strong><br>${(item.summary?.summary || "").slice(0, 100)}â€¦`;
        btn.addEventListener("click", () => {
          if (item.url) window.open(item.url, "_blank");
        });
        li.appendChild(btn);
        results.appendChild(li);
      });
    } catch (err) {
      results.innerHTML = "";
      const errLi = document.createElement("li");
      errLi.className = "uc-page-ai-error";
      errLi.textContent = err.message;
      results.appendChild(errLi);
    }
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") searchBtn.click();
  });

  row.appendChild(input);
  row.appendChild(searchBtn);
  body.appendChild(row);
  body.appendChild(results);

  showOverlay({ title: "Browsing memory", bodyNode: body });
}

async function runRewrite(mode) {
  const { title, pageText } = extractPageContent();
  if (!pageText) {
    showOverlay({ title: "Rewrite page", error: "No readable text found on this page." });
    return;
  }

  const modeLabel = REWRITE_MODES.find((m) => m.value === mode)?.label || mode;
  showOverlay({ title: `Rewriting as ${modeLabel}…`, loading: "Generating rewrite…" });

  try {
    const data = await sendAiMessage({
      action: "ai:rewritePage",
      pageTitle: title,
      pageText,
      mode,
    });
    renderRewrite(data);
  } catch (err) {
    showOverlay({ title: "Rewrite page", error: err.message });
  }
}

function showRewriteModePicker() {
  const body = document.createElement("div");
  body.className = "uc-page-ai-mode-picker";

  REWRITE_MODES.forEach((mode) => {
    const btn = document.createElement("button");
    btn.className = "uc-page-ai-mode-btn";
    
    btn.innerHTML = `
      <div class="uc-page-ai-mode-icon">${mode.icon}</div>
      <div class="uc-page-ai-mode-text">
        <span class="uc-page-ai-mode-title">${mode.label}</span>
        <span class="uc-page-ai-mode-desc">${mode.desc}</span>
      </div>
    `;

    btn.addEventListener("click", () => runRewrite(mode.value));
    body.appendChild(btn);
  });

  showOverlay({ title: "Rewrite this page", bodyNode: body });
}

function showAiSearchOverlay() {
  const body = document.createElement("div");
  body.className = "uc-ai-search-overlay";

  const hint = document.createElement("p");
  hint.className = "uc-page-ai-summary-text";
  hint.textContent = "Ask anything about the current page, or choose a prompt below.";
  body.appendChild(hint);

  const row = document.createElement("div");
  row.className = "uc-memory-search-wrapper";

  const icon = document.createElement("div");
  icon.className = "uc-memory-search-icon";
  icon.innerHTML = `✨`;

  const input = document.createElement("input");
  input.className = "uc-memory-search-input";
  input.type = "text";
  input.placeholder = "Ask AI about this page...";

  const searchBtn = document.createElement("button");
  searchBtn.className = "uc-memory-search-btn";
  searchBtn.textContent = "Ask";
  
  row.appendChild(icon);
  row.appendChild(input);
  row.appendChild(searchBtn);
  body.appendChild(row);

  const results = document.createElement("ul");
  results.className = "uc-memory-results-inline";

  const runAiQuery = async (query) => {
    if (!query) return;
    results.innerHTML = "";
    const loading = document.createElement("li");
    loading.textContent = "Thinking...";
    results.appendChild(loading);

    try {
      const resp = await sendAiMessage({ 
        action: "ai:selectionAnswer", 
        selection: extractPageContent().pageText.substring(0, 5000), 
        question: query 
      });
      results.innerHTML = "";
      const li = document.createElement("li");
      li.className = "uc-ai-search-answer";
      li.textContent = resp;
      results.appendChild(li);
    } catch (err) {
      results.innerHTML = "";
      const errLi = document.createElement("li");
      errLi.className = "uc-page-ai-error";
      errLi.textContent = err.message;
      results.appendChild(errLi);
    }
  };

  const promptsRow = document.createElement("div");
  promptsRow.className = "uc-ai-search-prompts";
  const defaultPrompts = [
    "Explain this in a tweet",
    "What are the main arguments?",
    "List all mentioned statistics",
    "Summarize the conclusion"
  ];
  
  defaultPrompts.forEach(p => {
    const pBtn = document.createElement("button");
    pBtn.className = "uc-ai-search-prompt-btn";
    pBtn.textContent = p;
    pBtn.addEventListener("click", () => {
      input.value = p;
      runAiQuery(p);
    });
    promptsRow.appendChild(pBtn);
  });
  body.appendChild(promptsRow);
  body.appendChild(results);

  searchBtn.addEventListener("click", () => runAiQuery(input.value.trim()));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") searchBtn.click();
  });

  showOverlay({ title: "AI Search", bodyNode: body });
}

const FAB_POS_KEY = "undercontrol-fab-pos-2b31b2d3";

function saveFabPosition(fab) {
  try {
    const rect = fab.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    localStorage.setItem(FAB_POS_KEY, JSON.stringify({ x: centerX, y: centerY }));
  } catch (err) {
    console.debug("Could not save UnderControl FAB position.", err);
  }
}

function loadFabPosition(fab) {
  try {
    const raw = localStorage.getItem(FAB_POS_KEY);
    if (raw) {
      const pos = JSON.parse(raw);
      const isLeft = pos.x < window.innerWidth / 2;
      if (isLeft) {
        fab.style.left = Math.max(8, pos.x - 26) + "px";
        fab.style.right = "auto";
        fab.classList.add("uc-fab-left");
        fab.classList.remove("uc-fab-right");
      } else {
        fab.style.right = Math.max(8, window.innerWidth - pos.x - 26) + "px";
        fab.style.left = "auto";
        fab.classList.add("uc-fab-right");
        fab.classList.remove("uc-fab-left");
      }
      fab.style.bottom = Math.max(8, window.innerHeight - pos.y - 26) + "px";
      return true;
    }
  } catch (err) {
    console.debug("Could not restore UnderControl FAB position.", err);
  }
  return false;
}

function makeFabDraggable(fab, logoContainer) {
  let dragStartX = 0;
  let dragStartY = 0;
  let fabStartRight = 0;
  let fabStartBottom = 0;
  let dragging = false;
  let hasDragged = false;

  logoContainer.style.cursor = "grab";

  logoContainer.addEventListener("mousedown", (e) => {
    // Only primary button
    if (e.button !== 0) return;
    e.preventDefault();

    dragging = true;
    hasDragged = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;

    const rect = fab.getBoundingClientRect();
    fabStartRight = window.innerWidth - rect.right;
    fabStartBottom = window.innerHeight - rect.bottom;

    // Disable CSS transitions during drag for snappy movement
    fab.style.transition = "none";
    fab.classList.add("uc-fab-dragging");  // blocks hover-expand via CSS
    logoContainer.style.cursor = "grabbing";
    document.body.style.userSelect = "none";
  });

  document.addEventListener("mousemove", (e) => {
    if (!dragging) return;

    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;

    // Only count as a real drag after 4px movement
    if (!hasDragged && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
    hasDragged = true;

    const fabW = fab.offsetWidth;
    const fabH = fab.offsetHeight;
    
    // Compute new positions
    let newRight = fabStartRight - dx;
    let newBottom = fabStartBottom - dy;
    let newLeft = window.innerWidth - newRight - fabW;

    // Clamp so the button stays within the viewport
    newRight = Math.max(8, Math.min(window.innerWidth - fabW - 8, newRight));
    newLeft = Math.max(8, Math.min(window.innerWidth - fabW - 8, newLeft));
    newBottom = Math.max(8, Math.min(window.innerHeight - fabH - 8, newBottom));

    const isLeftHalf = (newLeft + fabW / 2) < window.innerWidth / 2;
    if (isLeftHalf) {
      fab.style.left = newLeft + "px";
      fab.style.right = "auto";
      fab.classList.add("uc-fab-left");
      fab.classList.remove("uc-fab-right");
    } else {
      fab.style.right = newRight + "px";
      fab.style.left = "auto";
      fab.classList.add("uc-fab-right");
      fab.classList.remove("uc-fab-left");
    }
    
    fab.style.bottom = newBottom + "px";
  });

  document.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    logoContainer.style.cursor = "grab";
    document.body.style.userSelect = "";
    fab.classList.remove("uc-fab-dragging");

    if (hasDragged) {
      // Restore transitions after drag ends
      fab.style.transition = "";
      saveFabPosition(fab);
    } else {
      // It was just a click — restore transitions immediately
      fab.style.transition = "";
    }
  });
}

function ensureFab() {
  if (document.getElementById(FAB_ID)) return;

  const fab = document.createElement("div");
  fab.id = FAB_ID;
  fab.className = "uc-page-ai-fab montserrat-400";

  // Restore saved position if any
  const hasSavedPos = loadFabPosition(fab);
  if (!hasSavedPos) {
    fab.classList.add("uc-fab-right");
  }
  
  const logoContainer = document.createElement("div");
  logoContainer.className = "uc-page-ai-fab-logo";
  const img = document.createElement("img");
  img.src = chrome.runtime.getURL("assets/floating_button.png");
  logoContainer.appendChild(img);
  fab.appendChild(logoContainer);

  const actions = document.createElement("div");
  actions.className = "uc-page-ai-fab-actions";

  const memoryBtn = document.createElement("button");
  memoryBtn.className = "uc-page-ai-fab-btn";
  memoryBtn.textContent = "Search memory";
  memoryBtn.addEventListener("click", showMemorySearchOverlay);

  const aiSearchBtn = document.createElement("button");
  aiSearchBtn.className = "uc-page-ai-fab-btn";
  aiSearchBtn.textContent = "AI Search";
  aiSearchBtn.addEventListener("click", showAiSearchOverlay);

  const summarizeBtn = document.createElement("button");
  summarizeBtn.className = "uc-page-ai-fab-btn";
  summarizeBtn.textContent = "Summarize";
  summarizeBtn.addEventListener("click", runSummarize);

  const rewriteBtn = document.createElement("button");
  rewriteBtn.className = "uc-page-ai-fab-btn";
  rewriteBtn.textContent = "Rewrite";
  rewriteBtn.addEventListener("click", showRewriteModePicker);

  actions.appendChild(aiSearchBtn);
  actions.appendChild(memoryBtn);
  actions.appendChild(summarizeBtn);
  actions.appendChild(rewriteBtn);
  
  fab.appendChild(actions);
  document.body.appendChild(fab);

  // Attach drag behaviour — logo is the handle
  makeFabDraggable(fab, logoContainer);
}

let isAIFeaturesEnabled = true;

async function initPageAi() {
  isAIFeaturesEnabled = await isFeatureEnabled("Enable AI features");

  if (isAIFeaturesEnabled) {
    ensureFab();
  }

  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === "local" && changes.SettingsToggle2b31b2d3) {
      const settings = changes.SettingsToggle2b31b2d3.newValue || [];
      const toggle = settings.find((s) => s.name === "Enable AI features");
      isAIFeaturesEnabled = toggle?.state ?? FEATURE_DEFAULTS["Enable AI features"] ?? false;
      
      if (isAIFeaturesEnabled) {
        ensureFab();
      } else {
        const fab = document.getElementById(FAB_ID);
        if (fab) fab.remove();
      }
    }
  });

}


if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPageAi);
} else {
  initPageAi();
}
