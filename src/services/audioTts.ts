import { loadAiConfig, loadAudioSettings } from './storage';

interface AndroidAudioBridgeApi {
  isNative(): boolean;
  speak(text: string, rate: number, utteranceId: string): void;
  stop(): void;
  setVolumeIntercept(enabled: boolean): void;
}

declare global {
  interface Window {
    AndroidAudioBridge?: AndroidAudioBridgeApi;
    __onNativeTtsDone?: (utteranceId: string) => void;
  }
}

let activeResolver: (() => void) | null = null;
let activeUtteranceId = '';
let speakCounter = 0;
let activeAudioEl: HTMLAudioElement | null = null;
let activeAbort: AbortController | null = null;

// In-memory cache for Gemini TTS WAV blobs (avoids repeat API calls)
const geminiAudioCache = new Map<string, string>();
const MAX_CACHE = 40;

function getNativeBridge(): AndroidAudioBridgeApi | null {
  try {
    if (window.AndroidAudioBridge && window.AndroidAudioBridge.isNative()) {
      return window.AndroidAudioBridge;
    }
  } catch {
    // Ignore in browser
  }
  return null;
}

export function isNativeAndroidAudio(): boolean {
  return getNativeBridge() !== null;
}

export function setVolumeKeyIntercept(enabled: boolean): void {
  const bridge = getNativeBridge();
  if (bridge) {
    try {
      bridge.setVolumeIntercept(enabled);
    } catch {
      // Ignore
    }
  }
}

export function getAvailableSystemVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}

export function stopSpeech(): void {
  activeUtteranceId = '';

  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }

  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore
    }
    activeAudioEl = null;
  }

  if (activeResolver) {
    const resolve = activeResolver;
    activeResolver = null;
    resolve();
  }

  const bridge = getNativeBridge();
  if (bridge) {
    try {
      bridge.stop();
    } catch {
      // Ignore
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

function normalizeForSpeech(text: string): string {
  return text
    .replace(/₱/g, 'pesos ')
    .replace(/_{2,}/g, ' blank ')
    .replace(/::/g, ' is to ')
    .replace(/\n+/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Wraps raw 16-bit signed little-endian PCM bytes (24kHz mono) in a standard WAV header.
 */
function pcmBase64ToWavUrl(base64Pcm: string, sampleRate = 24000): string {
  const binary = atob(base64Pcm);
  const pcmLen = binary.length;
  const buffer = new ArrayBuffer(44 + pcmLen);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Audio format = PCM
  view.setUint16(22, 1, true); // Channels = 1 (mono)
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate = sampleRate * 1 * 16/8
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, pcmLen, true);

  const bytes = new Uint8Array(buffer, 44);
  for (let i = 0; i < pcmLen; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

async function fetchGeminiTtsUrl(
  text: string,
  apiKey: string,
  voiceName: string,
  signal: AbortSignal
): Promise<string | null> {
  const cacheKey = `${voiceName}::${text}`;
  const cached = geminiAudioCache.get(cacheKey);
  if (cached) return cached;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `Read the following Civil Service Exam reviewer text clearly and naturally: ${text}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName,
            },
          },
        },
      },
    }),
  });

  if (!res.ok) return null;

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { data?: string; mimeType?: string };
        }>;
      };
    }>;
  };

  const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inline?.data) return null;

  let audioUrl: string;
  if (inline.mimeType && inline.mimeType.includes('wav')) {
    const bin = atob(inline.data);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    audioUrl = URL.createObjectURL(new Blob([arr], { type: 'audio/wav' }));
  } else {
    // Gemini TTS returns raw 24kHz 16-bit mono PCM by default
    const rateMatch = inline.mimeType?.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
    audioUrl = pcmBase64ToWavUrl(inline.data, sampleRate);
  }

  if (geminiAudioCache.size >= MAX_CACHE) {
    const oldestKey = geminiAudioCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = geminiAudioCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      geminiAudioCache.delete(oldestKey);
    }
  }
  geminiAudioCache.set(cacheKey, audioUrl);
  return audioUrl;
}

function playAudioElement(url: string, rate: number, uid: string): Promise<void> {
  return new Promise<void>((resolve) => {
    if (activeUtteranceId !== uid) {
      resolve();
      return;
    }
    const audio = new Audio(url);
    audio.playbackRate = Math.max(0.5, Math.min(2.0, rate));
    activeAudioEl = audio;
    activeResolver = resolve;

    const finish = () => {
      if (activeAudioEl === audio) activeAudioEl = null;
      if (activeUtteranceId === uid && activeResolver) {
        const r = activeResolver;
        activeResolver = null;
        r();
      }
    };

    audio.onended = finish;
    audio.onerror = finish;
    audio.play().catch(finish);
  });
}

function speakSystemFallback(text: string, rate: number, uid: string): Promise<void> {
  const bridge = getNativeBridge();
  if (bridge) {
    return new Promise<void>((resolve) => {
      activeResolver = resolve;
      window.__onNativeTtsDone = (doneId: string) => {
        if (doneId === uid && activeResolver) {
          const r = activeResolver;
          activeResolver = null;
          r();
        }
      };
      try {
        bridge.speak(text, rate, uid);
      } catch {
        activeResolver = null;
        resolve();
      }
    });
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return new Promise<void>((resolve) => {
      activeResolver = resolve;
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'en-US';
      utt.rate = Math.max(0.5, Math.min(2.0, rate));

      const audioSettings = loadAudioSettings();
      if (audioSettings.systemVoiceName) {
        const match = window.speechSynthesis
          .getVoices()
          .find((v) => v.name === audioSettings.systemVoiceName);
        if (match) utt.voice = match;
      }

      utt.onend = () => {
        if (activeUtteranceId === uid && activeResolver) {
          const r = activeResolver;
          activeResolver = null;
          r();
        }
      };
      utt.onerror = () => {
        if (activeUtteranceId === uid && activeResolver) {
          const r = activeResolver;
          activeResolver = null;
          r();
        }
      };
      window.speechSynthesis.speak(utt);
    });
  }

  return Promise.resolve();
}

/**
 * Speaks text using Gemini 2.5 Flash TTS when configured & online,
 * automatically falling back to Native Android TTS or Web Speech API when offline.
 */
export async function speakText(rawText: string, rate = 1.0): Promise<void> {
  stopSpeech();

  const text = normalizeForSpeech(rawText);
  if (!text) return;

  speakCounter += 1;
  const uid = `utt-${speakCounter}-${Date.now()}`;
  activeUtteranceId = uid;

  const audioSettings = loadAudioSettings();
  const aiConfig = loadAiConfig();

  const canUseGeminiTts =
    audioSettings.engine === 'gemini' &&
    aiConfig.provider === 'gemini' &&
    Boolean(aiConfig.apiKey.trim()) &&
    typeof navigator !== 'undefined' &&
    navigator.onLine;

  if (canUseGeminiTts) {
    const controller = new AbortController();
    activeAbort = controller;
    try {
      const audioUrl = await fetchGeminiTtsUrl(
        text,
        aiConfig.apiKey.trim(),
        audioSettings.geminiVoice || 'Kore',
        controller.signal
      );
      if (activeUtteranceId !== uid) return;
      if (audioUrl) {
        await playAudioElement(audioUrl, rate, uid);
        return;
      }
    } catch {
      if (activeUtteranceId !== uid) return;
      // Fall through cleanly to offline system voice
    } finally {
      if (activeAbort === controller) activeAbort = null;
    }
  }

  if (activeUtteranceId !== uid) return;
  await speakSystemFallback(text, rate, uid);
}
