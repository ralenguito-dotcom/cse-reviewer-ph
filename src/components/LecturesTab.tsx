import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Clock,
  Headphones,
  Lightbulb,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CategoryId, ExamLevel, LectureLesson } from '../types';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import { LECTURE_LESSONS } from '../data/lectures';
import { RevealTitle } from '../ui/kit';
import { rise, spring, stagger } from '../motion';
import {
  isNativeAndroidAudio,
  setVolumeKeyIntercept,
  speakText,
  stopSpeech,
} from '../services/audioTts';

interface LecturesTabProps {
  level: ExamLevel;
  studiedIds: string[];
  onToggleStudied: (lessonId: string) => void;
  onPracticeSubject: (category: CategoryId) => void;
  onAskAiTopic: (lesson: LectureLesson) => void;
}

interface SpeechSegment {
  kind: 'intro' | 'point' | 'cheat' | 'example';
  index?: number;
  label: string;
  text: string;
}

const SPEEDS = [0.85, 1.0, 1.25, 1.5];

function buildLessonSegments(lesson: LectureLesson): SpeechSegment[] {
  const catName = CATEGORY_MAP[lesson.category].name;
  const segments: SpeechSegment[] = [
    {
      kind: 'intro',
      label: 'Introduction',
      text: `${catName} lecture. ${lesson.title}. ${lesson.summary}`,
    },
    ...lesson.keyPoints.map((pt, i) => ({
      kind: 'point' as const,
      index: i,
      label: `Key Concept ${i + 1} of ${lesson.keyPoints.length}`,
      text: `Key concept ${i + 1}. ${pt}`,
    })),
    {
      kind: 'cheat',
      label: 'Quick Cheat Sheet',
      text: `Quick cheat sheet and shortcuts. ${lesson.cheatSheet.join('. ')}`,
    },
    {
      kind: 'example',
      label: 'Worked Example',
      text: `Worked example. ${lesson.example.prompt}. Solution: ${lesson.example.solution}`,
    },
  ];
  return segments;
}

export const LecturesTab: React.FC<LecturesTabProps> = ({
  level,
  studiedIds,
  onToggleStudied,
  onPracticeSubject,
  onAskAiTopic,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all');
  const [activeLesson, setActiveLesson] = useState<LectureLesson | null>(null);

  // Hands-Free Lecture Player state
  const [handsFree, setHandsFree] = useState(false);
  const [paused, setPaused] = useState(false);
  const [segmentIdx, setSegmentIdx] = useState(0);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [autoAdvanceLesson, setAutoAdvanceLesson] = useState(true);
  const [volumeKeysEnabled, setVolumeKeysEnabled] = useState(true);

  const runIdRef = useRef(0);
  const pausedRef = useRef(paused);
  const handsFreeRef = useRef(handsFree);
  const rateRef = useRef(speechRate);
  const autoNextRef = useRef(autoAdvanceLesson);
  const studiedIdsRef = useRef(studiedIds);

  pausedRef.current = paused;
  handsFreeRef.current = handsFree;
  rateRef.current = speechRate;
  autoNextRef.current = autoAdvanceLesson;
  studiedIdsRef.current = studiedIds;

  const levelCategories = CATEGORIES.filter((c) => c.levels.includes(level));
  const levelLessons = useMemo(
    () => LECTURE_LESSONS.filter((l) => l.levels.includes(level)),
    [level]
  );
  const visibleLessons = useMemo(
    () =>
      selectedCategory === 'all'
        ? levelLessons
        : levelLessons.filter((l) => l.category === selectedCategory),
    [levelLessons, selectedCategory]
  );

  const segments = useMemo(
    () => (activeLesson ? buildLessonSegments(activeLesson) : []),
    [activeLesson]
  );

  const studiedCount = levelLessons.filter((l) => studiedIds.includes(l.id)).length;
  const progressPct =
    levelLessons.length > 0
      ? Math.round((studiedCount / levelLessons.length) * 100)
      : 0;

  const stopHandsFree = useCallback(() => {
    runIdRef.current += 1;
    stopSpeech();
    setVolumeKeyIntercept(false);
    setHandsFree(false);
    setPaused(false);
    setSegmentIdx(0);
  }, []);

  // Enable/disable native Android Volume key controls in Hands-Free Lecture Mode
  useEffect(() => {
    setVolumeKeyIntercept(handsFree && volumeKeysEnabled && !paused);
    return () => {
      setVolumeKeyIntercept(false);
    };
  }, [handsFree, volumeKeysEnabled, paused]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      stopSpeech();
      setVolumeKeyIntercept(false);
    };
  }, []);

  const jumpLesson = useCallback(
    (delta: number) => {
      if (!activeLesson || visibleLessons.length === 0) return;
      const idx = visibleLessons.findIndex((l) => l.id === activeLesson.id);
      if (idx === -1) return;
      const nextIdx = idx + delta;
      if (nextIdx >= 0 && nextIdx < visibleLessons.length) {
        runIdRef.current += 1;
        stopSpeech();
        setActiveLesson(visibleLessons[nextIdx]);
        setSegmentIdx(0);
      }
    },
    [activeLesson, visibleLessons]
  );

  // Core Hands-Free sequential playback effect
  useEffect(() => {
    if (!handsFree || paused || !activeLesson || segments.length === 0) return;

    const myRunId = ++runIdRef.current;
    const currentSeg = segments[segmentIdx];
    if (!currentSeg) return;

    const playSegment = async () => {
      await speakText(currentSeg.text, rateRef.current);
      if (runIdRef.current !== myRunId || !handsFreeRef.current || pausedRef.current) {
        return;
      }

      if (segmentIdx < segments.length - 1) {
        setSegmentIdx((s) => s + 1);
      } else {
        // Finished this lecture — auto-mark as studied if not yet marked
        if (!studiedIdsRef.current.includes(activeLesson.id)) {
          onToggleStudied(activeLesson.id);
        }

        const currentLessonPos = visibleLessons.findIndex(
          (l) => l.id === activeLesson.id
        );
        const hasNextLesson =
          autoNextRef.current &&
          currentLessonPos !== -1 &&
          currentLessonPos < visibleLessons.length - 1;

        if (hasNextLesson) {
          const nextLesson = visibleLessons[currentLessonPos + 1];
          await speakText(
            `Lecture complete. Moving to next lecture: ${nextLesson.title}.`,
            rateRef.current
          );
          if (runIdRef.current !== myRunId || !handsFreeRef.current || pausedRef.current) {
            return;
          }
          setActiveLesson(nextLesson);
          setSegmentIdx(0);
        } else {
          await speakText('All lectures in this playlist are complete.', rateRef.current);
          if (runIdRef.current === myRunId) {
            setHandsFree(false);
            setPaused(false);
          }
        }
      }
    };

    void playSegment();
  }, [activeLesson, handsFree, onToggleStudied, paused, segmentIdx, segments, visibleLessons]);

  const stepSegment = useCallback(
    (direction: 'up' | 'down') => {
      if (!handsFree || !activeLesson) return;
      runIdRef.current += 1;
      stopSpeech();
      setPaused(false);

      if (direction === 'down') {
        if (segmentIdx < segments.length - 1) {
          setSegmentIdx((s) => s + 1);
        } else {
          jumpLesson(1);
        }
      } else {
        if (segmentIdx > 0) {
          setSegmentIdx((s) => s - 1);
        } else {
          jumpLesson(-1);
        }
      }
    },
    [activeLesson, handsFree, jumpLesson, segmentIdx, segments.length]
  );

  // Listen to Volume Up/Down (Android APK) & Arrow Up/Down (Browser)
  useEffect(() => {
    if (!handsFree) return;

    const onVolumeEvent = (ev: Event) => {
      const custom = ev as CustomEvent<{ direction?: 'up' | 'down' }>;
      const dir = custom.detail?.direction;
      if (dir === 'up' || dir === 'down') {
        stepSegment(dir);
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        stepSegment('down');
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        stepSegment('up');
      } else if (ev.key === ' ') {
        ev.preventDefault();
        setPaused((p) => {
          if (!p) {
            runIdRef.current += 1;
            stopSpeech();
          }
          return !p;
        });
      }
    };

    window.addEventListener('cse-volume-key', onVolumeEvent);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('cse-volume-key', onVolumeEvent);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handsFree, stepSegment]);

  const startHandsFreePlaylist = (lesson?: LectureLesson) => {
    const target = lesson ?? visibleLessons[0];
    if (!target) return;
    runIdRef.current += 1;
    stopSpeech();
    setActiveLesson(target);
    setSegmentIdx(0);
    setPaused(false);
    setHandsFree(true);
  };

  const togglePause = () => {
    if (paused) {
      setPaused(false);
    } else {
      runIdRef.current += 1;
      stopSpeech();
      setPaused(true);
    }
  };

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speechRate) + 1) % SPEEDS.length];
    setSpeechRate(next);
    if (handsFree && !paused) {
      // Restart current segment cleanly at the new speed
      runIdRef.current += 1;
      stopSpeech();
      setPaused(true);
      window.setTimeout(() => setPaused(false), 60);
    }
  };

  // Lesson Reader View
  if (activeLesson) {
    const cat = CATEGORY_MAP[activeLesson.category];
    const isStudied = studiedIds.includes(activeLesson.id);
    const activeSeg = handsFree ? segments[segmentIdx] : null;
    const lessonPos = visibleLessons.findIndex((l) => l.id === activeLesson.id);

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4 pb-6"
      >
        {/* Reader Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => {
              stopHandsFree();
              setActiveLesson(null);
            }}
            className="summo-btn summo-btn-ghost py-2 px-3 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Lectures
          </button>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (handsFree) {
                  stopHandsFree();
                } else {
                  startHandsFreePlaylist(activeLesson);
                }
              }}
              className={`summo-btn py-2 px-3 text-xs ${
                handsFree ? 'summo-btn-dark' : 'summo-btn-ghost'
              }`}
            >
              {handsFree ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#86efac]" />
                  Stop Audio
                </>
              ) : (
                <>
                  <Headphones className="w-3.5 h-3.5 text-[var(--accent-strong)]" />
                  Hands-Free
                </>
              )}
            </button>

            <button
              onClick={() => onToggleStudied(activeLesson.id)}
              className={`summo-btn py-2 px-3 text-xs ${
                isStudied ? 'summo-btn-solid' : 'summo-btn-ghost'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isStudied ? 'Studied' : 'Studied?'}
            </button>
          </div>
        </div>

        {/* Hands-Free Audio Lecture Player Bar */}
        {handsFree && (
          <div className="rounded-[18px] bg-[var(--bar)] text-white p-4 space-y-3 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider font-bold text-[#86efac]">
                  Hands-Free Lecture {lessonPos + 1}/{visibleLessons.length}
                </p>
                <p className="text-xs font-semibold text-white truncate">
                  {paused ? 'Paused' : activeSeg?.label ?? 'Playing...'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={cycleSpeed}
                  className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-white"
                  title="Speech speed"
                >
                  {speechRate}x
                </button>
                <button
                  onClick={() => setAutoAdvanceLesson((v) => !v)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                    autoAdvanceLesson
                      ? 'bg-[#10a06d]/35 text-[#86efac]'
                      : 'bg-white/10 text-slate-300'
                  }`}
                  title="Auto-play next lecture"
                >
                  Auto-Next {autoAdvanceLesson ? 'ON' : 'OFF'}
                </button>
                {isNativeAndroidAudio() && (
                  <button
                    onClick={() => setVolumeKeysEnabled((v) => !v)}
                    className={`p-1.5 rounded-full ${
                      volumeKeysEnabled
                        ? 'bg-[#10a06d]/35 text-[#86efac]'
                        : 'bg-white/10 text-slate-300'
                    }`}
                    title="Volume keys skip sections"
                  >
                    {volumeKeysEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Segment Progress Dots */}
            <div className="flex gap-1">
              {segments.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    runIdRef.current += 1;
                    stopSpeech();
                    setPaused(false);
                    setSegmentIdx(idx);
                  }}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    idx === segmentIdx
                      ? 'bg-[#10a06d]'
                      : idx < segmentIdx
                      ? 'bg-[#86efac]/50'
                      : 'bg-white/15'
                  }`}
                  aria-label={`Jump to section ${idx + 1}`}
                />
              ))}
            </div>

            {/* Transport Controls */}
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => stepSegment('up')}
                className="flex-1 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 transition"
              >
                <SkipBack className="w-3.5 h-3.5 text-[#86efac]" />
                Prev (Vol +)
              </button>

              <button
                onClick={togglePause}
                className="w-11 h-11 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0 active:scale-95 transition shadow"
                aria-label={paused ? 'Resume' : 'Pause'}
              >
                {paused ? (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                ) : (
                  <Pause className="w-5 h-5" />
                )}
              </button>

              <button
                onClick={() => stepSegment('down')}
                className="flex-1 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 transition"
              >
                Next (Vol -)
                <SkipForward className="w-3.5 h-3.5 text-[#86efac]" />
              </button>
            </div>
          </div>
        )}

        {/* Lesson Header Card */}
        <div
          className={`summo-card p-4 space-y-2.5 transition ${
            activeSeg?.kind === 'intro' ? 'ring-2 ring-[var(--accent)]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${cat.bgClass} ${cat.borderClass} ${cat.textClass}`}
            >
              {cat.name}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--muted)]">
              <Clock className="w-3 h-3" />
              {activeLesson.readMinutes} min read
            </span>
          </div>
          <h1 className="text-xl font-bold text-[var(--ink)] leading-snug">
            {activeLesson.title}
          </h1>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            {activeLesson.summary}
          </p>
        </div>

        {/* Key Concepts */}
        <div className="summo-card p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            Key Concepts & Rules
          </h2>
          <ul className="space-y-2.5">
            {activeLesson.keyPoints.map((pt, idx) => {
              const speakingThis =
                activeSeg?.kind === 'point' && activeSeg.index === idx;
              return (
                <li
                  key={idx}
                  onClick={() => {
                    if (handsFree) {
                      runIdRef.current += 1;
                      stopSpeech();
                      setPaused(false);
                      setSegmentIdx(idx + 1);
                    }
                  }}
                  className={`flex items-start gap-2.5 text-[13px] text-[var(--ink)] leading-relaxed rounded-[12px] p-1.5 -mx-1.5 transition ${
                    speakingThis
                      ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                      : ''
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{pt}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Quick Cheat Sheet / Formulas */}
        <div
          className={`summo-card t-green p-4 space-y-2.5 transition ${
            activeSeg?.kind === 'cheat' ? 'ring-2 ring-[var(--accent)]' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0b6b48]">
            <Lightbulb className="w-4 h-4" />
            Quick Cheat Sheet & Shortcuts
          </div>
          <div className="space-y-1.5">
            {activeLesson.cheatSheet.map((item, idx) => (
              <p
                key={idx}
                className="text-xs font-medium text-[#14201c] bg-white/70 rounded-[10px] px-3 py-2 leading-relaxed"
              >
                {item}
              </p>
            ))}
          </div>
        </div>

        {/* Worked Example */}
        <div
          className={`summo-card p-4 space-y-2 border-l-4 border-l-[var(--bar)] transition ${
            activeSeg?.kind === 'example' ? 'ring-2 ring-[var(--accent)]' : ''
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
            Worked Example
          </p>
          <p className="text-xs font-semibold text-[var(--ink)] leading-relaxed">
            {activeLesson.example.prompt}
          </p>
          <p className="text-xs text-[#2f453c] bg-[#f1f4f2] rounded-[10px] p-2.5 leading-relaxed">
            <span className="font-bold text-[var(--accent-strong)]">Solution: </span>
            {activeLesson.example.solution}
          </p>
        </div>

        {/* Bottom Actions */}
        <div className="flex gap-2">
          <button
            onClick={() => {
              stopHandsFree();
              onPracticeSubject(activeLesson.category);
            }}
            className="flex-1 summo-btn summo-btn-solid"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Practice {cat.shortName}
          </button>
          <button
            onClick={() => {
              stopHandsFree();
              onAskAiTopic(activeLesson);
            }}
            className="summo-btn summo-btn-dark"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#86efac]" />
            Ask AI
          </button>
        </div>
      </motion.div>
    );
  }

  // Lecture Index View
  return (
    <motion.div
      variants={stagger}
      initial="initial"
      animate="enter"
      className="space-y-4 pb-4"
    >
      <div>
        <RevealTitle text="Concept Lectures" />
        <p className="text-xs text-[var(--muted)] mt-1">
          Study rules, shortcuts & cheat sheets first •{' '}
          <span className="font-semibold text-[var(--accent-strong)]">
            {level === 'professional' ? 'Professional' : 'Sub-Professional'}
          </span>
        </p>
      </div>

      {/* Hands-Free Audio Lectures Playlist Banner */}
      <motion.button
        variants={rise}
        onClick={() => startHandsFreePlaylist()}
        className="w-full rounded-[18px] bg-[var(--bar)] text-white p-4 flex items-center gap-3.5 text-left shadow-md active:scale-[0.99] transition"
      >
        <div className="w-11 h-11 rounded-2xl bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
          <Headphones className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm font-bold text-white">Hands-Free Audio Lectures</h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/15 text-[#86efac]">
              {visibleLessons.length} lessons
            </span>
          </div>
          <p className="text-xs text-[#b7c5bf] mt-0.5 leading-snug">
            Auto-plays lessons hands-free with live highlighting & Volume key skip.
          </p>
        </div>
        <Play className="w-4 h-4 text-[#86efac] fill-current shrink-0" />
      </motion.button>

      {/* Study Progress Card */}
      <motion.div variants={rise} className="summo-card p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--ink)] flex items-center gap-1.5">
            <BookMarked className="w-4 h-4 text-[var(--accent)]" />
            Study Progress
          </span>
          <span className="font-bold text-[var(--accent-strong)]">
            {studiedCount}/{levelLessons.length} studied ({progressPct}%)
          </span>
        </div>
        <div className="h-2 bg-[#e6ebe8] rounded-full overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </motion.div>

      {/* Filter Chips */}
      <motion.div variants={rise} className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'All' },
            ...levelCategories.map((c) => ({ id: c.id, label: c.shortName })),
          ] as Array<{ id: 'all' | CategoryId; label: string }>
        ).map((chip) => {
          const active = selectedCategory === chip.id;
          return (
            <button
              key={chip.id}
              onClick={() => setSelectedCategory(chip.id)}
              className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                active
                  ? 'text-white'
                  : 'text-[var(--muted)] bg-[var(--card)] border border-[var(--line)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="lecture-filter-pill"
                  transition={spring}
                  className="absolute inset-0 rounded-full bg-[var(--bar)]"
                />
              )}
              <span className="relative z-10">{chip.label}</span>
            </button>
          );
        })}
      </motion.div>

      {/* Lesson List */}
      <div className="space-y-2.5">
        {visibleLessons.map((lesson) => {
          const cat = CATEGORY_MAP[lesson.category];
          const studied = studiedIds.includes(lesson.id);

          return (
            <motion.button
              variants={rise}
              key={lesson.id}
              onClick={() => {
                stopHandsFree();
                setActiveLesson(lesson);
              }}
              className="w-full summo-card p-4 text-left flex items-center gap-3 active:scale-[0.99] transition hover:border-[var(--accent)]"
            >
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full border ${cat.bgClass} ${cat.borderClass} ${cat.textClass}`}
                  >
                    {cat.shortName}
                  </span>
                  <span className="text-[11px] text-[var(--muted)] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {lesson.readMinutes} min
                  </span>
                  {studied && (
                    <span className="text-[10.5px] font-semibold text-[var(--accent-strong)] inline-flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" />
                      Studied
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-[var(--ink)] leading-snug">
                  {lesson.title}
                </h3>
                <p className="text-xs text-[var(--muted)] line-clamp-2">
                  {lesson.summary}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
};
