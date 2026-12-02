export type ExamLevel = 'professional' | 'subprofessional';

export type CategoryId =
  | 'verbal'
  | 'numerical'
  | 'analytical'
  | 'clerical'
  | 'general_info';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  levels: ExamLevel[];
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export interface Question {
  id: string;
  category: CategoryId;
  subcategory: string;
  levels: ExamLevel[];
  question: string;
  choices: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export type QuizMode = 'practice' | 'mock' | 'bookmarks' | 'ai_generated' | 'smart';

export interface QuestionSrsRecord {
  questionId: string;
  attempts: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  easeFactor: number;
  intervalDays: number;
  nextReviewAt: number;
  lastAnsweredAt: number;
  lastCorrect: boolean;
}

export interface TopicMastery {
  category: CategoryId;
  subcategory: string;
  correct: number;
  attempts: number;
  accuracy: number;
}

export interface StrengthProfile {
  dueCount: number;
  weakCount: number;
  masteredCount: number;
  seenCount: number;
  totalBank: number;
  weakTopics: TopicMastery[];
  strongTopics: TopicMastery[];
}

export interface QuizSession {
  id: string;
  mode: QuizMode;
  level: ExamLevel;
  category?: CategoryId;
  title: string;
  questions: Question[];
  answers: Record<string, number>;
  startedAt: number;
  durationSeconds?: number;
  audioMode?: boolean;
}

export interface QuizResult {
  id: string;
  mode: QuizMode;
  level: ExamLevel;
  category?: CategoryId;
  title: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  timeSpentSeconds: number;
  completedAt: number;
  categoryBreakdown: Record<string, { correct: number; total: number }>;
}

export type AiProvider = 'gemini' | 'openai' | 'custom';

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model: string;
  baseUrl: string;
}

export type GeminiVoiceName = 'Kore' | 'Puck' | 'Aoede' | 'Charon' | 'Fenrir';

export interface AudioSettings {
  engine: 'gemini' | 'system';
  geminiVoice: GeminiVoiceName;
  systemVoiceName: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export type TabId = 'home' | 'lectures' | 'practice' | 'mock' | 'ai' | 'progress';

export interface LectureLesson {
  id: string;
  category: CategoryId;
  levels: ExamLevel[];
  title: string;
  readMinutes: number;
  summary: string;
  keyPoints: string[];
  cheatSheet: string[];
  example: {
    prompt: string;
    solution: string;
  };
}
