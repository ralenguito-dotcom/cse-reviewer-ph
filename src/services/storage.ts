import { AiConfig, AudioSettings, ChatMessage, ExamLevel, QuizResult } from '../types';

const KEYS = {
  LEVEL: 'cse_exam_level',
  RESULTS: 'cse_quiz_results',
  BOOKMARKS: 'cse_bookmarked_ids',
  STUDIED_LECTURES: 'cse_studied_lectures',
  AI_CONFIG: 'cse_ai_config',
  AUDIO_SETTINGS: 'cse_audio_settings',
  AI_CHAT: 'cse_ai_chat_history',
};

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  engine: 'gemini',
  geminiVoice: 'Kore',
  systemVoiceName: '',
};

export const DEFAULT_AI_CONFIG: AiConfig = {
  provider: 'gemini',
  apiKey: '',
  model: 'gemini-2.5-flash',
  baseUrl: 'https://api.openai.com/v1',
};

export function loadExamLevel(): ExamLevel {
  const val = localStorage.getItem(KEYS.LEVEL);
  return val === 'subprofessional' ? 'subprofessional' : 'professional';
}

export function saveExamLevel(level: ExamLevel): void {
  localStorage.setItem(KEYS.LEVEL, level);
}

export function loadResults(): QuizResult[] {
  try {
    const raw = localStorage.getItem(KEYS.RESULTS);
    return raw ? (JSON.parse(raw) as QuizResult[]) : [];
  } catch {
    return [];
  }
}

export function saveResult(result: QuizResult): QuizResult[] {
  const existing = loadResults();
  const updated = [result, ...existing].slice(0, 100);
  localStorage.setItem(KEYS.RESULTS, JSON.stringify(updated));
  return updated;
}

export function clearResults(): void {
  localStorage.removeItem(KEYS.RESULTS);
}

export function loadBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.BOOKMARKS);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function toggleBookmarkStorage(questionId: string): string[] {
  const current = loadBookmarks();
  const exists = current.includes(questionId);
  const updated = exists
    ? current.filter((id) => id !== questionId)
    : [questionId, ...current];
  localStorage.setItem(KEYS.BOOKMARKS, JSON.stringify(updated));
  return updated;
}

export function loadAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(KEYS.AI_CONFIG);
    if (!raw) return DEFAULT_AI_CONFIG;
    return { ...DEFAULT_AI_CONFIG, ...(JSON.parse(raw) as Partial<AiConfig>) };
  } catch {
    return DEFAULT_AI_CONFIG;
  }
}

export function saveAiConfig(config: AiConfig): void {
  localStorage.setItem(KEYS.AI_CONFIG, JSON.stringify(config));
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(KEYS.AUDIO_SETTINGS);
    if (!raw) return DEFAULT_AUDIO_SETTINGS;
    return { ...DEFAULT_AUDIO_SETTINGS, ...(JSON.parse(raw) as Partial<AudioSettings>) };
  } catch {
    return DEFAULT_AUDIO_SETTINGS;
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  localStorage.setItem(KEYS.AUDIO_SETTINGS, JSON.stringify(settings));
}

export function loadChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(KEYS.AI_CHAT);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: ChatMessage[]): void {
  localStorage.setItem(KEYS.AI_CHAT, JSON.stringify(messages.slice(-50)));
}

export function clearChatHistory(): void {
  localStorage.removeItem(KEYS.AI_CHAT);
}

export function loadStudiedLectures(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.STUDIED_LECTURES);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function toggleStudiedLectureStorage(lessonId: string): string[] {
  const current = loadStudiedLectures();
  const exists = current.includes(lessonId);
  const updated = exists
    ? current.filter((id) => id !== lessonId)
    : [lessonId, ...current];
  localStorage.setItem(KEYS.STUDIED_LECTURES, JSON.stringify(updated));
  return updated;
}
