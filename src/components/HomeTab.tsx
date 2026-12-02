import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Bookmark,
  Brain,
  ChevronRight,
  Download,
  GraduationCap,
  Headphones,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  WifiOff,
} from 'lucide-react';
import { ExamLevel, QuizResult, StrengthProfile, TabId } from '../types';
import { getQuestionsForLevel } from '../utils/quizHelpers';
import { Counter, RevealTitle, Tile } from '../ui/kit';
import { rise, spring, stagger } from '../motion';
import { APP_VERSION } from '../config/appInfo';
import {
  AppUpdateInfo,
  checkForApkUpdate,
  startApkAutoUpdate,
} from '../services/updater';

interface HomeTabProps {
  level: ExamLevel;
  onChangeLevel: (level: ExamLevel) => void;
  results: QuizResult[];
  bookmarkCount: number;
  aiConfigured: boolean;
  strengthProfile: StrengthProfile;
  onNavigate: (tab: TabId) => void;
  onQuickPractice: () => void;
  onStartSmartQuiz: () => void;
  onStartAudioQuiz: () => void;
  onStartBookmarks: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  level,
  onChangeLevel,
  results,
  bookmarkCount,
  aiConfigured,
  strengthProfile,
  onNavigate,
  onQuickPractice,
  onStartSmartQuiz,
  onStartAudioQuiz,
  onStartBookmarks,
}) => {
  const totalBankCount = getQuestionsForLevel(level).length;
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updatePct, setUpdatePct] = useState<number | null>(null);
  const [updateErr, setUpdateErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void checkForApkUpdate().then((info) => {
      if (active && info) setUpdateInfo(info);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleInstallUpdate = () => {
    if (!updateInfo || (updatePct !== null && updatePct < 100)) return;
    setUpdateErr(null);
    setUpdatePct(1);
    startApkAutoUpdate(
      updateInfo.downloadUrl,
      (pct) => setUpdatePct(pct),
      (msg) => {
        setUpdateErr(msg);
        setUpdatePct(null);
      }
    );
  };
  const levelResults = results.filter((r) => r.level === level);
  const avgScore =
    levelResults.length > 0
      ? Math.round(
          levelResults.reduce((sum, r) => sum + r.percentage, 0) / levelResults.length
        )
      : 0;
  const passedCount = levelResults.filter((r) => r.passed).length;

  return (
    <motion.div
      variants={stagger}
      initial="initial"
      animate="enter"
      className="space-y-4 pb-4"
    >
      {/* Brand Top Row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-[11px] bg-[var(--accent)] text-white flex items-center justify-center shadow-sm">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[15px] font-bold tracking-tight text-[var(--ink)] leading-none">
              CSE Reviewer PH
            </p>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">
              Philippine Civil Service Prep
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)]">
          <WifiOff className="w-3 h-3" />
          Offline Ready
        </span>
      </div>

      {/* In-App Native Auto-Updater Banner */}
      {updateInfo && (
        <motion.div
          variants={rise}
          className="w-full summo-card t-amber p-3.5 space-y-2.5 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/85 text-[#7a5410] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#7a5410]">
                Update Available: v{updateInfo.latestVersion}
              </p>
              <p className="text-[11px] text-[#5e420e] truncate">
                {updatePct !== null
                  ? updatePct >= 100
                    ? 'Opening Android installer...'
                    : `Downloading update... ${updatePct}%`
                  : `You’re on v${APP_VERSION}. Tap to install in-app.`}
              </p>
            </div>
            <button
              onClick={handleInstallUpdate}
              disabled={updatePct !== null && updatePct < 100}
              className="px-3 py-1.5 rounded-full bg-[var(--bar)] text-white text-[11px] font-semibold shrink-0 disabled:opacity-50"
            >
              {updatePct !== null && updatePct < 100 ? `${updatePct}%` : 'Update'}
            </button>
          </div>

          {updatePct !== null && (
            <div className="h-1.5 bg-white/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#a16207] transition-all duration-150"
                style={{ width: `${updatePct}%` }}
              />
            </div>
          )}

          {updateErr && (
            <p className="text-[11px] text-[#8a2a2a] font-medium">{updateErr}</p>
          )}
        </motion.div>
      )}

      {/* Reveal Page Header */}
      <div className="pt-1">
        <RevealTitle text="Ready to pass." />
        <p className="text-xs text-[var(--muted)] mt-1">
          Target 80% general rating across all CSC exam subjects.
        </p>
      </div>

      {/* Summo Segmented Exam Level Switcher */}
      <motion.div
        variants={rise}
        className="bg-[#e3e9e5] p-1 rounded-[14px] grid grid-cols-2 gap-1"
      >
        {(
          [
            { id: 'professional', label: 'Professional' },
            { id: 'subprofessional', label: 'Sub-Professional' },
          ] as const
        ).map((opt) => {
          const active = level === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => onChangeLevel(opt.id)}
              className={`relative py-2 rounded-[10px] text-xs font-semibold transition-colors ${
                active ? 'text-white' : 'text-[var(--muted)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="level-seg-bg"
                  transition={spring}
                  className="absolute inset-0 rounded-[10px] bg-[var(--bar)] shadow-sm"
                />
              )}
              <span className="relative z-10">{opt.label}</span>
            </button>
          );
        })}
      </motion.div>

      {/* Summo Pastel KPI Tiles */}
      <div className="grid grid-cols-2 gap-3">
        <Tile
          label="Exam Readiness"
          tone="t-green"
          foot={`${passedCount}/${levelResults.length} passed (≥80%)`}
        >
          <Counter value={avgScore} format={(n) => `${Math.round(n)}%`} />
        </Tile>
        <Tile
          label="Offline Bank"
          tone="t-blue"
          foot={level === 'professional' ? '4 Pro subjects' : '4 Sub-Pro subjects'}
        >
          <Counter value={totalBankCount} format={(n) => `${Math.round(n)}`} />
        </Tile>
      </div>

      {/* Smart Spaced-Repetition Quiz Highlight */}
      <motion.button
        variants={rise}
        onClick={onStartSmartQuiz}
        className="w-full summo-card t-green p-4 flex items-center gap-3.5 text-left active:scale-[0.99] transition"
      >
        <div className="w-11 h-11 rounded-2xl bg-[var(--accent)] text-white flex items-center justify-center shrink-0 shadow-xs">
          <Brain className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-[var(--ink)]">Smart Review Quiz</h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/85 text-[var(--accent-strong)]">
              {strengthProfile.dueCount > 0
                ? `${strengthProfile.dueCount} due now`
                : 'Spaced Repetition'}
            </span>
          </div>
          <p className="text-xs text-[#2f453c] mt-0.5 leading-snug">
            {strengthProfile.weakTopics.length > 0
              ? `Focuses on ${strengthProfile.weakTopics[0].subcategory} & due items.`
              : 'Adapts to your weak areas using SM-2 spaced repetition.'}
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-[#0b6b48] shrink-0" />
      </motion.button>

      {/* Primary Action Cards */}
      <motion.div variants={rise} className="grid grid-cols-2 gap-3">
        <button
          onClick={onQuickPractice}
          className="summo-card p-4 text-left space-y-2.5 active:scale-[0.98] transition hover:border-[var(--accent)]"
        >
          <div className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)] flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink)]">Quick 10 Quiz</h3>
            <p className="text-[11.5px] text-[var(--muted)] mt-0.5 leading-snug">
              Mixed items with instant explanations
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('mock')}
          className="summo-card p-4 text-left space-y-2.5 active:scale-[0.98] transition hover:border-[var(--accent)]"
        >
          <div className="w-10 h-10 rounded-full bg-[#dbe8f7] text-[#1f4f8a] flex items-center justify-center">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink)]">Mock Exam</h3>
            <p className="text-[11.5px] text-[var(--muted)] mt-0.5 leading-snug">
              Timed CSC simulation & scoring
            </p>
          </div>
        </button>
      </motion.div>

      {/* AI Assistant Dark Pill Card */}
      <motion.button
        variants={rise}
        onClick={() => onNavigate('ai')}
        className="w-full rounded-[18px] bg-[var(--bar)] text-white p-4 flex items-center gap-3.5 text-left shadow-md active:scale-[0.99] transition"
      >
        <div className="w-11 h-11 rounded-2xl bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">CSC Coach AI</h3>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                aiConfigured
                  ? 'bg-[#10a06d]/30 text-[#86efac]'
                  : 'bg-white/15 text-[#d8f1e6]'
              }`}
            >
              {aiConfigured ? 'API Ready' : 'Setup API'}
            </span>
          </div>
          <p className="text-xs text-[#b7c5bf] mt-0.5 leading-snug">
            Get explanations, math shortcuts, or generate fresh items.
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-[#b7c5bf] shrink-0" />
      </motion.button>

      {/* Secondary Shortcuts */}
      <motion.div variants={rise} className="space-y-2.5">
        <button
          onClick={onStartAudioQuiz}
          className="w-full summo-card t-blue p-3.5 flex items-center justify-between active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/85 text-[#1f4f8a] flex items-center justify-center">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Hands-Free Audio Mode
              </p>
              <p className="text-xs text-[#2b4564]">
                Offline TTS + Volume Up/Down choice cycling + 3s auto-finalize
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#1f4f8a]" />
        </button>

        <button
          onClick={() => onNavigate('lectures')}
          className="w-full summo-card p-3.5 flex items-center justify-between active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Concept Lectures & Cheat Sheets
              </p>
              <p className="text-xs text-[var(--muted)]">
                Review formulas, grammar rules, RA 6713 & Constitution first
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--muted)]" />
        </button>

        <button
          onClick={onStartBookmarks}
          disabled={bookmarkCount === 0}
          className="w-full summo-card p-3.5 flex items-center justify-between disabled:opacity-55 active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#f6ead0] text-[#7a5410] flex items-center justify-center">
              <Bookmark className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Bookmarked Questions
              </p>
              <p className="text-xs text-[var(--muted)]">
                {bookmarkCount > 0
                  ? `${bookmarkCount} saved item${bookmarkCount > 1 ? 's' : ''} ready`
                  : 'Tap the bookmark icon during quizzes to save items'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--muted)]" />
        </button>

        <button
          onClick={() => onNavigate('progress')}
          className="w-full summo-card p-3.5 flex items-center justify-between active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#d6efeb] text-[#1d6a5f] flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Score History & Mastery
              </p>
              <p className="text-xs text-[var(--muted)]">
                {results.length > 0
                  ? `${results.length} completed session${results.length > 1 ? 's' : ''}`
                  : 'Complete a quiz to track subject mastery'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--muted)]" />
        </button>
      </motion.div>

      {/* CSC Passing Info Note */}
      <motion.div
        variants={rise}
        className="rounded-[16px] bg-[var(--accent-tint)] border border-[#cfe7dc] p-3.5 flex items-start gap-2.5"
      >
        <ShieldCheck className="w-4 h-4 text-[var(--accent-strong)] shrink-0 mt-0.5" />
        <p className="text-xs text-[#2f453c] leading-relaxed">
          <span className="font-semibold text-[var(--ink)]">CSC Passing Standard:</span>{' '}
          80.00% general rating across{' '}
          {level === 'professional'
            ? 'Verbal, Numerical, Analytical, and General Information.'
            : 'Verbal, Numerical, Clerical, and General Information.'}
        </p>
      </motion.div>
    </motion.div>
  );
};
