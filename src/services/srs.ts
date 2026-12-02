import {
  ExamLevel,
  Question,
  QuestionSrsRecord,
  StrengthProfile,
  TopicMastery,
} from '../types';
import { getQuestionsForLevel, shuffleArray } from '../utils/quizHelpers';

const SRS_STORAGE_KEY = 'cse_srs_records';
const DAY_MS = 24 * 60 * 60 * 1000;

export type SrsMap = Record<string, QuestionSrsRecord>;

export function loadSrsRecords(): SrsMap {
  try {
    const raw = localStorage.getItem(SRS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SrsMap) : {};
  } catch {
    return {};
  }
}

export function saveSrsRecords(records: SrsMap): void {
  localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(records));
}

export function clearSrsRecords(): void {
  localStorage.removeItem(SRS_STORAGE_KEY);
}

/**
 * SM-2 inspired spaced repetition update for a single question attempt.
 * - Wrong answer: resets streak to 0, lowers easeFactor, marks due immediately (in 1 min).
 * - Correct answer: grows interval 1d -> 3d -> round(interval * easeFactor), capped at 30d.
 */
export function recordSrsAttempt(
  records: SrsMap,
  questionId: string,
  isCorrect: boolean,
  now = Date.now()
): SrsMap {
  const prev = records[questionId];
  const attempts = (prev?.attempts ?? 0) + 1;
  const correctCount = (prev?.correctCount ?? 0) + (isCorrect ? 1 : 0);
  const wrongCount = (prev?.wrongCount ?? 0) + (isCorrect ? 0 : 1);

  let streak = prev?.streak ?? 0;
  let easeFactor = prev?.easeFactor ?? 2.5;
  let intervalDays = prev?.intervalDays ?? 0;
  let nextReviewAt = now;

  if (isCorrect) {
    streak += 1;
    if (streak === 1) {
      intervalDays = 1;
    } else if (streak === 2) {
      intervalDays = 3;
    } else {
      intervalDays = Math.min(30, Math.max(4, Math.round(intervalDays * easeFactor)));
    }
    easeFactor = Math.min(2.8, Number((easeFactor + 0.1).toFixed(2)));
    nextReviewAt = now + intervalDays * DAY_MS;
  } else {
    streak = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.25).toFixed(2)));
    // Due right away so spaced repetition brings missed concepts back quickly
    nextReviewAt = now;
  }

  const updated: SrsMap = {
    ...records,
    [questionId]: {
      questionId,
      attempts,
      correctCount,
      wrongCount,
      streak,
      easeFactor,
      intervalDays,
      nextReviewAt,
      lastAnsweredAt: now,
      lastCorrect: isCorrect,
    },
  };

  saveSrsRecords(updated);
  return updated;
}

/**
 * Records all answers from a completed quiz session in one batch (used for Mock Exams).
 */
export function recordSessionSrs(
  records: SrsMap,
  questions: Question[],
  answers: Record<string, number>
): SrsMap {
  let next = { ...records };
  const now = Date.now();
  for (const q of questions) {
    const chosen = answers[q.id];
    if (chosen === undefined) continue;
    next = recordSrsAttempt(next, q.id, chosen === q.correctIndex, now);
  }
  return next;
}

/**
 * Computes weak & strong topics plus spaced repetition counts for the active exam level.
 */
export function computeStrengthProfile(
  level: ExamLevel,
  records: SrsMap,
  now = Date.now()
): StrengthProfile {
  const bank = getQuestionsForLevel(level);
  let dueCount = 0;
  let weakCount = 0;
  let masteredCount = 0;
  let seenCount = 0;

  const topicMap: Record<string, TopicMastery> = {};

  for (const q of bank) {
    const rec = records[q.id];
    if (!rec || rec.attempts === 0) continue;

    seenCount += 1;
    const acc = rec.correctCount / rec.attempts;

    if (rec.nextReviewAt <= now) {
      dueCount += 1;
    }
    if (!rec.lastCorrect || acc < 0.65) {
      weakCount += 1;
    } else if (rec.streak >= 2 && acc >= 0.8) {
      masteredCount += 1;
    }

    const key = `${q.category}::${q.subcategory}`;
    if (!topicMap[key]) {
      topicMap[key] = {
        category: q.category,
        subcategory: q.subcategory,
        correct: 0,
        attempts: 0,
        accuracy: 0,
      };
    }
    topicMap[key].correct += rec.correctCount;
    topicMap[key].attempts += rec.attempts;
  }

  const allTopics = Object.values(topicMap).map((t) => ({
    ...t,
    accuracy: Math.round((t.correct / t.attempts) * 100),
  }));

  const weakTopics = allTopics
    .filter((t) => t.accuracy < 80)
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
    .slice(0, 5);

  const strongTopics = allTopics
    .filter((t) => t.accuracy >= 80)
    .sort((a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts)
    .slice(0, 5);

  return {
    dueCount,
    weakCount,
    masteredCount,
    seenCount,
    totalBank: bank.length,
    weakTopics,
    strongTopics,
  };
}

/**
 * Builds an adaptive Smart Quiz prioritizing:
 * 1. Overdue / missed SRS items (weakest first)
 * 2. Unseen items from the user's weakest topics/subjects
 * 3. Fresh unseen items for balanced coverage
 */
export function buildSmartQuiz(
  level: ExamLevel,
  records: SrsMap,
  count = 15,
  now = Date.now()
): {
  questions: Question[];
  dueIncluded: number;
  weakTopicIncluded: number;
  newIncluded: number;
} {
  const bank = getQuestionsForLevel(level);
  const profile = computeStrengthProfile(level, records, now);
  const weakTopicKeys = new Set(
    profile.weakTopics.map((t) => `${t.category}::${t.subcategory}`)
  );
  const weakCategorySet = new Set(profile.weakTopics.map((t) => t.category));

  const dueOrWeak: Array<{ q: Question; urgency: number }> = [];
  const unseenWeakTopic: Question[] = [];
  const unseenOther: Question[] = [];
  const reviewReinforce: Question[] = [];

  for (const q of bank) {
    const rec = records[q.id];
    const topicKey = `${q.category}::${q.subcategory}`;

    if (rec && rec.attempts > 0) {
      const acc = rec.correctCount / rec.attempts;
      const isDue = rec.nextReviewAt <= now;
      const isWeak = !rec.lastCorrect || acc < 0.65;

      if (isDue || isWeak) {
        // Higher urgency = lower accuracy, missed last time, more overdue
        const overdueBonus = isDue
          ? Math.min(5, (now - rec.nextReviewAt) / DAY_MS + 1)
          : 0;
        const urgency =
          (rec.lastCorrect ? 0 : 10) + (1 - acc) * 8 + overdueBonus;
        dueOrWeak.push({ q, urgency });
      } else {
        reviewReinforce.push(q);
      }
    } else if (weakTopicKeys.has(topicKey) || weakCategorySet.has(q.category)) {
      unseenWeakTopic.push(q);
    } else {
      unseenOther.push(q);
    }
  }

  // Sort Tier 1 by urgency (most needed first)
  dueOrWeak.sort((a, b) => b.urgency - a.urgency);

  const selected: Question[] = [];
  const usedIds = new Set<string>();

  const pushUnique = (q: Question): boolean => {
    if (usedIds.has(q.id) || selected.length >= count) return false;
    usedIds.add(q.id);
    selected.push(q);
    return true;
  };

  // Up to 60% from due/weak SRS items
  const maxDue = Math.ceil(count * 0.6);
  let dueIncluded = 0;
  for (const item of dueOrWeak) {
    if (dueIncluded >= maxDue) break;
    if (pushUnique(item.q)) dueIncluded += 1;
  }

  // Up to 30% from unseen questions in weak topics/categories
  const maxWeakTopic = Math.ceil(count * 0.3);
  let weakTopicIncluded = 0;
  for (const q of shuffleArray(unseenWeakTopic)) {
    if (weakTopicIncluded >= maxWeakTopic) break;
    if (pushUnique(q)) weakTopicIncluded += 1;
  }

  // Fill remaining with unseen items, then remaining due/weak, then reinforcement
  let newIncluded = 0;
  for (const q of shuffleArray(unseenOther)) {
    if (selected.length >= count) break;
    if (pushUnique(q)) newIncluded += 1;
  }
  for (const item of dueOrWeak) {
    if (selected.length >= count) break;
    if (pushUnique(item.q)) dueIncluded += 1;
  }
  for (const q of shuffleArray(reviewReinforce)) {
    if (selected.length >= count) break;
    pushUnique(q);
  }

  return {
    questions: shuffleArray(selected),
    dueIncluded,
    weakTopicIncluded,
    newIncluded,
  };
}
