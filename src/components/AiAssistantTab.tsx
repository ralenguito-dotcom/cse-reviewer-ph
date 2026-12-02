import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bot,
  Check,
  Eye,
  EyeOff,
  Headphones,
  KeyRound,
  Loader2,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import {
  AiConfig,
  AiProvider,
  AudioSettings,
  ChatMessage,
  GeminiVoiceName,
} from '../types';
import { sendAiMessage } from '../services/aiService';
import { loadAudioSettings, saveAudioSettings } from '../services/storage';
import { speakText, stopSpeech } from '../services/audioTts';
import { spring } from '../motion';

interface AiAssistantTabProps {
  config: AiConfig;
  onSaveConfig: (cfg: AiConfig) => void;
  messages: ChatMessage[];
  onUpdateMessages: (msgs: ChatMessage[]) => void;
  onClearChat: () => void;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  initialOpenSettings?: boolean;
  onConsumedOpenSettings?: () => void;
}

const QUICK_PROMPTS = [
  'Explain the 8 Norms of Conduct in RA 6713 with memory tips',
  'Teach me fast shortcuts for Percentage & Ratio problems',
  'What are the key articles of the 1987 Philippine Constitution in CSE?',
  'Give me a 14-day study plan to pass the CSE Professional exam',
];

const DEFAULT_MODELS: Record<AiProvider, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  custom: 'llama-3.3-70b-versatile',
};

const GEMINI_VOICES: Array<{ id: GeminiVoiceName; label: string }> = [
  { id: 'Kore', label: 'Kore (Warm)' },
  { id: 'Puck', label: 'Puck (Upbeat)' },
  { id: 'Aoede', label: 'Aoede (Clear)' },
  { id: 'Charon', label: 'Charon (Deep)' },
  { id: 'Fenrir', label: 'Fenrir (Crisp)' },
];

export const AiAssistantTab: React.FC<AiAssistantTabProps> = ({
  config,
  onSaveConfig,
  messages,
  onUpdateMessages,
  onClearChat,
  pendingPrompt,
  onConsumePendingPrompt,
  initialOpenSettings,
  onConsumedOpenSettings,
}) => {
  const [showSettings, setShowSettings] = useState(
    !config.apiKey.trim() || Boolean(initialOpenSettings)
  );
  const [draftConfig, setDraftConfig] = useState<AiConfig>(config);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    loadAudioSettings()
  );
  const [testingVoice, setTestingVoice] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  useEffect(() => {
    if (initialOpenSettings) {
      setShowSettings(true);
      onConsumedOpenSettings?.();
    }
  }, [initialOpenSettings, onConsumedOpenSettings]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    if (!config.apiKey.trim()) {
      setShowSettings(true);
      setError('Please enter your AI API key first to chat with CSC Coach AI.');
      return;
    }

    setError(null);
    if (!textToSend) setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    onUpdateMessages(nextMessages);
    setLoading(true);

    try {
      const replyText = await sendAiMessage(config, messages, trimmed);
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: replyText,
        timestamp: Date.now(),
      };
      onUpdateMessages([...nextMessages, assistantMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI API.';
      setError(
        msg === 'NO_API_KEY'
          ? 'Please configure your API key in AI Settings.'
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt) {
      const prompt = pendingPrompt;
      onConsumePendingPrompt();
      if (config.apiKey.trim()) {
        setShowSettings(false);
        void handleSend(prompt);
      } else {
        setInput(prompt);
        setShowSettings(true);
        setError('Add your AI API key below, then tap Send to get an AI explanation.');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(draftConfig);
    saveAudioSettings(audioSettings);
    setSavedBanner(true);
    setError(null);
    window.setTimeout(() => {
      setSavedBanner(false);
      if (draftConfig.apiKey.trim()) {
        setShowSettings(false);
      }
    }, 900);
  };

  const handleTestVoice = async () => {
    if (testingVoice) {
      stopSpeech();
      setTestingVoice(false);
      return;
    }
    onSaveConfig(draftConfig);
    saveAudioSettings(audioSettings);
    setTestingVoice(true);
    await speakText(
      'Welcome to CSE Reviewer PH. Ready to pass the Philippine Civil Service Exam!',
      1.0
    );
    setTestingVoice(false);
  };

  const handleProviderChange = (provider: AiProvider) => {
    setDraftConfig((prev) => ({
      ...prev,
      provider,
      model: DEFAULT_MODELS[provider],
      baseUrl:
        provider === 'openai'
          ? 'https://api.openai.com/v1'
          : prev.baseUrl || 'https://api.groq.com/openai/v1',
    }));
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-[11px] bg-[var(--bar)] text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#86efac]" />
          </div>
          <div>
            <h1 className="text-base font-bold text-[var(--ink)] leading-tight">
              CSC Coach AI
            </h1>
            <p className="text-[11px] text-[var(--muted)]">
              {config.apiKey.trim()
                ? `${config.provider.toUpperCase()} • ${config.model}`
                : 'API key not set (requires internet)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {messages.length > 0 && (
            <button
              onClick={onClearChat}
              className="w-9 h-9 rounded-[11px] bg-[var(--card)] border border-[var(--line)] text-[var(--muted)] hover:text-[#d13d42] flex items-center justify-center"
              title="Clear chat"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setShowSettings((s) => !s)}
            className={`px-3 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
              showSettings
                ? 'bg-[var(--bar)] text-white'
                : 'bg-[var(--card)] border border-[var(--line)] text-[var(--ink)]'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            API
          </button>
        </div>
      </div>

      {/* API Configuration Panel */}
      {showSettings && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-3 summo-card p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-strong)]">
            <KeyRound className="w-4 h-4" />
            AI Assistant API Settings (Stored on Device)
          </div>

          <div className="bg-[#e6ebe8] p-1 rounded-[12px] grid grid-cols-3 gap-1">
            {(['gemini', 'openai', 'custom'] as AiProvider[]).map((prov) => {
              const active = draftConfig.provider === prov;
              return (
                <button
                  type="button"
                  key={prov}
                  onClick={() => handleProviderChange(prov)}
                  className={`relative py-1.5 rounded-[9px] text-xs font-semibold capitalize transition-colors ${
                    active ? 'text-white' : 'text-[var(--muted)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ai-provider-pill"
                      transition={spring}
                      className="absolute inset-0 rounded-[9px] bg-[var(--bar)]"
                    />
                  )}
                  <span className="relative z-10">
                    {prov === 'custom' ? 'Custom' : prov}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11.5px] font-medium text-[#3d4a45]">
                Your API Key
              </label>
              {draftConfig.provider === 'gemini' && (
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold text-[var(--accent-strong)] underline"
                >
                  Get free Gemini key
                </a>
              )}
            </div>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={draftConfig.apiKey}
                onChange={(e) =>
                  setDraftConfig((p) => ({ ...p, apiKey: e.target.value }))
                }
                placeholder={
                  draftConfig.provider === 'gemini' ? 'AIzaSy...' : 'sk-...'
                }
                className="w-full bg-white border border-[var(--line)] rounded-[12px] pl-3 pr-10 py-2.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] p-1"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-[#3d4a45]">Model</label>
              <input
                type="text"
                value={draftConfig.model}
                onChange={(e) =>
                  setDraftConfig((p) => ({ ...p, model: e.target.value }))
                }
                placeholder="gemini-2.5-flash"
                className="w-full bg-white border border-[var(--line)] rounded-[12px] px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            {draftConfig.provider === 'custom' && (
              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-[#3d4a45]">
                  OpenAI-Compatible Base URL
                </label>
                <input
                  type="url"
                  value={draftConfig.baseUrl}
                  onChange={(e) =>
                    setDraftConfig((p) => ({ ...p, baseUrl: e.target.value }))
                  }
                  placeholder="https://api.groq.com/openai/v1"
                  className="w-full bg-white border border-[var(--line)] rounded-[12px] px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            )}
          </div>

          {/* Audio Mode Voice Engine */}
          <div className="pt-2 border-t border-[var(--line)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                <Headphones className="w-3.5 h-3.5 text-[var(--accent-strong)]" />
                Audio Mode Voice
              </span>
              <button
                type="button"
                onClick={() => void handleTestVoice()}
                className="text-[11px] font-semibold text-[var(--accent-strong)] bg-[var(--accent-soft)] px-2.5 py-1 rounded-full inline-flex items-center gap-1"
              >
                <Volume2 className="w-3 h-3" />
                {testingVoice ? 'Stop' : 'Test Voice'}
              </button>
            </div>

            <div className="bg-[#e6ebe8] p-1 rounded-[12px] grid grid-cols-2 gap-1">
              {(
                [
                  { id: 'gemini', label: 'Gemini AI Voice' },
                  { id: 'system', label: 'Offline System TTS' },
                ] as const
              ).map((eng) => {
                const active = audioSettings.engine === eng.id;
                return (
                  <button
                    type="button"
                    key={eng.id}
                    onClick={() =>
                      setAudioSettings((s) => ({ ...s, engine: eng.id }))
                    }
                    className={`py-1.5 rounded-[9px] text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[var(--bar)] text-white'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    {eng.label}
                  </button>
                );
              })}
            </div>

            {audioSettings.engine === 'gemini' && (
              <div className="flex flex-wrap gap-1.5">
                {GEMINI_VOICES.map((v) => {
                  const active = audioSettings.geminiVoice === v.id;
                  return (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() =>
                        setAudioSettings((s) => ({ ...s, geminiVoice: v.id }))
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                        active
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                          : 'bg-white border-[var(--line)] text-[var(--muted)]'
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-[10.5px] text-[var(--muted)] leading-snug">
              Uses Gemini 2.5 Flash TTS when online with your Gemini API key, and automatically falls back to offline device TTS when offline.
            </p>
          </div>

          <button type="submit" className="w-full summo-btn summo-btn-solid">
            {savedBanner ? (
              <>
                <Check className="w-4 h-4" />
                Saved!
              </>
            ) : (
              'Save API Configuration'
            )}
          </button>
        </form>
      )}

      {error && (
        <div className="mt-3 rounded-[14px] bg-[#f6dede] border border-[#ecc4c4] p-3 text-xs text-[#8a2a2a]">
          {error}
        </div>
      )}

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3 min-h-0">
        {messages.length === 0 ? (
          <div className="space-y-3 pt-1">
            <div className="summo-card t-green p-4 text-center space-y-1.5">
              <div className="w-10 h-10 rounded-full bg-white/80 text-[var(--accent-strong)] flex items-center justify-center mx-auto">
                <Bot className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Your Civil Service Exam Tutor
              </h2>
              <p className="text-xs text-[#3d4a45] leading-relaxed">
                Ask anything about Verbal, Numerical, Analytical, Clerical, or Philippine
                Constitution & RA 6713.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] px-1">
                Try Asking
              </p>
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  onClick={() => void handleSend(qp)}
                  className="w-full text-left text-xs summo-card px-3.5 py-2.5 text-[var(--ink)] hover:border-[var(--accent)] transition"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-2 ${
                m.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  m.role === 'user'
                    ? 'bg-[var(--bar)] text-white'
                    : 'bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                }`}
              >
                {m.role === 'user' ? (
                  <User className="w-3.5 h-3.5" />
                ) : (
                  <Bot className="w-3.5 h-3.5" />
                )}
              </div>
              <div
                className={`max-w-[82%] rounded-[16px] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[var(--bar)] text-white rounded-tr-sm'
                    : 'summo-card text-[var(--ink)] rounded-tl-sm'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[var(--accent-strong)] px-2 font-medium">
            <Loader2 className="w-4 h-4 animate-spin" />
            CSC Coach AI is thinking...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="pt-2 pb-1 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a CSE question or math problem..."
          className="flex-1 bg-white border border-[var(--line)] rounded-full px-4 py-2.5 text-xs text-[var(--ink)] placeholder:text-[#8c9a94] focus:outline-none focus:border-[var(--accent)] shadow-sm"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="w-10 h-10 rounded-full bg-[var(--accent)] disabled:opacity-45 text-white flex items-center justify-center shrink-0 active:scale-95 transition shadow-sm"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
