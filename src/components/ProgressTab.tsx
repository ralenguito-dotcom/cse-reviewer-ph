import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Bookmark,
  Brain,
  CheckCircle2,
  Play,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { CategoryId, QuizResult, StrengthProfile } from '../types';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import { QUESTION_BANK } from '../data/questions';
import { formatDuration } from '../utils/quizHelpers';
import { Counter, RevealTitle, Tile } from '../ui/kit';
import { rise, spring, stagger } from '../motion';

interface ProgressTabProps {
  results: QuizResult[];
  bookmarks: string[];
  strengthProfile: StrengthProfile;
  onStartSmartQuiz: () => void;
  onClearHistory: () => void;
  onToggleBookmark: (id: string) => void;
  onPracticeBookmarks: () => void;
}

export const ProgressTab: React.FC<ProgressTabProps> = ({
  results,
  bookmarks,
  strengthProfile,
  onStartSmartQuiz,
  onClearHistory,
  onToggleBookmark,
  onPracticeBookmarks,
}) => {
  const [subTab, setSubTab] = useState<'stats' | 'bookmarks'>('stats');

  const totalAttempts = results.length;
  const avgScore =
    totalAttempts > 0
      ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / totalAttempts)
      : 0;
  const bestScore =
    totalAttempts > 0 ? Math.max(...results.map((r) => r.percentage)) : 0;
  const passRate =
    totalAttempts > 0
      ? Math.round((results.filter((r) => r.passed).length / totalAttempts) * 100)
      : 0;

  const subjectTotals: Record<string, { correct: number; total: number }> = {};
  for (const r of results) {
    for (const [cat, stat] of Object.entries(r.categoryBreakdown)) {
      if (!subjectTotals[cat]) subjectTotals[cat] = { correct: 0, total: 0 };
      subjectTotals[cat].correct += stat.correct;
      subjectTotals[cat].total += stat.total;
    }
  }

  const bookmarkedQuestions = QUESTION_BANK.filter((q) =>
    bookmarks.includes(q.id)
  );

  return (
    <motion.div
      variants={stagger}
      initial="initial"
      animate="enter"
      className="space-y-4 pb-4"
    >
      <div>
        <RevealTitle text="Progress & Saved" />
        <p className="text-xs text-[var(--muted)] mt-1">
          Track your readiness for the 80% CSC passing rate
        </p>
      </div>

      {/* Summo Underlined Tabs */}
      <div className="flex gap-4 border-b border-[var(--line)]">
        {(
          [
            { id: 'stats', label: 'Score History', count: totalAttempts },
            { id: 'bookmarks', label: 'Bookmarks', count: bookmarkedQuestions.length },
          ] as const
        ).map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`relative pb-2.5 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                active ? 'text-[var(--ink)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>{t.label}</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[var(--bar)] text-white">
                {t.count}
              </span>
              {active && (
                <motion.span
                  layoutId="progress-tab-line"
                  transition={spring}
                  className="absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-[var(--accent)]"
                />
              )}
            </button>
          );
        })}
      </div>

      {subTab === 'stats' ? (
        <div className="space-y-4">
          {/* Summo Pastel KPI Grid */}
          <div className="grid grid-cols-2 gap-3">
            <Tile label="Average Score" tone="t-green">
              <Counter value={avgScore} format={(n) => `${Math.round(n)}%`} />
            </Tile>
            <Tile label="Best Score" tone="t-blue">
              <Counter value={bestScore} format={(n) => `${Math.round(n)}%`} />
            </Tile>
            <Tile label="Pass Rate (≥80%)" tone="t-amber">
              <Counter value={passRate} format={(n) => `${Math.round(n)}%`} />
            </Tile>
            <Tile label="Quizzes Taken">
              <Counter value={totalAttempts} format={(n) => `${Math.round(n)}`} />
            </Tile>
          </div>

          {/* Spaced Repetition Strengths & Weaknesses */}
          <motion.div variants={rise} className="summo-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <Brain className="w-4 h-4 text-[var(--accent)]" />
                Spaced Repetition Memory
              </div>
              <span className="text-[11px] text-[var(--muted)]">
                {strengthProfile.seenCount}/{strengthProfile.totalBank} seen
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-[12px] bg-[#f6ead0] py-2 px-1">
                <p className="text-base font-bold text-[#7a5410]">
                  {strengthProfile.dueCount}
                </p>
                <p className="text-[10px] text-[#7a5410]">Due Now</p>
              </div>
              <div className="rounded-[12px] bg-[#f6dede] py-2 px-1">
                <p className="text-base font-bold text-[#8a2a2a]">
                  {strengthProfile.weakCount}
                </p>
                <p className="text-[10px] text-[#8a2a2a]">Weak</p>
              </div>
              <div className="rounded-[12px] bg-[#d9f0e4] py-2 px-1">
                <p className="text-base font-bold text-[#0b6b48]">
                  {strengthProfile.masteredCount}
                </p>
                <p className="text-[10px] text-[#0b6b48]">Mastered</p>
              </div>
            </div>

            {strengthProfile.weakTopics.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-semibold text-[#8a2a2a]">
                  Needs Focus (Weak Topics)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {strengthProfile.weakTopics.map((t) => (
                    <span
                      key={`${t.category}-${t.subcategory}`}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#f6dede] text-[#8a2a2a]"
                    >
                      {t.subcategory} ({t.accuracy}%)
                    </span>
                  ))}
                </div>
              </div>
            )}

            {strengthProfile.strongTopics.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-semibold text-[#0b6b48]">
                  Strong Topics (≥80%)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {strengthProfile.strongTopics.map((t) => (
                    <span
                      key={`${t.category}-${t.subcategory}`}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#d9f0e4] text-[#0b6b48]"
                    >
                      {t.subcategory} ({t.accuracy}%)
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={onStartSmartQuiz}
              className="w-full summo-btn summo-btn-solid text-xs py-2.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Drill Weak & Due Items Now
            </button>
          </motion.div>

          {/* Subject Mastery */}
          <motion.div variants={rise} className="summo-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
              <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
              Subject Mastery
            </div>

            {Object.keys(subjectTotals).length === 0 ? (
              <p className="text-xs text-[var(--muted)] py-1">
                Complete a practice quiz or mock exam to see your subject accuracy.
              </p>
            ) : (
              <div className="space-y-3">
                {CATEGORIES.map((cat) => {
                  const stat = subjectTotals[cat.id];
                  if (!stat) return null;
                  const pct = Math.round((stat.correct / stat.total) * 100);
                  return (
                    <div key={cat.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--ink)] font-medium">{cat.name}</span>
                        <span className="text-[var(--muted)]">
                          {pct}% ({stat.correct}/{stat.total})
                        </span>
                      </div>
                      <div className="h-2 bg-[#e6ebe8] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: cat.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* Recent History */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Recent Sessions
              </h2>
              {results.length > 0 && (
                <button
                  onClick={onClearHistory}
                  className="text-[11px] text-[#d13d42] font-medium flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>

            {results.length === 0 ? (
              <div className="summo-card p-6 text-center space-y-2">
                <Award className="w-7 h-7 text-[var(--muted)] mx-auto" />
                <p className="text-xs text-[var(--muted)]">No quiz history yet.</p>
              </div>
            ) : (
              results.map((r) => (
                <div
                  key={r.id}
                  className="summo-card p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {r.passed ? (
                      <CheckCircle2 className="w-5 h-5 text-[var(--accent)] shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#d97706] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--ink)] truncate">
                        {r.title}
                      </p>
                      <p className="text-[11px] text-[var(--muted)]">
                        {new Date(r.completedAt).toLocaleDateString()} •{' '}
                        {formatDuration(r.timeSpentSeconds)} •{' '}
                        {r.level === 'professional' ? 'Pro' : 'Sub-Pro'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-bold ${
                        r.passed ? 'text-[var(--accent-strong)]' : 'text-[#a16207]'
                      }`}
                    >
                      {r.percentage}%
                    </p>
                    <p className="text-[11px] text-[var(--muted)]">
                      {r.score}/{r.total}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarkedQuestions.length > 0 && (
            <button
              onClick={onPracticeBookmarks}
              className="w-full summo-btn summo-btn-solid"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Practice All {bookmarkedQuestions.length} Bookmarked Items
            </button>
          )}

          {bookmarkedQuestions.length === 0 ? (
            <div className="summo-card p-8 text-center space-y-2">
              <Bookmark className="w-7 h-7 text-[var(--muted)] mx-auto" />
              <p className="text-sm font-semibold text-[var(--ink)]">No bookmarks yet</p>
              <p className="text-xs text-[var(--muted)]">
                Save difficult questions while practicing to review them anytime.
              </p>
            </div>
          ) : (
            bookmarkedQuestions.map((q) => {
              const cat = CATEGORY_MAP[q.category as CategoryId];
              return (
                <div key={q.id} className="summo-card p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full border ${cat.bgClass} ${cat.borderClass} ${cat.textClass}`}
                    >
                      {cat.shortName} • {q.subcategory}
                    </span>
                    <button
                      onClick={() => onToggleBookmark(q.id)}
                      className="text-[#a16207] p-1 rounded-lg hover:bg-[#f6ead0]"
                      title="Remove bookmark"
                    >
                      <Bookmark className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--ink)] leading-relaxed whitespace-pre-line">
                    {q.question}
                  </p>
                  <p className="text-[11px] text-[var(--accent-strong)] font-semibold">
                    Answer: {q.choices[q.correctIndex]}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}
    </motion.div>
  );
};
