import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Brain, Loader2, Play, Sparkles } from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { AiConfig, CategoryId, ExamLevel, Question, StrengthProfile } from '../types';
import { getQuestionsForCategory } from '../utils/quizHelpers';
import { generateAiPracticeQuestions } from '../services/aiService';
import { RevealTitle } from '../ui/kit';
import { rise, spring, stagger } from '../motion';

interface PracticeTabProps {
  level: ExamLevel;
  aiConfig: AiConfig;
  strengthProfile: StrengthProfile;
  onStartSmartQuiz: () => void;
  onStartCategory: (category: CategoryId, count: number) => void;
  onStartAiQuestions: (category: CategoryId, questions: Question[]) => void;
  onOpenAiSettings: () => void;
}

export const PracticeTab: React.FC<PracticeTabProps> = ({
  level,
  aiConfig,
  strengthProfile,
  onStartSmartQuiz,
  onStartCategory,
  onStartAiQuestions,
  onOpenAiSettings,
}) => {
  const [count, setCount] = useState<number>(10);
  const [generatingCat, setGeneratingCat] = useState<CategoryId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visibleCategories = CATEGORIES.filter((c) => c.levels.includes(level));

  const handleGenerateAi = async (catId: CategoryId) => {
    setErrorMsg(null);
    if (!aiConfig.apiKey.trim()) {
      onOpenAiSettings();
      return;
    }
    setGeneratingCat(catId);
    try {
      const qs = await generateAiPracticeQuestions(aiConfig, level, catId, 5);
      if (qs.length === 0) {
        setErrorMsg('No valid questions were returned. Please try again.');
      } else {
        onStartAiQuestions(catId, qs);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate AI questions.');
    } finally {
      setGeneratingCat(null);
    }
  };

  return (
    <motion.div
      variants={stagger}
      initial="initial"
      animate="enter"
      className="space-y-4 pb-4"
    >
      <div>
        <RevealTitle text="Practice Subjects" />
        <p className="text-xs text-[var(--muted)] mt-1">
          Instant feedback & explanations •{' '}
          <span className="font-semibold text-[var(--accent-strong)]">
            {level === 'professional' ? 'Professional' : 'Sub-Professional'}
          </span>
        </p>
      </div>

      {/* Featured Smart Spaced-Repetition Quiz Card */}
      <motion.div variants={rise} className="summo-card t-green p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-white/85 text-[var(--accent-strong)] flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-strong)]">
                Adaptive Spaced Repetition
              </span>
              <h2 className="text-base font-bold text-[var(--ink)]">
                Smart Weakness Quiz
              </h2>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#2f453c] leading-relaxed">
          Automatically prioritizes missed questions, overdue spaced-repetition reviews, and your weakest CSE topics.
        </p>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white/75 rounded-[12px] py-2 px-1">
            <p className="text-sm font-bold text-[var(--ink)]">{strengthProfile.dueCount}</p>
            <p className="text-[10px] text-[var(--muted)]">Due Now</p>
          </div>
          <div className="bg-white/75 rounded-[12px] py-2 px-1">
            <p className="text-sm font-bold text-[#a16207]">{strengthProfile.weakCount}</p>
            <p className="text-[10px] text-[var(--muted)]">Weak Items</p>
          </div>
          <div className="bg-white/75 rounded-[12px] py-2 px-1">
            <p className="text-sm font-bold text-[var(--accent-strong)]">
              {strengthProfile.masteredCount}
            </p>
            <p className="text-[10px] text-[var(--muted)]">Mastered</p>
          </div>
        </div>

        <button onClick={onStartSmartQuiz} className="w-full summo-btn summo-btn-dark">
          <Play className="w-3.5 h-3.5 fill-current" />
          Start Smart Quiz (15 items)
        </button>
      </motion.div>

      {/* Summo Filter Chips for Item Count */}
      <motion.div
        variants={rise}
        className="summo-card p-3 flex items-center justify-between"
      >
        <span className="text-xs font-medium text-[var(--muted)]">Items per session</span>
        <div className="flex gap-1.5">
          {[10, 25, 999].map((n) => {
            const active = count === n;
            return (
              <button
                key={n}
                onClick={() => setCount(n)}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  active ? 'text-white' : 'text-[var(--muted)] bg-[#eef1ee]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="count-chip-bg"
                    transition={spring}
                    className="absolute inset-0 rounded-full bg-[var(--accent)]"
                  />
                )}
                <span className="relative z-10">{n === 999 ? 'All' : n}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      {errorMsg && (
        <div className="rounded-[14px] bg-[#f6dede] border border-[#ecc4c4] p-3 text-xs text-[#8a2a2a]">
          {errorMsg}
        </div>
      )}

      {/* Subject Cards */}
      <div className="space-y-3">
        {visibleCategories.map((cat) => {
          const available = getQuestionsForCategory(level, cat.id).length;
          const isGenerating = generatingCat === cat.id;

          return (
            <motion.div
              variants={rise}
              key={cat.id}
              className="summo-card p-4 space-y-3"
            >
              <div className="space-y-1.5">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${cat.bgClass} ${cat.borderClass} ${cat.textClass}`}
                >
                  <BookOpen className="w-3 h-3" />
                  {available} offline items
                </span>
                <h2 className="text-base font-semibold text-[var(--ink)]">{cat.name}</h2>
                <p className="text-xs text-[var(--muted)] leading-relaxed">
                  {cat.description}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => onStartCategory(cat.id, count)}
                  className="flex-1 summo-btn summo-btn-solid"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Practice Offline
                </button>

                <button
                  onClick={() => handleGenerateAi(cat.id)}
                  disabled={generatingCat !== null}
                  className="summo-btn summo-btn-ghost text-[var(--accent-strong)] disabled:opacity-50"
                  title="Generate 5 new questions using your AI API"
                >
                  {isGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {isGenerating ? 'Creating...' : 'AI +5'}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};
