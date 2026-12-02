import React from 'react';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Clock, Flame, Play, Trophy } from 'lucide-react';
import { ExamLevel } from '../types';
import { getQuestionsForLevel } from '../utils/quizHelpers';
import { RevealTitle } from '../ui/kit';
import { rise, stagger } from '../motion';

interface MockExamTabProps {
  level: ExamLevel;
  onStartMock: (title: string, questionCount: number, durationMinutes: number) => void;
}

export const MockExamTab: React.FC<MockExamTabProps> = ({ level, onStartMock }) => {
  const maxBank = getQuestionsForLevel(level).length;
  const fullExamCount = level === 'professional' ? Math.min(170, maxBank) : Math.min(165, maxBank);
  const fullExamMins = level === 'professional' ? 190 : 160;

  const presets = [
    {
      title: 'Quick Drill Mock',
      subtitle: 'Fast warm-up across all exam coverage areas',
      items: Math.min(25, maxBank),
      minutes: 25,
      badge: 'Sprint',
      tone: 't-blue',
      iconColor: 'text-[#1f4f8a]',
      icon: Clock,
    },
    {
      title: 'Standard CSE Mock',
      subtitle: 'Balanced 60-item timed simulation to test pacing & accuracy',
      items: Math.min(60, maxBank),
      minutes: 60,
      badge: 'Recommended',
      tone: 't-green',
      iconColor: 'text-[#0b6b48]',
      icon: Flame,
    },
    {
      title:
        level === 'professional'
          ? 'Full CSE-PPT Professional'
          : 'Full CSE-PPT Sub-Professional',
      subtitle:
        level === 'professional'
          ? 'Official 170-item length & 3h 10m timer simulation'
          : 'Official 165-item length & 2h 40m timer simulation',
      items: fullExamCount,
      minutes: fullExamMins,
      badge: 'Official Length',
      tone: 't-amber',
      iconColor: 'text-[#7a5410]',
      icon: Trophy,
    },
  ];

  return (
    <motion.div
      variants={stagger}
      initial="initial"
      animate="enter"
      className="space-y-4 pb-4"
    >
      <div>
        <RevealTitle text="Timed Mock Exam" />
        <p className="text-xs text-[var(--muted)] mt-1">
          Real CSC exam pacing •{' '}
          <span className="font-semibold text-[var(--accent-strong)]">
            {level === 'professional' ? 'Professional' : 'Sub-Professional'} ({maxBank} items ready)
          </span>
        </p>
      </div>

      {/* Rules Card */}
      <motion.div variants={rise} className="summo-card p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
          <AlertCircle className="w-4 h-4 text-[#a16207]" />
          Mock Exam Rules
        </div>
        <ul className="space-y-1.5 text-xs text-[var(--muted)]">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
            <span>Answers and explanations stay hidden until you submit.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
            <span>Jump freely between questions with the Navigator grid.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
            <span>Passing mark is 80.00%, matching the official CSC standard.</span>
          </li>
        </ul>
      </motion.div>

      {/* Presets */}
      <div className="space-y-3">
        {presets.map((p) => {
          const Icon = p.icon;
          return (
            <motion.div
              variants={rise}
              key={p.title}
              className={`summo-card ${p.tone} p-4 space-y-3`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full bg-white/80 flex items-center justify-center ${p.iconColor}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--muted)]">
                      {p.badge}
                    </span>
                    <h2 className="text-base font-semibold text-[var(--ink)]">
                      {p.title}
                    </h2>
                  </div>
                </div>
                <div className="text-right text-xs shrink-0">
                  <p className="font-bold text-[var(--ink)]">{p.items} items</p>
                  <p className="text-[var(--muted)]">{p.minutes} mins</p>
                </div>
              </div>

              <p className="text-xs text-[#3d4a45]">{p.subtitle}</p>

              <button
                onClick={() => onStartMock(p.title, p.items, p.minutes)}
                className="w-full summo-btn summo-btn-dark"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Start {p.title}
              </button>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};
