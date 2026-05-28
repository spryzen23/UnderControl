import { useState, useEffect, useMemo, useCallback } from 'react'
import './App.css'
import logo from '../src/assets/logo.png'
import '../src/styles/styles.css'
import TriStateControl from './components/TriStateControl.jsx'
import {
    AIProviderConfigSchema,
    STORAGE_KEY,
    LEGACY_API_KEY,
    LEGACY_MODEL_KEY,
    PROVIDER_DEFAULTS,
    buildDefaultConfig,
    getChatModelOptions,
    shouldShowBaseUrl,
    resolveEmbeddingModel,
    supportsEmbeddings,
} from './ai/popupConfig.js'

const DEFAULT_TOGGLES = [
    { name: "Browser Search", action: "Ctrl + X", state: true },
    { name: "Enable AI features", action: "-", state: true },
    { name: "Youtube Shorts", action: "Default", state: true },
];

const PROVIDER_OPTIONS = [
    { value: "openai", label: "OpenAI" },
    { value: "anthropic", label: "Anthropic / Claude" },
    { value: "gemini", label: "Google Gemini" },
    { value: "openrouter", label: "OpenRouter" },
    { value: "groq", label: "Groq" },
    { value: "ollama", label: "Ollama / Local" },
    { value: "lmstudio", label: "LM Studio" },
    { value: "custom", label: "Custom endpoint" },
];

const REMOVED_TOGGLES = new Set(["Quote", "Sticker", "AI Search", "Summarize Page", "Rewrite Page", "Floating AI Button"]);

function mergeToggles(saved) {
    const filtered = saved.filter((s) => !REMOVED_TOGGLES.has(s.name));
    const names = new Set(filtered.map((s) => s.name));
    const merged = [...filtered];
    DEFAULT_TOGGLES.forEach((toggle) => {
        if (!names.has(toggle.name)) {
            merged.push(toggle);
        }
    });
    return merged;
}

function App() {
    const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
    const [save, setSave] = useState(false);
    const [key, setKey] = useState([]);

    const [provider, setProvider] = useState("gemini");
    const [apiKey, setApiKey] = useState("");
    const [baseUrl, setBaseUrl] = useState("");
    const [chatModel, setChatModel] = useState("");
    const [smartSearch, setSmartSearch] = useState("auto");
    const [deepRead, setDeepRead] = useState("auto");
    const [embeddingQuality, setEmbeddingQuality] = useState("standard");
    const [configError, setConfigError] = useState("");

    const chatModelOptions = useMemo(
        () => getChatModelOptions(provider, chatModel),
        [provider, chatModel]
    );

    const showBaseUrlField = shouldShowBaseUrl(provider, baseUrl);
    const showEmbeddingAdvanced = smartSearch !== "off";
    const embeddingHint = supportsEmbeddings(provider)
        ? "Uses your API for semantic search when Smart Search is enabled."
        : "Semantic search needs OpenAI or Gemini. Other providers use keyword search only.";

    const handleToggle = (index) => {
        const list = [...key];
        list[index]["state"] = !list[index]["state"];
        setKey(list);
        setSave(true);
    };

    const handleToggleSave = () => {
        chrome.storage.local.set({ SettingsToggle2b31b2d3: key });
        setSave(false);
    };

    const applyProviderDefaults = (nextProvider) => {
        const defaults = PROVIDER_DEFAULTS[nextProvider] || PROVIDER_DEFAULTS.gemini;
        setProvider(nextProvider);
        setBaseUrl(defaults.baseUrl || "");
        setChatModel(defaults.chatModel || "");
    };

    const applyConfigToState = useCallback((c) => {
        setProvider(c.provider);
        setApiKey(c.apiKey || "");
        setBaseUrl(c.baseUrl || PROVIDER_DEFAULTS[c.provider]?.baseUrl || "");
        setChatModel(c.chatModel);
        setSmartSearch(c.smartSearch || "auto");
        setDeepRead(c.deepRead || "auto");
        setEmbeddingQuality(c.embeddingQuality || "standard");
    }, []);

    const loadProviderConfig = useCallback(() => {
        chrome.storage.local.get(
            [STORAGE_KEY, LEGACY_API_KEY, LEGACY_MODEL_KEY],
            (result) => {
                if (result[STORAGE_KEY]) {
                    const parsed = AIProviderConfigSchema.safeParse(result[STORAGE_KEY]);
                    if (parsed.success) {
                        applyConfigToState(parsed.data);
                        return;
                    }
                }

                if (result[LEGACY_API_KEY] || result[LEGACY_MODEL_KEY]) {
                    const migrated = buildDefaultConfig("gemini");
                    migrated.apiKey = result[LEGACY_API_KEY] || "";
                    migrated.chatModel = result[LEGACY_MODEL_KEY] || migrated.chatModel;
                    chrome.storage.local.set({ [STORAGE_KEY]: migrated });
                    applyConfigToState(migrated);
                    return;
                }

                applyConfigToState(buildDefaultConfig("gemini"));
            }
        );
    }, [applyConfigToState]);

    const handleSave = () => {
        setConfigError("");

        const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.gemini;
        const configInput = {
            provider,
            apiKey: apiKey.trim() || undefined,
            baseUrl: baseUrl.trim() || defaults.baseUrl,
            chatModel: chatModel || defaults.chatModel,
            embeddingModel: resolveEmbeddingModel(provider, embeddingQuality),
            smartSearch,
            deepRead,
            embeddingQuality,
        };

        const parsed = AIProviderConfigSchema.safeParse(configInput);
        if (!parsed.success) {
            setConfigError(parsed.error.errors.map((e) => e.message).join("; "));
            return;
        }

        chrome.storage.local.set({ [STORAGE_KEY]: parsed.data }, () => {
            if (apiKey.trim()) {
                chrome.storage.local.set({
                    [LEGACY_API_KEY]: apiKey.trim(),
                    [LEGACY_MODEL_KEY]: chatModel || defaults.chatModel,
                });
            }
        });

        setShowAdvancedSettings(false);
    };

    useEffect(() => {
        if (!chrome?.storage?.local) return;

        chrome.storage.local.get("SettingsToggle2b31b2d3", (result) => {
            if (result?.SettingsToggle2b31b2d3) {
                setKey(mergeToggles(result.SettingsToggle2b31b2d3));
            } else {
                setKey(DEFAULT_TOGGLES);
                chrome.storage.local.set({ SettingsToggle2b31b2d3: DEFAULT_TOGGLES });
            }
        });

        loadProviderConfig();
    }, [loadProviderConfig]);

    return (
        <div className="uc-popup-root">
            <div>
                <img src={logo} className="logo react" alt="UnderControl logo" />
            </div>
            <h1>UnderControl</h1>

            {!showAdvancedSettings ? (
                <>
                    <div className='flexy'>
                        <table border={1}>
                            <thead>
                                <tr>
                                    <th>Feature</th>
                                    <th>Trigger</th>
                                    <th>State</th>
                                </tr>
                            </thead>
                            <tbody>
                                {key.map((element, ind) => (
                                    <tr key={ind}>
                                        <td>{element["name"]}</td>
                                        <td><div>{element["action"]}</div></td>
                                        <td>
                                            <div className="toggle-switch" tabIndex="0">
                                                <input
                                                    onChange={() => handleToggle(ind)}
                                                    type="checkbox"
                                                    className='toggle-input'
                                                    id={`checkbox-id-${ind}`}
                                                    checked={element["state"]}
                                                />
                                                <label htmlFor={`checkbox-id-${ind}`}>
                                                    <div className="area" aria-hidden="true">
                                                        <div className="background">
                                                            <div className="handle"></div>
                                                        </div>
                                                    </div>
                                                </label>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {save ? (
                        <button className='toggle-settings-save-button' onClick={handleToggleSave}>
                            Save
                        </button>
                    ) : (
                        <button className='advanced-settings-button' onClick={() => setShowAdvancedSettings(true)}>
                            Advanced settings
                        </button>
                    )}
                </>
            ) : (
                <div className="uc-advanced-panel">
                    <div className='advanced-title-container'>
                        <div className='flexy advanced-title'>Advanced settings</div>
                    </div>
                    <table className="uc-advanced-table">
                        <tbody>
                            <tr className='advanced-container my-1'>
                                <td className='advanced-label'>Provider</td>
                                <td className='advanced-settings-text-input-container'>
                                    <select
                                        className='advanced-settings-text-input'
                                        value={provider}
                                        onChange={(e) => applyProviderDefaults(e.target.value)}
                                    >
                                        {PROVIDER_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                                        ))}
                                    </select>
                                </td>
                            </tr>
                            <tr className='advanced-container my-1'>
                                <td className='advanced-label'>API Key</td>
                                <td className='advanced-settings-text-input-container'>
                                    <input
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        className='advanced-settings-text-input'
                                        type="password"
                                        placeholder="Optional for local providers"
                                    />
                                </td>
                            </tr>
                            {showBaseUrlField && (
                                <tr className='advanced-container my-1'>
                                    <td className='advanced-label'>Base URL</td>
                                    <td className='advanced-settings-text-input-container'>
                                        <input
                                            value={baseUrl}
                                            onChange={(e) => setBaseUrl(e.target.value)}
                                            className='advanced-settings-text-input'
                                            type="text"
                                        />
                                    </td>
                                </tr>
                            )}
                            <tr className='advanced-container my-1'>
                                <td className='advanced-label'>Chat model</td>
                                <td className='advanced-settings-text-input-container'>
                                    <select
                                        className='advanced-settings-text-input'
                                        value={chatModelOptions.includes(chatModel) ? chatModel : chatModelOptions[0]}
                                        onChange={(e) => setChatModel(e.target.value)}
                                    >
                                        {chatModelOptions.map((model) => (
                                            <option key={model} value={model}>{model}</option>
                                        ))}
                                    </select>
                                </td>
                            </tr>
                            <tr className="uc-setting-block">
                                <td colSpan={2}>
                                    <div className="uc-setting-block-inner">
                                        <div className="uc-setting-name">Smart search</div>
                                        <p className="uc-setting-hint">
                                            Find saved pages by meaning, not just exact words.
                                        </p>
                                        <TriStateControl
                                            name="smartSearch"
                                            value={smartSearch}
                                            onChange={setSmartSearch}
                                        />
                                    </div>
                                </td>
                            </tr>
                            <tr className="uc-setting-block">
                                <td colSpan={2}>
                                    <div className="uc-setting-block-inner">
                                        <div className="uc-setting-name">Deep read for long pages</div>
                                        <p className="uc-setting-hint">
                                            Improves summaries and Q&amp;A for long articles by analyzing sections.
                                        </p>
                                        <TriStateControl
                                            name="deepRead"
                                            value={deepRead}
                                            onChange={setDeepRead}
                                        />
                                    </div>
                                </td>
                            </tr>
                            {showEmbeddingAdvanced && (
                                <tr className='advanced-container my-1'>
                                    <td className='advanced-label'>Embedding quality</td>
                                    <td className='advanced-settings-text-input-container'>
                                        <select
                                            className='advanced-settings-text-input'
                                            value={embeddingQuality}
                                            onChange={(e) => setEmbeddingQuality(e.target.value)}
                                        >
                                            <option value="standard">Standard (recommended)</option>
                                            <option value="high">Higher quality</option>
                                        </select>
                                        <p className="uc-setting-hint uc-setting-hint-inline">{embeddingHint}</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                    {configError && <p className="uc-config-error">{configError}</p>}
                    <div className='advanced-settings-button-container'>
                        <button
                            type="button"
                            onClick={() => { setConfigError(""); setShowAdvancedSettings(false); }}
                            className='advanced-settings-button-container-button'
                        >
                            Cancel
                        </button>
                        <button type="button" onClick={handleSave} className='advanced-settings-button-container-button'>
                            Save
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default App
