import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, XCircle, Sparkles, Clock, ArrowRight, Code2 } from 'lucide-react';
import { LessonModule } from '../types';

interface LessonModalProps {
  lesson: LessonModule;
  onClose: () => void;
  onCompleteDrill: (
    lessonId: string,
    earnedPoints: number,
    newProgress: number,
    weakConcepts: string[]
  ) => void;
}

export const LessonModal: React.FC<LessonModalProps> = ({
  lesson,
  onClose,
  onCompleteDrill,
}) => {
  const [tab, setTab] = useState<'notes' | 'quiz'>('notes');
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [questionStart, setQuestionStart] = useState<number>(Date.now());
  const [score, setScore] = useState(0);
  const [weakTags, setWeakTags] = useState<string[]>([]);
  const [latencies, setLatencies] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setQuestionStart(Date.now());
  }, [qIndex, tab]);

  const currentQ = lesson.questions[qIndex];

  const handleSelectOption = (idx: number) => {
    if (selectedOpt !== null) return;
    const latencySec = Math.round((Date.now() - questionStart) / 100) / 10;
    setLatencies((prev) => [...prev, latencySec]);
    setSelectedOpt(idx);

    if (idx === currentQ.correctIndex) {
      setScore((s) => s + 1);
    } else if (!weakTags.includes(currentQ.conceptTag)) {
      setWeakTags((prev) => [...prev, currentQ.conceptTag]);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 < lesson.questions.length) {
      setQIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      setFinished(true);
      const accuracy = score / Math.max(1, lesson.questions.length);
      const earned = Math.round(40 + accuracy * 80);
      const nextProgress = Math.min(100, Math.max(lesson.progress, Math.round(70 + accuracy * 30)));
      onCompleteDrill(lesson.id, earned, nextProgress, weakTags);
    }
  };

  const avgLatency = latencies.length
    ? (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1)
    : '0.0';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#130D22] border border-violet-400/25 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 px-6 py-4 bg-[#130D22]/95 backdrop-blur-md border-b border-violet-400/15 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-violet-300">
              Adaptive Learning Module · SM-2 Interval {lesson.sm2IntervalDays}d
            </div>
            <h3 className="text-lg font-bold text-[#F3EEFF]">{lesson.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-violet-300/70 hover:text-[#F3EEFF] hover:bg-violet-500/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-6 pt-4 flex gap-2">
          <button
            onClick={() => setTab('notes')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              tab === 'notes'
                ? 'bg-white text-[#120C21]'
                : 'bg-[#1D1333] text-violet-200 hover:bg-[#281A47]'
            }`}
          >
            Concept Notes
          </button>
          <button
            onClick={() => setTab('quiz')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              tab === 'quiz'
                ? 'bg-white text-[#120C21]'
                : 'bg-[#1D1333] text-violet-200 hover:bg-[#281A47]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Adaptive Quiz ({lesson.questions.length} Qs)
          </button>
        </div>

        <div className="p-6 space-y-5">
          {tab === 'notes' && (
            <>
              <div className="space-y-3">
                {lesson.contentMarkdown.map((para, i) => (
                  <p
                    key={i}
                    className="p-4 rounded-2xl bg-[#1A1230] border border-violet-400/10 text-sm text-violet-100/90 leading-relaxed"
                  >
                    {para}
                  </p>
                ))}
              </div>

              <div className="rounded-2xl bg-[#0B0714] border border-violet-400/20 overflow-hidden">
                <div className="px-4 py-2 bg-[#160F28] border-b border-violet-400/10 flex items-center gap-2 text-xs font-mono text-violet-300">
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Interactive Python Reference</span>
                </div>
                <pre className="p-4 text-xs font-mono text-violet-100 overflow-x-auto">
                  {lesson.codeExample}
                </pre>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setTab('quiz')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#120C21] text-xs font-bold hover:bg-violet-100 transition-colors"
                >
                  <span>Start Adaptive Assessment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {tab === 'quiz' && !finished && currentQ && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-200 border border-violet-400/25">
                  Difficulty: {currentQ.difficulty} · {currentQ.conceptTag}
                </span>
                <span className="text-violet-300">
                  Question {qIndex + 1} / {lesson.questions.length}
                </span>
              </div>

              <h4 className="text-base font-semibold text-[#F3EEFF] leading-snug">
                {currentQ.prompt}
              </h4>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, idx) => {
                  const isPicked = selectedOpt === idx;
                  const isCorrect = idx === currentQ.correctIndex;
                  let cls =
                    'bg-[#1A1230] border-violet-400/15 text-violet-100 hover:border-violet-400/50';
                  if (selectedOpt !== null) {
                    if (isCorrect) {
                      cls = 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200';
                    } else if (isPicked) {
                      cls = 'bg-rose-500/15 border-rose-400/60 text-rose-200';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full text-left p-3.5 rounded-2xl border text-sm transition-all flex items-center justify-between ${cls}`}
                    >
                      <span>{opt}</span>
                      {selectedOpt !== null && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                      {selectedOpt !== null && isPicked && !isCorrect && (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="p-4 rounded-2xl bg-[#1C1433] border border-violet-400/25 space-y-3">
                  <div className="text-xs text-violet-100 leading-relaxed">
                    <strong className="text-violet-300">Diagnostic Feedback:</strong>{' '}
                    {currentQ.explanation}
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={handleNextQuestion}
                      className="px-4 py-2 rounded-full bg-white text-[#120C21] text-xs font-bold hover:bg-violet-100"
                    >
                      {qIndex + 1 < lesson.questions.length ? 'Next Question' : 'Finish & Calibrate'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'quiz' && finished && (
            <div className="p-6 rounded-2xl bg-[#1A1230] border border-violet-400/25 text-center space-y-4">
              <div className="text-xs font-mono uppercase tracking-widest text-violet-300">
                Adaptive Calibration Complete
              </div>
              <div className="text-4xl font-bold text-[#F3EEFF]">
                {score} / {lesson.questions.length} Correct
              </div>
              <div className="flex items-center justify-center gap-4 text-xs font-mono text-violet-200">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Avg latency: {avgLatency}s
                </span>
                <span>·</span>
                <span>
                  Focus area: {weakTags.length ? weakTags.join(', ') : 'Mastery achieved!'}
                </span>
              </div>
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-white text-[#120C21] text-xs font-bold hover:bg-violet-100"
              >
                Return to Overview
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
