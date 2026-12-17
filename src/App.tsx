import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Box,
  HelpCircle,
  Home,
  KeyRound,
  LogOut,
  Maximize2,
  Plus,
  Search,
  Settings,
  Sparkles,
  Download,
  X,
} from 'lucide-react';
import { INITIAL_LESSONS, INITIAL_SESSIONS, WEEK_DAYS } from './data/curriculum';
import { CalendarSession, LessonModule } from './types';
import { AIAssistantCard } from './components/AIAssistantCard';
import { LessonModal } from './components/LessonModal';
import { generateCustomModuleWithGoogle, LearnFlowProvider } from './utils/googleAi';

const LIVE_KEY = 'learnflow_live_workspace_v1';
const SETTINGS_KEY = 'learnflow_ai_settings_v1';

export default function App() {
  const [dataMode, setDataMode] = useState<'demo' | 'live'>('demo');
  const [activeNav, setActiveNav] = useState<'overview' | 'modules' | 'settings'>('overview');
  const [selectedDay, setSelectedDay] = useState('Tu');
  const [search, setSearch] = useState('');

  // Demo state
  const [demoLessons, setDemoLessons] = useState<LessonModule[]>(INITIAL_LESSONS);
  const [demoSessions, setDemoSessions] = useState<CalendarSession[]>(INITIAL_SESSIONS);
  const [demoPoints, setDemoPoints] = useState(836);
  const [demoWeekly, setDemoWeekly] = useState(240);
  const [demoCompleted, setDemoCompleted] = useState(62);
  const [demoWeak, setDemoWeak] = useState<string[]>(['Bias-Variance', 'ResNets']);

  // Live workspace state (persisted)
  const [liveState, setLiveState] = useState<{
    lessons: LessonModule[];
    sessions: CalendarSession[];
    points: number;
    weeklyGain: number;
    completed: number;
    weak: string[];
  }>(() => {
    try {
      const saved = localStorage.getItem(LIVE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      lessons: [],
      sessions: [],
      points: 0,
      weeklyGain: 0,
      completed: 0,
      weak: [],
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(LIVE_KEY, JSON.stringify(liveState));
    } catch {
      // ignore
    }
  }, [liveState]);

  // AI provider settings
  const [googleApiKey, setGoogleApiKey] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}').googleApiKey || '';
    } catch {
      return '';
    }
  });
  const [kaggleUrl, setKaggleUrl] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}').kaggleUrl || '';
    } catch {
      return '';
    }
  });
  const [provider, setProvider] = useState<LearnFlowProvider>(() => {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}').provider || 'auto';
    } catch {
      return 'auto';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ googleApiKey, kaggleUrl, provider })
      );
    } catch {
      // ignore
    }
  }, [googleApiKey, kaggleUrl, provider]);

  const [activeLesson, setActiveLesson] = useState<LessonModule | null>(null);
  const [showAddSession, setShowAddSession] = useState(false);
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newTopicPrompt, setNewTopicPrompt] = useState('');
  const [creatingModule, setCreatingModule] = useState(false);
  const [moduleError, setModuleError] = useState<string | null>(null);

  const lessons = dataMode === 'demo' ? demoLessons : liveState.lessons;
  const sessions = dataMode === 'demo' ? demoSessions : liveState.sessions;
  const points = dataMode === 'demo' ? demoPoints : liveState.points;
  const weeklyGain = dataMode === 'demo' ? demoWeekly : liveState.weeklyGain;
  const completedLessons = dataMode === 'demo' ? demoCompleted : liveState.completed;
  const totalLessons = dataMode === 'demo' ? 105 : Math.max(lessons.length * 5, 10);
  const weakConcepts = dataMode === 'demo' ? demoWeak : liveState.weak;

  const masteryPct = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (masteryPct / 100) * ringCircumference;

  const daySessions = useMemo(
    () => sessions.filter((s) => s.dayKey === selectedDay),
    [sessions, selectedDay]
  );

  const filteredLessons = useMemo(() => {
    if (!search.trim()) return lessons;
    const q = search.toLowerCase();
    return lessons.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.subtitle.toLowerCase().includes(q)
    );
  }, [lessons, search]);

  const handleCompleteDrill = (
    lessonId: string,
    earnedPoints: number,
    newProgress: number,
    newWeak: string[]
  ) => {
    if (dataMode === 'demo') {
      setDemoPoints((p) => Math.min(1500, p + earnedPoints));
      setDemoWeekly((g) => g + earnedPoints);
      setDemoCompleted((c) => Math.min(105, c + 1));
      setDemoWeak(newWeak.length ? newWeak : ['Mastery Confirmed']);
      setDemoLessons((prev) =>
        prev.map((l) =>
          l.id === lessonId
            ? { ...l, progress: newProgress, lastStudied: 'Just now' }
            : l
        )
      );
    } else {
      setLiveState((prev) => ({
        ...prev,
        points: Math.min(1500, prev.points + earnedPoints),
        weeklyGain: prev.weeklyGain + earnedPoints,
        completed: Math.min(totalLessons, prev.completed + 1),
        weak: newWeak.length ? newWeak : ['Mastery Confirmed'],
        lessons: prev.lessons.map((l) =>
          l.id === lessonId
            ? { ...l, progress: newProgress, lastStudied: 'Just now' }
            : l
        ),
      }));
    }
  };

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionTitle.trim()) return;
    const newSes: CalendarSession = {
      id: `ses-${Date.now()}`,
      dayKey: selectedDay,
      timeRange: '14:00 - 15:00',
      topOffsetPct: 38,
      title: newSessionTitle.trim(),
      topicId: lessons[0]?.id || '',
      participants: ['DM', 'AI'],
    };
    if (dataMode === 'demo') setDemoSessions((prev) => [...prev, newSes]);
    else setLiveState((prev) => ({ ...prev, sessions: [...prev.sessions, newSes] }));
    setNewSessionTitle('');
    setShowAddSession(false);
  };

  const handleGenerateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    const topic = newTopicPrompt.trim();
    if (!topic || creatingModule) return;
    setCreatingModule(true);
    setModuleError(null);

    let created: LessonModule;
    try {
      if (googleApiKey.trim()) {
        created = await generateCustomModuleWithGoogle(googleApiKey, topic);
      } else {
        created = {
          id: `custom-${Date.now()}`,
          title: topic,
          subtitle: 'Custom Adaptive Study Module',
          progress: 0,
          lastStudied: 'Just created',
          mentorNote: 'Tip: Add a Google Gemini API key in Settings to auto-generate deep quizzes for any topic.',
          durationMins: 15,
          sm2IntervalDays: 1,
          contentMarkdown: [
            `Foundational overview of ${topic}: define the core problem, inputs, outputs, and failure modes.`,
            `Practice recalling ${topic} concepts under spaced repetition intervals.`,
          ],
          codeExample: `# Practice drill for ${topic}\ndef verify_concept(understood: bool) -> str:\n    return "Ready for quiz" if understood else "Review notes"`,
          questions: [
            {
              id: `cq-${Date.now()}-1`,
              difficulty: 'Foundational',
              conceptTag: topic,
              prompt: `What is the primary goal when mastering ${topic}?`,
              options: [
                'Applying core principles accurately to unseen scenarios',
                'Memorizing syntax without testing edge cases',
                'Skipping diagnostic feedback',
                'Ignoring conceptual tradeoffs',
              ],
              correctIndex: 0,
              explanation: `True mastery of ${topic} means transferring principles to new problems.`,
            },
          ],
        };
      }

      if (dataMode === 'demo') setDemoLessons((prev) => [created, ...prev]);
      else setLiveState((prev) => ({ ...prev, lessons: [created, ...prev.lessons] }));
      setNewTopicPrompt('');
      setActiveLesson(created);
    } catch (err) {
      setModuleError(err instanceof Error ? err.message : 'Failed to create module');
    } finally {
      setCreatingModule(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0612] text-[#F3EEFF] flex">
      {/* Left Icon Rail */}
      <aside className="w-16 sm:w-20 shrink-0 bg-[#0E0819] border-r border-violet-400/10 flex flex-col items-center justify-between py-6">
        <div className="flex flex-col items-center gap-8">
          <div className="flex items-center gap-0.5 h-8" title="LearnFlow AI">
            {[12, 22, 28, 18, 26, 14].map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-full bg-gradient-to-t from-violet-500 to-violet-200"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>

          <nav className="flex flex-col items-center gap-4">
            <button
              onClick={() => setActiveNav('overview')}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                activeNav === 'overview'
                  ? 'bg-gradient-to-br from-violet-300 to-violet-500 text-[#120C21] shadow-[0_0_20px_rgba(167,139,250,0.45)]'
                  : 'text-violet-300/60 hover:text-[#F3EEFF] hover:bg-violet-500/15'
              }`}
              title="Overview"
            >
              <Home className="w-5 h-5" />
            </button>

            <button
              onClick={() => setActiveNav('modules')}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                activeNav === 'modules'
                  ? 'bg-gradient-to-br from-violet-300 to-violet-500 text-[#120C21] shadow-[0_0_20px_rgba(167,139,250,0.45)]'
                  : 'text-violet-300/60 hover:text-[#F3EEFF] hover:bg-violet-500/15'
              }`}
              title="Curriculum & AI Generator"
            >
              <Box className="w-5 h-5" />
            </button>

            <button
              onClick={() => setActiveNav('settings')}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                activeNav === 'settings'
                  ? 'bg-gradient-to-br from-violet-300 to-violet-500 text-[#120C21] shadow-[0_0_20px_rgba(167,139,250,0.45)]'
                  : 'text-violet-300/60 hover:text-[#F3EEFF] hover:bg-violet-500/15'
              }`}
              title="Google API & Kaggle Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            onClick={() => lessons[0] && setActiveLesson(lessons[0])}
            className="w-10 h-10 rounded-full border border-violet-400/20 text-violet-300/70 hover:text-[#F3EEFF] flex items-center justify-center"
            title="Start Diagnostic Quiz"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (dataMode === 'demo') {
                setDemoPoints(836);
                setDemoCompleted(62);
                setDemoLessons(INITIAL_LESSONS);
              } else {
                setLiveState({
                  lessons: [],
                  sessions: [],
                  points: 0,
                  weeklyGain: 0,
                  completed: 0,
                  weak: [],
                });
              }
            }}
            className="w-10 h-10 rounded-full border border-violet-400/20 text-violet-300/70 hover:text-[#F3EEFF] flex items-center justify-center"
            title="Reset Active Mode"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 min-w-0 flex flex-col p-5 sm:p-7 gap-6 max-w-[1440px] mx-auto">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F3EEFF]">
              {activeNav === 'overview'
                ? 'Overview'
                : activeNav === 'modules'
                ? 'Adaptive Curriculum'
                : 'Google API & Kaggle Settings'}
            </h1>

            {/* Demo Data vs Live Study Toggle */}
            <div className="inline-flex items-center p-1 rounded-full bg-[#160F26] border border-violet-400/20">
              <button
                onClick={() => setDataMode('demo')}
                className={`px-3.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  dataMode === 'demo'
                    ? 'bg-violet-400/25 text-violet-100'
                    : 'text-violet-300/60 hover:text-white'
                }`}
              >
                Demo Data
              </button>
              <button
                onClick={() => setDataMode('live')}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  dataMode === 'live'
                    ? 'bg-white text-[#120C21]'
                    : 'text-violet-300/60 hover:text-white'
                }`}
              >
                Live Study
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#160F26] border border-violet-400/15">
              <Search className="w-4 h-4 text-violet-300/60" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Start searching here..."
                className="bg-transparent text-xs text-[#F3EEFF] placeholder:text-violet-300/40 outline-none w-32 sm:w-48"
              />
            </div>

            <button
              onClick={() => setActiveNav('settings')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1D1333] border border-violet-400/20 text-xs text-violet-200 hover:bg-[#281A47]"
            >
              <KeyRound className="w-3.5 h-3.5 text-violet-300" />
              <span>{googleApiKey.trim() ? 'Gemini Ready' : 'Google API'}</span>
            </button>

            <button className="relative w-10 h-10 rounded-full bg-[#24193E] border border-violet-400/20 flex items-center justify-center text-violet-200">
              <Bell className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-violet-500 text-[10px] font-bold flex items-center justify-center">
                {dataMode === 'demo' ? 5 : lessons.length}
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-2.5 pl-1 pr-2">
              <div className="text-right">
                <div className="text-xs font-semibold text-[#F3EEFF]">Divesh M.</div>
                <div className="text-[11px] text-violet-300/60">
                  {dataMode === 'demo' ? 'AI Course' : 'Live Study'}
                </div>
              </div>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-200 to-violet-400 text-[#120C21] font-bold text-xs flex items-center justify-center">
                DM
              </div>
            </div>

            <button
              onClick={() => setShowAddSession(true)}
              className="w-10 h-10 rounded-full bg-[#1D1333] hover:bg-[#2B1D4A] border border-violet-400/25 flex items-center justify-center text-violet-200 transition-colors"
              title="Schedule Study Session"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </header>

        {activeNav === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Column 1: Calendar Timeline */}
            <section className="lg:col-span-4 rounded-3xl bg-[#130D22] border border-violet-400/15 p-5 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#F3EEFF]">
                    Calendar ({daySessions.length})
                  </h2>
                  <button
                    onClick={() => setShowAddSession(true)}
                    className="p-1.5 rounded-lg text-violet-300/70 hover:text-[#F3EEFF] hover:bg-violet-500/15"
                    title="Add study block"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {WEEK_DAYS.map((d) => {
                    const active = selectedDay === d.key;
                    return (
                      <button
                        key={d.key}
                        onClick={() => setSelectedDay(d.key)}
                        className={`py-2.5 rounded-2xl flex flex-col items-center gap-0.5 text-xs transition-all ${
                          active
                            ? 'bg-white text-[#120C21] font-bold shadow-lg'
                            : 'bg-[#1B1330] text-violet-200/75 hover:bg-[#24193E]'
                        }`}
                      >
                        <span className="text-[11px]">{d.label}</span>
                        <span className="font-mono text-xs">{d.date}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative mt-6 h-[400px] flex flex-col justify-between">
                {['12:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map((hr) => (
                  <div key={hr} className="flex items-center gap-3">
                    <span className="text-[11px] font-mono text-violet-300/50 w-10">
                      {hr}
                    </span>
                    <div className="flex-1 border-b border-dashed border-violet-400/15" />
                  </div>
                ))}

                <div
                  className="absolute left-0 right-0 flex items-center gap-2 pointer-events-none"
                  style={{ top: '57%' }}
                >
                  <span className="px-2 py-0.5 rounded-full bg-violet-400/30 border border-violet-300/40 text-[10px] font-mono text-[#F3EEFF]">
                    15:30
                  </span>
                  <div className="flex-1 h-[1.5px] bg-gradient-to-r from-violet-400 to-transparent" />
                </div>

                {daySessions.map((ses) => {
                  const targetLesson =
                    lessons.find((l) => l.id === ses.topicId) || lessons[0];
                  return (
                    <div
                      key={ses.id}
                      style={{ top: `${ses.topOffsetPct}%` }}
                      className="absolute left-12 right-0 rounded-2xl bg-[#1D1533]/95 backdrop-blur-md border border-violet-400/25 p-3.5 shadow-xl space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-violet-200/80">
                        <span>{ses.timeRange}</span>
                        <div className="flex -space-x-1.5">
                          {ses.participants.map((p) => (
                            <span
                              key={p}
                              className="w-5 h-5 rounded-full bg-violet-400 text-[#120C21] text-[9px] font-bold flex items-center justify-center border border-[#1D1533]"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-end justify-between gap-2">
                        <p className="text-xs font-medium text-[#F3EEFF] leading-snug line-clamp-2">
                          {ses.title}
                        </p>
                        {targetLesson && (
                          <button
                            onClick={() => setActiveLesson(targetLesson)}
                            className="shrink-0 px-4 py-1.5 rounded-full bg-white hover:bg-violet-100 text-[#120C21] text-[11px] font-bold transition-colors"
                          >
                            Join
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Column 2: Metrics, Progress Ring, Last Lesson */}
            <section className="lg:col-span-4 flex flex-col gap-5">
              <div
                className="rounded-3xl p-5 border border-violet-400/20 grid grid-cols-2 divide-x divide-violet-300/15"
                style={{
                  background: 'linear-gradient(135deg, #2B184B 0%, #170F29 100%)',
                }}
              >
                <div className="pr-4 text-center">
                  <div className="text-2xl font-bold text-[#F3EEFF] font-mono">
                    {points}/1500
                  </div>
                  <div className="text-xs text-violet-200/80 mt-0.5">Points</div>
                  <div className="text-[11px] text-emerald-400 mt-1 font-mono">
                    ↑ {weeklyGain} this week
                  </div>
                </div>
                <div className="pl-4 text-center">
                  <div className="text-2xl font-bold text-[#F3EEFF] font-mono">
                    {dataMode === 'demo' ? '8.4' : (completedLessons * 0.4).toFixed(1)}
                  </div>
                  <div className="text-xs text-violet-200/80 mt-0.5">Hours</div>
                  <div className="text-[11px] text-violet-300/80 mt-1 font-mono">
                    SM-2 Retention: {dataMode === 'demo' ? '92%' : 'Live'}
                  </div>
                </div>
              </div>

              <div
                className="rounded-3xl p-5 border border-violet-400/20 flex items-center justify-between"
                style={{
                  background: 'linear-gradient(135deg, #251542 0%, #140D24 100%)',
                }}
              >
                <div className="pl-2">
                  <div className="text-2xl font-bold text-[#F3EEFF] font-mono">
                    {completedLessons}/{totalLessons}
                  </div>
                  <div className="text-xs text-violet-200/80 mt-0.5">Lessons</div>
                </div>

                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg width="96" height="96" className="-rotate-90">
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="transparent"
                      stroke="rgba(167, 139, 250, 0.2)"
                      strokeWidth="9"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="transparent"
                      stroke="#DDD6FE"
                      strokeWidth="9"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      strokeLinecap="round"
                      className="transition-all duration-500"
                    />
                  </svg>
                  <span className="absolute text-base font-bold text-[#F3EEFF]">
                    {masteryPct}%
                  </span>
                </div>
              </div>

              <div className="flex-1 rounded-3xl bg-[#130D22] border border-violet-400/15 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#F3EEFF]">Last lesson</h2>
                  <button
                    onClick={() => setActiveNav('modules')}
                    className="text-xs text-violet-300 hover:underline"
                  >
                    + New Topic
                  </button>
                </div>

                {filteredLessons.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-[#1A1230] border border-dashed border-violet-400/25 text-center space-y-3">
                    <p className="text-xs text-violet-200/75">
                      Live Study workspace is clean! Generate a custom lesson & adaptive quiz on any topic.
                    </p>
                    <button
                      onClick={() => setActiveNav('modules')}
                      className="px-4 py-2 rounded-full bg-white text-[#120C21] text-xs font-bold"
                    >
                      Create Study Module
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredLessons.slice(0, 2).map((lesson) => (
                      <div
                        key={lesson.id}
                        className="rounded-2xl p-4 border border-violet-400/20 space-y-3"
                        style={{
                          background:
                            'linear-gradient(135deg, rgba(88, 48, 148, 0.45) 0%, rgba(32, 20, 62, 0.65) 100%)',
                        }}
                      >
                        <div className="text-sm font-semibold text-[#F3EEFF]">
                          {lesson.title}
                        </div>
                        <div className="text-[11px] text-violet-200/80">
                          {lesson.mentorNote}
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[#120C21] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-violet-200 transition-all duration-300"
                              style={{ width: `${lesson.progress}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-mono text-violet-200">
                            {lesson.progress}%
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-violet-300/70">
                            {lesson.lastStudied}
                          </span>
                          <button
                            onClick={() => setActiveLesson(lesson)}
                            className="px-4 py-1.5 rounded-full bg-white hover:bg-violet-100 text-[#120C21] text-xs font-bold transition-colors"
                          >
                            Continue
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Column 3: Welcome + AI Assistant Orb */}
            <section className="lg:col-span-4 flex flex-col gap-5">
              <div className="rounded-3xl bg-[#130D22] border border-violet-400/15 p-5 flex items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <h2 className="text-xl font-bold text-[#F3EEFF]">Hi, Divesh!</h2>
                  <p className="text-xs text-violet-200/75">
                    Ready to make progress today?
                  </p>
                  <div className="pt-2 flex flex-wrap gap-1.5">
                    {weakConcepts.map((wc) => (
                      <span
                        key={wc}
                        className="px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-400/25 text-[10px] font-mono text-violet-200"
                      >
                        Focus: {wc}
                      </span>
                    ))}
                  </div>
                </div>

                <svg width="86" height="86" viewBox="0 0 96 96" className="shrink-0">
                  <circle cx="48" cy="50" r="34" fill="#3B2168" />
                  <circle cx="48" cy="46" r="24" fill="#FDE2C8" />
                  <path d="M22 38C24 20 72 20 74 38Z" fill="#7C90B8" />
                  <rect x="24" y="34" width="48" height="8" rx="4" fill="#9BB1D6" />
                  <circle cx="40" cy="46" r="3" fill="#1F1633" />
                  <circle cx="56" cy="46" r="3" fill="#1F1633" />
                  <path
                    d="M41 56C44 61 52 61 55 56"
                    stroke="#C26D5E"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              </div>

              <div className="flex-1">
                <AIAssistantCard
                  kaggleUrl={kaggleUrl}
                  googleApiKey={googleApiKey}
                  provider={provider}
                  weakConcepts={weakConcepts}
                  onStartQuickQuiz={() =>
                    lessons[0] ? setActiveLesson(lessons[0]) : setActiveNav('modules')
                  }
                />
              </div>
            </section>
          </div>
        )}

        {activeNav === 'modules' && (
          <div className="space-y-6">
            {/* Generate Custom Study Module with Google Gemini API */}
            <form
              onSubmit={handleGenerateModule}
              className="rounded-3xl bg-[#130D22] border border-violet-400/25 p-5 flex flex-wrap items-center gap-3"
            >
              <Sparkles className="w-5 h-5 text-violet-300 shrink-0" />
              <input
                type="text"
                required
                value={newTopicPrompt}
                onChange={(e) => setNewTopicPrompt(e.target.value)}
                placeholder="Enter any topic to generate an adaptive module & quiz (e.g., Transformer Self-Attention)..."
                className="flex-1 min-w-[240px] bg-[#0A0612] border border-violet-400/20 rounded-full px-4 py-2.5 text-xs text-[#F3EEFF] outline-none"
              />
              <button
                type="submit"
                disabled={creatingModule}
                className="px-5 py-2.5 rounded-full bg-white hover:bg-violet-100 text-[#120C21] text-xs font-bold disabled:opacity-50"
              >
                {creatingModule
                  ? 'Generating...'
                  : googleApiKey.trim()
                  ? 'Generate with Gemini'
                  : 'Create Study Module'}
              </button>
              {moduleError && (
                <div className="w-full text-xs text-rose-300 font-mono">{moduleError}</div>
              )}
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {filteredLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="rounded-3xl bg-[#130D22] border border-violet-400/20 p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-2">
                    <span className="text-[11px] font-mono text-violet-300">
                      {lesson.durationMins} mins · {lesson.questions.length} Adaptive Drills
                    </span>
                    <h3 className="text-lg font-bold text-[#F3EEFF]">{lesson.title}</h3>
                    <p className="text-xs text-violet-200/75 leading-relaxed">
                      {lesson.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between text-xs font-mono text-violet-200">
                      <span>Mastery</span>
                      <span>{lesson.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0A0612] overflow-hidden">
                      <div
                        className="h-full bg-violet-400 rounded-full"
                        style={{ width: `${lesson.progress}%` }}
                      />
                    </div>
                    <button
                      onClick={() => setActiveLesson(lesson)}
                      className="w-full py-2.5 rounded-full bg-white hover:bg-violet-100 text-[#120C21] text-xs font-bold transition-colors"
                    >
                      Launch Lesson & Quiz
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeNav === 'settings' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-[#130D22] border border-violet-400/25 p-6 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold text-[#F3EEFF]">
                <KeyRound className="w-4 h-4 text-violet-300" />
                <span>Google Gemini API Processing</span>
              </div>
              <p className="text-xs text-violet-200/75 leading-relaxed">
                Paste a Google AI Studio API key to power the AI Assistant orb and dynamically generate adaptive lessons and quizzes on any topic.
              </p>
              <input
                type="password"
                value={googleApiKey}
                onChange={(e) => setGoogleApiKey(e.target.value)}
                placeholder="AIza... (Google Gemini API Key)"
                className="w-full bg-[#0A0612] border border-violet-400/25 rounded-2xl px-4 py-2.5 text-xs text-[#F3EEFF] font-mono outline-none"
              />
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as LearnFlowProvider)}
                className="w-full bg-[#0A0612] border border-violet-400/25 rounded-2xl px-4 py-2.5 text-xs text-[#F3EEFF] outline-none"
              >
                <option value="auto">AI Provider: Auto (Gemini → Backend → Local)</option>
                <option value="google">Google Gemini API Only</option>
                <option value="kaggle">Kaggle GPU Tutor</option>
                <option value="local">Offline Built-in Tutor</option>
              </select>
            </div>

            <div className="rounded-3xl bg-[#130D22] border border-violet-400/20 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#F3EEFF]">
                  Kaggle GPU Tutor Notebook & Setup
                </h2>
                <a
                  href="/kaggle/learnflow_tutor_gpu.ipynb"
                  download="learnflow_tutor_gpu.ipynb"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-violet-100 text-[#120C21] text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Download .ipynb
                </a>
              </div>
              <input
                type="url"
                value={kaggleUrl}
                onChange={(e) => setKaggleUrl(e.target.value)}
                placeholder="https://xxxx.trycloudflare.com"
                className="w-full bg-[#0A0612] border border-violet-400/25 rounded-2xl px-4 py-2.5 text-xs text-[#F3EEFF] font-mono outline-none"
              />
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-violet-200/80 bg-[#0A0612] p-4 rounded-2xl border border-violet-400/15">
                <li>Download <code className="text-violet-300">learnflow_tutor_gpu.ipynb</code> above.</li>
                <li>Open <strong className="text-white">kaggle.com</strong> → Create New Notebook → File → Import Notebook.</li>
                <li>Enable <strong className="text-white">Accelerator: GPU T4 x2</strong> and <strong className="text-white">Internet: On</strong>.</li>
                <li>Click <strong className="text-white">Run All</strong> and paste the printed <code className="text-violet-300">https://*.trycloudflare.com</code> URL above.</li>
              </ol>
            </div>
          </div>
        )}
      </div>

      {showAddSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setShowAddSession(false)}
        >
          <form
            onSubmit={handleAddSession}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#130D22] border border-violet-400/25 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#F3EEFF]">
                Schedule Study Block ({selectedDay})
              </h3>
              <button
                type="button"
                onClick={() => setShowAddSession(false)}
                className="text-violet-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newSessionTitle}
              onChange={(e) => setNewSessionTitle(e.target.value)}
              placeholder="e.g., Transformer Attention Mechanism Practice"
              className="w-full bg-[#0A0612] border border-violet-400/25 rounded-2xl px-4 py-2.5 text-xs text-[#F3EEFF] outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddSession(false)}
                className="px-4 py-2 rounded-full bg-[#1D1333] text-xs text-violet-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-white text-[#120C21] text-xs font-bold"
              >
                Add Session
              </button>
            </div>
          </form>
        </div>
      )}

      {activeLesson && (
        <LessonModal
          lesson={activeLesson}
          onClose={() => setActiveLesson(null)}
          onCompleteDrill={handleCompleteDrill}
        />
      )}
    </div>
  );
}
