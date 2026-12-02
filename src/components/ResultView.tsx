import React, { useState } from 'react';
import {
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Home,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CategoryId, Question, QuizResult, QuizSession } from '../types';
import { CATEGORY_MAP } from '../data/categories';
import { formatDuration } from '../utils/quizHelpers';
import { Counter } from '../ui/kit';

interface ResultViewProps {
  session: QuizSession;
  result: QuizResult;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onRetry: () => void;
  onDone: () => void;
  onAskAi: (question: Question, selectedIndex?: number) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export const ResultView: React.FC<ResultViewProps> = ({
  session,
  result,
  bookmarks,
  onToggleBookmark,
  onRetry,
  onDone,
  onAskAi,
}) => {
  const [filter, setFilter] = useState<'all' | 'wrong' | 'correct'>('all');

  const filteredQuestions = session.questions.filter((q) => {
    const isCorrect = session.answers[q.id] === q.correctIndex;
    if (filter === 'wrong') return !isCorrect;
    if (filter === 'correct') return isCorrect;
    return true;
  });

  return (
    <div className="flex flex-col h-full max-w-lg mx-auto bg-[var(--bg)] text-[var(--ink)]">
      <header className="safe-top bg-[var(--card)] border-b border-[var(--line)] px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-[11px] text-[var(--muted)]">Exam Summary</p>
          <h1 className="text-base font-bold text-[var(--ink)] truncate">
            {result.title}
          </h1>
        </div>
        <button
          onClick={onDone}
          className="summo-btn summo-btn-ghost py-1.5 px-3 text-xs"
        >
          <Home className="w-3.5 h-3.5" />
          Home
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-10">
        {/* Hero Score Card */}
        <div
          className={`summo-card p-5 text-center space-y-3 ${
            result.passed ? 't-green' : 't-amber'
          }`}
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/80 text-[var(--ink)]">
            <Award
              className={`w-4 h-4 ${
                result.passed ? 'text-[var(--accent-strong)]' : 'text-[#a16207]'
              }`}
            />
            {result.passed ? 'PASSED (CSC 80% Standard)' : 'KEEP PRACTICING (Target: 80%)'}
          </div>

          <div className="text-5xl font-bold tracking-tight text-[var(--ink)]">
            <Counter value={result.percentage} format={(n) => `${Math.round(n)}%`} />
          </div>

          <p className="text-sm text-[#3d4a45]">
            You answered <span className="font-bold text-[var(--ink)]">{result.score}</span>{' '}
            out of <span className="font-bold text-[var(--ink)]">{result.total}</span>{' '}
            correctly
          </p>

          <div className="flex items-center justify-center gap-4 text-xs text-[var(--muted)]">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatDuration(result.timeSpentSeconds)}
            </span>
            <span>
              {result.level === 'professional' ? 'Professional' : 'Sub-Professional'}
            </span>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              onClick={onRetry}
              className="flex-1 summo-btn bg-white text-[var(--ink)] border border-[var(--line)]"
            >
              <RotateCcw className="w-4 h-4" />
              Retake
            </button>
            <button onClick={onDone} className="flex-1 summo-btn summo-btn-dark">
              Done
            </button>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="summo-card p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Category Breakdown
          </h2>
          <div className="space-y-3">
            {Object.entries(result.categoryBreakdown).map(([catKey, stat]) => {
              const meta = CATEGORY_MAP[catKey as CategoryId];
              const pct = Math.round((stat.correct / stat.total) * 100);
              return (
                <div key={catKey} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[var(--ink)]">
                      {meta?.name ?? catKey}
                    </span>
                    <span className="text-[var(--muted)]">
                      {stat.correct}/{stat.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#e6ebe8] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: meta?.color ?? '#10a06d',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Answer Review */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--ink)]">Answer Review</h2>
            <div className="flex bg-[#e6ebe8] p-1 rounded-full text-xs">
              {(['all', 'wrong', 'correct'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-full capitalize font-semibold transition ${
                    filter === f
                      ? 'bg-[var(--bar)] text-white'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="summo-card p-6 text-center text-xs text-[var(--muted)]">
              No questions in this filter.
            </div>
          ) : (
            filteredQuestions.map((q) => {
              const userIdx = session.answers[q.id];
              const isCorrect = userIdx === q.correctIndex;
              const isBookmarked = bookmarks.includes(q.id);
              const originalIndex = session.questions.findIndex((item) => item.id === q.id);

              return (
                <div key={q.id} className="summo-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#e5484d] shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-[var(--muted)]">
                        Item #{originalIndex + 1} • {q.subcategory}
                      </span>
                    </div>
                    <button
                      onClick={() => onToggleBookmark(q.id)}
                      className={`p-1.5 rounded-lg ${
                        isBookmarked
                          ? 'text-[#7a5410] bg-[#f6ead0]'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                      />
                    </button>
                  </div>

                  <p className="text-sm text-[var(--ink)] whitespace-pre-line leading-relaxed">
                    {q.question}
                  </p>

                  <div className="text-xs space-y-1.5 bg-[#f1f4f2] rounded-[12px] p-3">
                    <p>
                      <span className="text-[var(--muted)]">Your answer: </span>
                      <span
                        className={
                          isCorrect
                            ? 'text-[var(--accent-strong)] font-semibold'
                            : 'text-[#d13d42] font-semibold'
                        }
                      >
                        {userIdx !== undefined
                          ? `${LETTERS[userIdx]}. ${q.choices[userIdx]}`
                          : 'Unanswered'}
                      </span>
                    </p>
                    {!isCorrect && (
                      <p>
                        <span className="text-[var(--muted)]">Correct answer: </span>
                        <span className="text-[var(--accent-strong)] font-semibold">
                          {LETTERS[q.correctIndex]}. {q.choices[q.correctIndex]}
                        </span>
                      </p>
                    )}
                    <p className="text-[#3d4a45] pt-1 leading-relaxed">
                      <span className="text-[var(--ink)] font-semibold">Explanation: </span>
                      {q.explanation}
                    </p>
                  </div>

                  <button
                    onClick={() => onAskAi(q, userIdx)}
                    className="w-full summo-btn summo-btn-dark text-xs py-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#86efac]" />
                    Ask AI Tutor to Explain Deeper
                  </button>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};
