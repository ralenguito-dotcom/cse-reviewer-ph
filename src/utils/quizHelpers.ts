import { CategoryId, ExamLevel, Question, QuizResult, QuizSession } from '../types';
import { QUESTION_BANK } from '../data/questions';

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getQuestionsForLevel(level: ExamLevel): Question[] {
  return QUESTION_BANK.filter((q) => q.levels.includes(level));
}

export function getQuestionsForCategory(
  level: ExamLevel,
  category: CategoryId
): Question[] {
  return QUESTION_BANK.filter(
    (q) => q.category === category && q.levels.includes(level)
  );
}

export function buildMockExamQuestions(
  level: ExamLevel,
  count: number
): Question[] {
  const eligible = shuffleArray(getQuestionsForLevel(level));
  return eligible.slice(0, Math.min(count, eligible.length));
}

export function evaluateSession(session: QuizSession): QuizResult {
  let score = 0;
  const breakdown: Record<string, { correct: number; total: number }> = {};

  for (const q of session.questions) {
    if (!breakdown[q.category]) {
      breakdown[q.category] = { correct: 0, total: 0 };
    }
    breakdown[q.category].total += 1;
    if (session.answers[q.id] === q.correctIndex) {
      score += 1;
      breakdown[q.category].correct += 1;
    }
  }

  const total = session.questions.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const timeSpentSeconds = Math.max(
    1,
    Math.round((Date.now() - session.startedAt) / 1000)
  );

  return {
    id: `res-${Date.now()}`,
    mode: session.mode,
    level: session.level,
    category: session.category,
    title: session.title,
    score,
    total,
    percentage,
    passed: percentage >= 80, // Official Philippine CSE passing rate is 80.00%
    timeSpentSeconds,
    completedAt: Date.now(),
    categoryBreakdown: breakdown,
  };
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
