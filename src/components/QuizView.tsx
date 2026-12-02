import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Grid,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { Question, QuizSession } from '../types';
import { CATEGORY_MAP } from '../data/categories';
import { formatDuration } from '../utils/quizHelpers';
import {
  isNativeAndroidAudio,
  setVolumeKeyIntercept,
  speakText,
  stopSpeech,
} from '../services/audioTts';

interface QuizViewProps {
  session: QuizSession;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onAnswer: (questionId: string, choiceIndex: number) => void;
  onFinish: () => void;
  onExit: () => void;
  onAskAi: (question: Question, selectedIndex?: number) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];
const SPEEDS = [0.85, 1.0, 1.25, 1.5];

export const QuizView: React.FC<QuizViewProps> = ({
  session,
  bookmarks,
  onToggleBookmark,
  onAnswer,
  onFinish,
  onExit,
  onAskAi,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showNav, setShowNav] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(
    session.durationSeconds ?? null
  );

  // Hands-Free Audio Mode state
  const [audioMode, setAudioMode] = useState<boolean>(Boolean(session.audioMode));
  const [audioPaused, setAudioPaused] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [volumeKeysEnabled, setVolumeKeysEnabled] = useState(true);
  const [focusedChoice, setFocusedChoice] = useState<number | null>(null);
  const [countdownMs, setCountdownMs] = useState<number>(0);
  const [audioStatus, setAudioStatus] = useState<string>('Ready');

  const finalizeTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const audioModeRef = useRef(audioMode);
  const audioPausedRef = useRef(audioPaused);
  const speechRateRef = useRef(speechRate);
  audioModeRef.current = audioMode;
  audioPausedRef.current = audioPaused;
  speechRateRef.current = speechRate;

  const isMock = session.mode === 'mock';
  const currentQuestion = session.questions[currentIdx];
  const selectedAnswer = session.answers[currentQuestion.id];
  const isAnswered = selectedAnswer !== undefined;
  const isBookmarked = bookmarks.includes(currentQuestion.id);
  const answeredCount = Object.keys(session.answers).length;
  const catMeta = CATEGORY_MAP[currentQuestion.category];

  const clearAudioTimers = useCallback(() => {
    if (finalizeTimerRef.current !== null) {
      window.clearTimeout(finalizeTimerRef.current);
      finalizeTimerRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setCountdownMs(0);
  }, []);

  // Mock exam timer
  useEffect(() => {
    if (remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      stopSpeech();
      setVolumeKeyIntercept(false);
      onFinish();
      return;
    }
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [remainingSeconds, onFinish]);

  // Enable/disable native Android Volume Up/Down interception
  useEffect(() => {
    setVolumeKeyIntercept(audioMode && volumeKeysEnabled && !audioPaused);
    return () => {
      setVolumeKeyIntercept(false);
    };
  }, [audioMode, volumeKeysEnabled, audioPaused]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAudioTimers();
      stopSpeech();
      setVolumeKeyIntercept(false);
    };
  }, [clearAudioTimers]);

  const readCurrentQuestion = useCallback(async () => {
    if (!audioModeRef.current || audioPausedRef.current) return;
    const q = session.questions[currentIdx];
    if (!q) return;

    setAudioStatus('Reading question & choices...');
    const script = [
      `Question ${currentIdx + 1}.`,
      q.question,
      `Choice A. ${q.choices[0]}.`,
      `Choice B. ${q.choices[1]}.`,
      `Choice C. ${q.choices[2]}.`,
      `Choice D. ${q.choices[3]}.`,
    ].join(' ');

    await speakText(script, speechRateRef.current);
    if (audioModeRef.current && !audioPausedRef.current) {
      setAudioStatus('Use Volume keys or buttons to pick A–D');
    }
  }, [currentIdx, session.questions]);

  // Auto-read question when switching items in Audio Mode
  useEffect(() => {
    clearAudioTimers();
    setFocusedChoice(null);
    if (audioMode && !audioPaused && !isAnswered) {
      void readCurrentQuestion();
    } else if (!audioMode) {
      stopSpeech();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, audioMode]);

  const finalizeChoice = useCallback(
    async (choiceIdx: number) => {
      clearAudioTimers();
      setFocusedChoice(null);
      if (!isMock && session.answers[currentQuestion.id] !== undefined) return;

      onAnswer(currentQuestion.id, choiceIdx);

      if (!audioModeRef.current || audioPausedRef.current) return;

      if (isMock) {
        setAudioStatus(`Saved Choice ${LETTERS[choiceIdx]}`);
        await speakText(`Saved choice ${LETTERS[choiceIdx]}.`, speechRateRef.current);
      } else {
        const correct = choiceIdx === currentQuestion.correctIndex;
        const correctLetter = LETTERS[currentQuestion.correctIndex];
        setAudioStatus(
          correct ? 'Correct! Reading explanation...' : `Answer is ${correctLetter}. Reading explanation...`
        );
        const feedback = correct
          ? `Finalizing ${LETTERS[choiceIdx]}. Correct! ${currentQuestion.explanation}`
          : `Finalizing ${LETTERS[choiceIdx]}. Incorrect. The correct answer is ${correctLetter}, ${currentQuestion.choices[currentQuestion.correctIndex]}. ${currentQuestion.explanation}`;
        await speakText(feedback, speechRateRef.current);
      }

      if (audioModeRef.current && !audioPausedRef.current) {
        if (currentIdx < session.questions.length - 1) {
          setAudioStatus('Moving to next question...');
          autoAdvanceTimerRef.current = window.setTimeout(() => {
            setCurrentIdx((i) => Math.min(session.questions.length - 1, i + 1));
          }, 900);
        } else {
          setAudioStatus('Quiz complete! Tap Submit to see score.');
          await speakText('You have reached the end of the quiz.', speechRateRef.current);
        }
      }
    },
    [
      clearAudioTimers,
      currentIdx,
      currentQuestion,
      isMock,
      onAnswer,
      session.answers,
      session.questions.length,
    ]
  );

  // Cycle choice A <-> B <-> C <-> D and start/reset 3-second auto-finalize countdown
  const stepChoice = useCallback(
    (direction: 'up' | 'down') => {
      if (!audioMode || audioPaused) return;
      if (!isMock && isAnswered) {
        // If already answered, Volume Down advances immediately
        if (direction === 'down' && currentIdx < session.questions.length - 1) {
          clearAudioTimers();
          stopSpeech();
          setCurrentIdx((i) => Math.min(session.questions.length - 1, i + 1));
        }
        return;
      }

      clearAudioTimers();

      const nextIdx =
        focusedChoice === null
          ? direction === 'down'
            ? 0
            : 3
          : direction === 'down'
          ? (focusedChoice + 1) % 4
          : (focusedChoice + 3) % 4;

      setFocusedChoice(nextIdx);
      const letter = LETTERS[nextIdx];
      setAudioStatus(`Highlighting ${letter} — finalizing in 3s...`);
      void speakText(`Choice ${letter}. ${currentQuestion.choices[nextIdx]}`, speechRateRef.current);

      const totalMs = 3000;
      const started = Date.now();
      setCountdownMs(totalMs);

      countdownIntervalRef.current = window.setInterval(() => {
        const left = Math.max(0, totalMs - (Date.now() - started));
        setCountdownMs(left);
      }, 100);

      finalizeTimerRef.current = window.setTimeout(() => {
        void finalizeChoice(nextIdx);
      }, totalMs);
    },
    [
      audioMode,
      audioPaused,
      clearAudioTimers,
      currentIdx,
      currentQuestion.choices,
      finalizeChoice,
      focusedChoice,
      isAnswered,
      isMock,
      session.questions.length,
    ]
  );

  // Listen to Android hardware Volume Up/Down events & desktop Arrow Up/Down keys
  useEffect(() => {
    if (!audioMode) return;

    const onVolumeEvent = (ev: Event) => {
      const custom = ev as CustomEvent<{ direction?: 'up' | 'down' }>;
      const dir = custom.detail?.direction;
      if (dir === 'up' || dir === 'down') {
        stepChoice(dir);
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        stepChoice('down');
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        stepChoice('up');
      }
    };

    window.addEventListener('cse-volume-key', onVolumeEvent);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('cse-volume-key', onVolumeEvent);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [audioMode, stepChoice]);

  const handleSelect = (choiceIdx: number) => {
    if (!isMock && isAnswered) return;
    if (audioMode) {
      void finalizeChoice(choiceIdx);
    } else {
      onAnswer(currentQuestion.id, choiceIdx);
    }
  };

  const handleToggleAudioMode = () => {
    if (audioMode) {
      clearAudioTimers();
      stopSpeech();
      setFocusedChoice(null);
      setAudioMode(false);
      setAudioPaused(false);
    } else {
      setAudioMode(true);
      setAudioPaused(false);
    }
  };

  const handleTogglePause = () => {
    if (audioPaused) {
      setAudioPaused(false);
      setAudioStatus('Resumed');
      if (!isAnswered) {
        window.setTimeout(() => void readCurrentQuestion(), 120);
      }
    } else {
      clearAudioTimers();
      stopSpeech();
      setAudioPaused(true);
      setAudioStatus('Paused');
    }
  };

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speechRate);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    setSpeechRate(next);
  };

  const progressPct = ((currentIdx + 1) / session.questions.length) * 100;

  return (
    <div className="flex flex-col h-full max-w-lg mx-auto bg-[var(--bg)] text-[var(--ink)]">
      {/* Header */}
      <header className="safe-top bg-[var(--card)] border-b border-[var(--line)] px-4 py-3 flex items-center justify-between gap-1.5">
        <button
          onClick={() => setConfirmExit(true)}
          className="w-9 h-9 rounded-[11px] bg-[var(--bg)] border border-[var(--line)] flex items-center justify-center text-[var(--ink)] active:scale-95 transition shrink-0"
          aria-label="Exit quiz"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0 px-1">
          <p className="text-[11px] text-[var(--muted)] truncate">{session.title}</p>
          <p className="text-sm font-semibold text-[var(--ink)]">
            Question {currentIdx + 1} of {session.questions.length}
          </p>
        </div>

        {remainingSeconds !== null && (
          <div
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-mono font-semibold border shrink-0 ${
              remainingSeconds < 120
                ? 'bg-[#f6dede] border-[#ecc4c4] text-[#8a2a2a] animate-pulse'
                : 'bg-[var(--bar)] border-[var(--bar)] text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {formatDuration(remainingSeconds)}
          </div>
        )}

        <button
          onClick={handleToggleAudioMode}
          className={`w-9 h-9 rounded-[11px] border flex items-center justify-center transition active:scale-95 shrink-0 ${
            audioMode
              ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
              : 'bg-[var(--bg)] border-[var(--line)] text-[var(--muted)]'
          }`}
          aria-label="Toggle Audio Mode"
          title="Hands-Free Audio Mode"
        >
          <Headphones className="w-4 h-4" />
        </button>

        <button
          onClick={() => onToggleBookmark(currentQuestion.id)}
          className={`w-9 h-9 rounded-[11px] border flex items-center justify-center transition active:scale-95 shrink-0 ${
            isBookmarked
              ? 'bg-[#f6ead0] border-[#ead7ad] text-[#7a5410]'
              : 'bg-[var(--bg)] border-[var(--line)] text-[var(--muted)]'
          }`}
          aria-label="Bookmark question"
        >
          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
        </button>

        <button
          onClick={() => setShowNav(true)}
          className="w-9 h-9 rounded-[11px] bg-[var(--bg)] border border-[var(--line)] flex items-center justify-center text-[var(--ink)] active:scale-95 transition shrink-0"
          aria-label="Question navigator"
        >
          <Grid className="w-4 h-4" />
        </button>
      </header>

      {/* Progress Bar */}
      <div className="h-1.5 bg-[#e1e6e2] w-full">
        <div
          className="h-full bg-[var(--accent)] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Audio Reviewer Control Bar */}
      {audioMode && (
        <div className="bg-[var(--bar)] text-white px-4 py-3 space-y-2.5 border-b border-white/10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Headphones className="w-4 h-4 text-[#86efac] shrink-0" />
              <p className="text-xs font-medium text-[#d8f1e6] truncate">
                {audioStatus}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => void readCurrentQuestion()}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
                title="Repeat question"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleTogglePause}
                className="p-1.5 rounded-full bg-[var(--accent)] text-white"
                title={audioPaused ? 'Resume' : 'Pause'}
              >
                {audioPaused ? (
                  <Play className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Pause className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={cycleSpeed}
                className="px-2 py-1 rounded-full bg-white/10 text-[11px] font-bold text-white"
                title="Speech speed"
              >
                {speechRate}x
              </button>
              {isNativeAndroidAudio() && (
                <button
                  onClick={() => setVolumeKeysEnabled((v) => !v)}
                  className={`px-2 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1 ${
                    volumeKeysEnabled
                      ? 'bg-[#10a06d]/30 text-[#86efac]'
                      : 'bg-white/10 text-slate-300'
                  }`}
                  title="Toggle Volume Up/Down choice controls"
                >
                  {volumeKeysEnabled ? (
                    <Volume2 className="w-3 h-3" />
                  ) : (
                    <VolumeX className="w-3 h-3" />
                  )}
                  Vol
                </button>
              )}
            </div>
          </div>

          {/* 3-Second Auto-Finalize Countdown Bar */}
          {countdownMs > 0 && focusedChoice !== null && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#86efac] font-semibold">
                <span>Auto-finalizing Choice {LETTERS[focusedChoice]}</span>
                <span>{(countdownMs / 1000).toFixed(1)}s</span>
              </div>
              <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#10a06d] transition-all duration-100"
                  style={{ width: `${(countdownMs / 3000) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Eyes-Free Stepper Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => stepChoice('up')}
              className="py-1.5 px-3 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <ChevronUp className="w-4 h-4 text-[#86efac]" />
              Prev Choice (Vol +)
            </button>
            <button
              onClick={() => stepChoice('down')}
              className="py-1.5 px-3 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <ChevronDown className="w-4 h-4 text-[#86efac]" />
              Next Choice (Vol -)
            </button>
          </div>
        </div>
      )}

      {/* Question Body */}
      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${catMeta.bgClass} ${catMeta.borderClass} ${catMeta.textClass}`}
          >
            {catMeta.name}
          </span>
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--card)] text-[var(--muted)] border border-[var(--line)]">
            {currentQuestion.subcategory}
          </span>
          <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-[#e6ebe8] text-[#44524c] ml-auto">
            {currentQuestion.difficulty}
          </span>
        </div>

        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="summo-card p-4"
        >
          <p className="text-[15px] leading-relaxed text-[var(--ink)] whitespace-pre-line font-medium">
            {currentQuestion.question}
          </p>
        </motion.div>

        {/* Choices */}
        <div className="space-y-2.5">
          {currentQuestion.choices.map((choice, idx) => {
            const isSelected = selectedAnswer === idx;
            const isFocused = focusedChoice === idx && !isAnswered;
            const isCorrectChoice = idx === currentQuestion.correctIndex;

            let cardStyle =
              'bg-[var(--card)] border-[var(--line)] text-[var(--ink)] hover:border-[#b7c5bf]';
            let badgeStyle = 'bg-[#eef1ee] text-[var(--ink)]';

            if (!isMock && isAnswered) {
              if (isCorrectChoice) {
                cardStyle = 'bg-[#d9f0e4] border-[var(--accent)] text-[#0b4b32]';
                badgeStyle = 'bg-[var(--accent)] text-white font-bold';
              } else if (isSelected && !isCorrectChoice) {
                cardStyle = 'bg-[#f6dede] border-[#e5484d] text-[#7a1e1e]';
                badgeStyle = 'bg-[#e5484d] text-white font-bold';
              } else {
                cardStyle =
                  'bg-[var(--card)]/70 border-[var(--line)] text-[var(--muted)] opacity-70';
              }
            } else if (isFocused) {
              cardStyle =
                'bg-[#dbe8f7] border-[#1f4f8a] text-[#14201c] ring-2 ring-[#1f4f8a]/30';
              badgeStyle = 'bg-[#1f4f8a] text-white font-bold';
            } else if (isSelected) {
              cardStyle = 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--ink)]';
              badgeStyle = 'bg-[var(--bar)] text-white font-bold';
            }

            return (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                className={`w-full text-left p-3.5 rounded-[16px] border shadow-xs transition flex items-start gap-3 active:scale-[0.99] ${cardStyle}`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5 ${badgeStyle}`}
                >
                  {LETTERS[idx]}
                </span>
                <span className="text-sm leading-snug flex-1 pt-0.5 font-medium">
                  {choice}
                </span>
                {!isMock && isAnswered && isCorrectChoice && (
                  <CheckCircle2 className="w-5 h-5 text-[var(--accent-strong)] shrink-0 mt-0.5" />
                )}
                {!isMock && isAnswered && isSelected && !isCorrectChoice && (
                  <XCircle className="w-5 h-5 text-[#e5484d] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Explanation (Practice / Smart / Audio Mode) */}
        {!isMock && isAnswered && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="summo-card p-4 space-y-2.5 border-l-4 border-l-[var(--accent)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  selectedAnswer === currentQuestion.correctIndex
                    ? 'text-[var(--accent-strong)]'
                    : 'text-[#d13d42]'
                }`}
              >
                {selectedAnswer === currentQuestion.correctIndex
                  ? 'Correct Answer!'
                  : `Incorrect — Answer is ${LETTERS[currentQuestion.correctIndex]}`}
              </span>
              <button
                onClick={() => {
                  clearAudioTimers();
                  stopSpeech();
                  setVolumeKeyIntercept(false);
                  onAskAi(currentQuestion, selectedAnswer);
                }}
                className="flex items-center gap-1 text-xs font-semibold text-white bg-[var(--bar)] px-3 py-1 rounded-full"
              >
                <Sparkles className="w-3 h-3 text-[#86efac]" />
                Ask AI
              </button>
            </div>
            <p className="text-xs text-[#3d4a45] leading-relaxed">
              {currentQuestion.explanation}
            </p>
          </motion.div>
        )}
      </main>

      {/* Bottom Controls */}
      <footer className="safe-bottom bg-[var(--card)] border-t border-[var(--line)] px-4 py-3 flex items-center justify-between gap-3">
        <button
          disabled={currentIdx === 0}
          onClick={() => {
            clearAudioTimers();
            stopSpeech();
            setCurrentIdx((i) => Math.max(0, i - 1));
          }}
          className="summo-btn summo-btn-ghost disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          Prev
        </button>

        {currentIdx < session.questions.length - 1 ? (
          <button
            onClick={() => {
              clearAudioTimers();
              stopSpeech();
              setCurrentIdx((i) => Math.min(session.questions.length - 1, i + 1));
            }}
            className="flex-1 summo-btn summo-btn-dark"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => {
              clearAudioTimers();
              stopSpeech();
              setVolumeKeyIntercept(false);
              onFinish();
            }}
            className="flex-1 summo-btn summo-btn-solid"
          >
            Submit ({answeredCount}/{session.questions.length})
          </button>
        )}
      </footer>

      {/* Question Navigator Modal */}
      {showNav && (
        <div className="fixed inset-0 z-50 bg-[#0c1411]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="summo-card w-full max-w-md p-5 space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-[var(--ink)]">Question Navigator</h3>
                <p className="text-xs text-[var(--muted)]">
                  Answered {answeredCount} of {session.questions.length}
                </p>
              </div>
              <button
                onClick={() => setShowNav(false)}
                className="w-8 h-8 rounded-full bg-[#eef1ee] text-[var(--ink)] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-6 gap-2 overflow-y-auto py-1">
              {session.questions.map((q, idx) => {
                const answered = session.answers[q.id] !== undefined;
                const active = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      clearAudioTimers();
                      stopSpeech();
                      setCurrentIdx(idx);
                      setShowNav(false);
                    }}
                    className={`h-10 rounded-[11px] text-xs font-bold border transition ${
                      active
                        ? 'bg-[var(--bar)] border-[var(--bar)] text-white'
                        : answered
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-strong)]'
                        : 'bg-[#eef1ee] border-[var(--line)] text-[var(--muted)]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                clearAudioTimers();
                stopSpeech();
                setVolumeKeyIntercept(false);
                setShowNav(false);
                onFinish();
              }}
              className="w-full summo-btn summo-btn-solid"
            >
              Finish & Submit Quiz
            </button>
          </div>
        </div>
      )}

      {/* Exit Confirm Modal */}
      {confirmExit && (
        <div className="fixed inset-0 z-50 bg-[#0c1411]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="summo-card w-full max-w-xs p-5 space-y-4">
            <h3 className="font-bold text-[var(--ink)] text-base">
              Leave this session?
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Your current progress in this quiz will not be saved.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmExit(false)}
                className="flex-1 summo-btn summo-btn-ghost"
              >
                Continue
              </button>
              <button
                onClick={() => {
                  clearAudioTimers();
                  stopSpeech();
                  setVolumeKeyIntercept(false);
                  onExit();
                }}
                className="flex-1 summo-btn bg-[#e5484d] text-white"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
