import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  Home,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  AiConfig,
  CategoryId,
  ChatMessage,
  ExamLevel,
  LectureLesson,
  Question,
  QuizResult,
  QuizSession,
  TabId,
} from './types';
import { CATEGORY_MAP } from './data/categories';
import { QUESTION_BANK } from './data/questions';
import {
  clearChatHistory,
  clearResults,
  loadAiConfig,
  loadBookmarks,
  loadChatHistory,
  loadExamLevel,
  loadResults,
  loadStudiedLectures,
  saveAiConfig,
  saveChatHistory,
  saveExamLevel,
  saveResult,
  toggleBookmarkStorage,
  toggleStudiedLectureStorage,
} from './services/storage';
import {
  buildSmartQuiz,
  clearSrsRecords,
  computeStrengthProfile,
  loadSrsRecords,
  recordSessionSrs,
  recordSrsAttempt,
  type SrsMap,
} from './services/srs';
import {
  buildMockExamQuestions,
  evaluateSession,
  getQuestionsForCategory,
  shuffleArray,
} from './utils/quizHelpers';
import { page, spring } from './motion';
import { HomeTab } from './components/HomeTab';
import { LecturesTab } from './components/LecturesTab';
import { PracticeTab } from './components/PracticeTab';
import { MockExamTab } from './components/MockExamTab';
import { AiAssistantTab } from './components/AiAssistantTab';
import { ProgressTab } from './components/ProgressTab';
import { QuizView } from './components/QuizView';
import { ResultView } from './components/ResultView';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [level, setLevel] = useState<ExamLevel>(() => loadExamLevel());
  const [results, setResults] = useState<QuizResult[]>(() => loadResults());
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [studiedLectures, setStudiedLectures] = useState<string[]>(() =>
    loadStudiedLectures()
  );
  const [srsRecords, setSrsRecords] = useState<SrsMap>(() => loadSrsRecords());
  const [aiConfig, setAiConfig] = useState<AiConfig>(() => loadAiConfig());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    loadChatHistory()
  );

  const [activeSession, setActiveSession] = useState<QuizSession | null>(null);
  const [completedView, setCompletedView] = useState<{
    session: QuizSession;
    result: QuizResult;
  } | null>(null);

  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);
  const [openAiSettingsFlag, setOpenAiSettingsFlag] = useState(false);

  const handleLevelChange = (newLevel: ExamLevel) => {
    setLevel(newLevel);
    saveExamLevel(newLevel);
  };

  const handleToggleBookmark = (id: string) => {
    setBookmarks(toggleBookmarkStorage(id));
  };

  const handleToggleStudiedLecture = (lessonId: string) => {
    setStudiedLectures(toggleStudiedLectureStorage(lessonId));
  };

  const handleAskAiAboutLecture = (lesson: LectureLesson) => {
    const prompt = `Teach me more about this Philippine Civil Service Exam lecture topic: "${lesson.title}" (${CATEGORY_MAP[lesson.category].name}).
Please give 2 extra worked examples and common exam traps to watch out for.`;
    setPendingAiPrompt(prompt);
    setActiveTab('ai');
  };

  const handleSaveAiConfig = (cfg: AiConfig) => {
    setAiConfig(cfg);
    saveAiConfig(cfg);
  };

  const handleUpdateChat = (msgs: ChatMessage[]) => {
    setChatMessages(msgs);
    saveChatHistory(msgs);
  };

  const handleClearChat = () => {
    setChatMessages([]);
    clearChatHistory();
  };

  const startSession = (session: QuizSession) => {
    setCompletedView(null);
    setActiveSession(session);
  };

  const handleQuickPractice = () => {
    const qs = buildMockExamQuestions(level, 10);
    startSession({
      id: `q-${Date.now()}`,
      mode: 'practice',
      level,
      title: `Quick 10 (${level === 'professional' ? 'Pro' : 'Sub-Pro'})`,
      questions: qs,
      answers: {},
      startedAt: Date.now(),
    });
  };

  const handleStartCategory = (category: CategoryId, count: number) => {
    const pool = shuffleArray(getQuestionsForCategory(level, category));
    const selected = pool.slice(0, Math.min(count, pool.length));
    startSession({
      id: `cat-${Date.now()}`,
      mode: 'practice',
      level,
      category,
      title: `${CATEGORY_MAP[category].name} Practice`,
      questions: selected,
      answers: {},
      startedAt: Date.now(),
    });
  };

  const handleStartAiQuestions = (category: CategoryId, questions: Question[]) => {
    startSession({
      id: `ai-${Date.now()}`,
      mode: 'ai_generated',
      level,
      category,
      title: `AI ${CATEGORY_MAP[category].shortName} Drill`,
      questions,
      answers: {},
      startedAt: Date.now(),
    });
  };

  const handleStartMock = (
    title: string,
    questionCount: number,
    durationMinutes: number
  ) => {
    const qs = buildMockExamQuestions(level, questionCount);
    startSession({
      id: `mock-${Date.now()}`,
      mode: 'mock',
      level,
      title,
      questions: qs,
      answers: {},
      startedAt: Date.now(),
      durationSeconds: durationMinutes * 60,
    });
  };

  const handleStartBookmarks = () => {
    const qs = QUESTION_BANK.filter((q) => bookmarks.includes(q.id));
    if (qs.length === 0) return;
    startSession({
      id: `bm-${Date.now()}`,
      mode: 'bookmarks',
      level,
      title: 'Bookmarked Items Review',
      questions: shuffleArray(qs),
      answers: {},
      startedAt: Date.now(),
    });
  };

  const strengthProfile = computeStrengthProfile(level, srsRecords);

  const handleStartSmartQuiz = (count = 15, audioMode = false) => {
    const { questions, dueIncluded, weakTopicIncluded } = buildSmartQuiz(
      level,
      srsRecords,
      count
    );
    const subtitle = audioMode
      ? 'Audio Reviewer Mode'
      : dueIncluded > 0 || weakTopicIncluded > 0
      ? `Smart Review (${dueIncluded} due • ${weakTopicIncluded} weak)`
      : 'Smart Diagnostic Quiz';
    startSession({
      id: `smart-${Date.now()}`,
      mode: 'smart',
      level,
      title: subtitle,
      questions,
      answers: {},
      startedAt: Date.now(),
      audioMode,
    });
  };

  const handleAnswer = (questionId: string, choiceIndex: number) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      if (prev.mode !== 'mock' && prev.answers[questionId] === undefined) {
        const q = prev.questions.find((item) => item.id === questionId);
        if (q) {
          setSrsRecords((curr) =>
            recordSrsAttempt(curr, questionId, choiceIndex === q.correctIndex)
          );
        }
      }
      return {
        ...prev,
        answers: { ...prev.answers, [questionId]: choiceIndex },
      };
    });
  };

  const handleFinishSession = () => {
    if (!activeSession) return;
    if (activeSession.mode === 'mock') {
      setSrsRecords((curr) =>
        recordSessionSrs(curr, activeSession.questions, activeSession.answers)
      );
    }
    const result = evaluateSession(activeSession);
    const updated = saveResult(result);
    setResults(updated);
    setCompletedView({ session: activeSession, result });
    setActiveSession(null);
  };

  const handleAskAiAboutQuestion = (question: Question, selectedIndex?: number) => {
    const prompt = `Please explain this Philippine Civil Service Exam question step-by-step and give a helpful tip so I don't miss similar items:

Question: ${question.question}
Choices:
A. ${question.choices[0]}
B. ${question.choices[1]}
C. ${question.choices[2]}
D. ${question.choices[3]}

Correct Answer: ${LETTERS[question.correctIndex]}. ${question.choices[question.correctIndex]}${
      selectedIndex !== undefined
        ? `\nMy Answer: ${LETTERS[selectedIndex]}. ${question.choices[selectedIndex]}`
        : ''
    }`;

    setActiveSession(null);
    setCompletedView(null);
    setPendingAiPrompt(prompt);
    setActiveTab('ai');
  };

  if (activeSession) {
    return (
      <QuizView
        session={activeSession}
        bookmarks={bookmarks}
        onToggleBookmark={handleToggleBookmark}
        onAnswer={handleAnswer}
        onFinish={handleFinishSession}
        onExit={() => setActiveSession(null)}
        onAskAi={handleAskAiAboutQuestion}
      />
    );
  }

  if (completedView) {
    return (
      <ResultView
        session={completedView.session}
        result={completedView.result}
        bookmarks={bookmarks}
        onToggleBookmark={handleToggleBookmark}
        onRetry={() => {
          const prev = completedView.session;
          startSession({
            ...prev,
            id: `retry-${Date.now()}`,
            questions: shuffleArray(prev.questions),
            answers: {},
            startedAt: Date.now(),
          });
        }}
        onDone={() => setCompletedView(null)}
        onAskAi={handleAskAiAboutQuestion}
      />
    );
  }

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'lectures', label: 'Learn', icon: BookMarked },
    { id: 'practice', label: 'Quiz', icon: BookOpen },
    { id: 'mock', label: 'Mock', icon: Timer },
    { id: 'ai', label: 'AI', icon: Sparkles },
    { id: 'progress', label: 'Stats', icon: BarChart3 },
  ];

  return (
    <div className="flex flex-col h-full max-w-lg mx-auto bg-[var(--bg)] text-[var(--ink)] relative">
      {/* Main Content with Summo Page Transitions */}
      <main
        className={`flex-1 min-h-0 px-4 pt-3 safe-top ${
          activeTab === 'ai'
            ? 'flex flex-col overflow-hidden pb-2'
            : 'overflow-y-auto pb-24'
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={page}
            initial="initial"
            animate="enter"
            exit="exit"
            className={activeTab === 'ai' ? 'flex flex-col flex-1 min-h-0' : ''}
          >
            {activeTab === 'home' && (
              <HomeTab
                level={level}
                onChangeLevel={handleLevelChange}
                results={results}
                bookmarkCount={bookmarks.length}
                aiConfigured={Boolean(aiConfig.apiKey.trim())}
                strengthProfile={strengthProfile}
                onNavigate={setActiveTab}
                onQuickPractice={handleQuickPractice}
                onStartSmartQuiz={() => handleStartSmartQuiz(15, false)}
                onStartAudioQuiz={() => handleStartSmartQuiz(15, true)}
                onStartBookmarks={handleStartBookmarks}
              />
            )}

            {activeTab === 'lectures' && (
              <LecturesTab
                level={level}
                studiedIds={studiedLectures}
                onToggleStudied={handleToggleStudiedLecture}
                onPracticeSubject={(cat) => handleStartCategory(cat, 10)}
                onAskAiTopic={handleAskAiAboutLecture}
              />
            )}

            {activeTab === 'practice' && (
              <PracticeTab
                level={level}
                aiConfig={aiConfig}
                strengthProfile={strengthProfile}
                onStartSmartQuiz={() => handleStartSmartQuiz(15)}
                onStartCategory={handleStartCategory}
                onStartAiQuestions={handleStartAiQuestions}
                onOpenAiSettings={() => {
                  setOpenAiSettingsFlag(true);
                  setActiveTab('ai');
                }}
              />
            )}

            {activeTab === 'mock' && (
              <MockExamTab level={level} onStartMock={handleStartMock} />
            )}

            {activeTab === 'ai' && (
              <AiAssistantTab
                config={aiConfig}
                onSaveConfig={handleSaveAiConfig}
                messages={chatMessages}
                onUpdateMessages={handleUpdateChat}
                onClearChat={handleClearChat}
                pendingPrompt={pendingAiPrompt}
                onConsumePendingPrompt={() => setPendingAiPrompt(null)}
                initialOpenSettings={openAiSettingsFlag}
                onConsumedOpenSettings={() => setOpenAiSettingsFlag(false)}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressTab
                results={results}
                bookmarks={bookmarks}
                strengthProfile={strengthProfile}
                onStartSmartQuiz={() => handleStartSmartQuiz(15)}
                onClearHistory={() => {
                  clearResults();
                  clearSrsRecords();
                  setResults([]);
                  setSrsRecords({});
                }}
                onToggleBookmark={handleToggleBookmark}
                onPracticeBookmarks={handleStartBookmarks}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Signature Summo Floating Dark Pill Navigation Bar */}
      <div
        className={`${
          activeTab === 'ai'
            ? 'px-3 pt-1 pb-2 safe-bottom bg-[var(--bg)]'
            : 'fixed bottom-0 left-0 right-0 max-w-lg mx-auto px-3 pb-3 pt-2 safe-bottom pointer-events-none z-30'
        }`}
      >
        <nav className="summo-pillbar grid grid-cols-6 pointer-events-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 rounded-full transition-colors ${
                  active ? 'text-white' : 'text-[#b7c5bf] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="summo-nav-pill"
                    transition={spring}
                    className="absolute inset-0 rounded-full bg-[var(--accent)]"
                  />
                )}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="text-[10px] font-semibold mt-0.5 relative z-10">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
