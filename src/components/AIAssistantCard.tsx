import React, { useState } from 'react';
import { Maximize2, Mic, Send, Sparkles } from 'lucide-react';
import { TutorMessage } from '../types';
import { callGoogleTutor, LearnFlowProvider } from '../utils/googleAi';

interface AIAssistantCardProps {
  kaggleUrl: string;
  googleApiKey: string;
  provider: LearnFlowProvider;
  weakConcepts: string[];
  onStartQuickQuiz: () => void;
}

export const AIAssistantCard: React.FC<AIAssistantCardProps> = ({
  kaggleUrl,
  googleApiKey,
  provider,
  weakConcepts,
  onStartQuickQuiz,
}) => {
  const [input, setInput] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask me any concept, request a code walkthrough, or tap a tip below.',
    },
  ]);

  const localTutorReply = (q: string): string => {
    const low = q.toLowerCase();
    if (low.includes('quiz') || low.includes('drill')) {
      return 'Launching an adaptive diagnostic drill! Aim for <12s response latency to advance difficulty tiers.';
    }
    if (low.includes('backprop') || low.includes('gradient')) {
      return 'Backpropagation applies the chain rule layer-by-layer from output loss L back to each weight W: ∂L/∂W = (∂L/∂z)(∂z/∂W). Residual connections keep gradient norms healthy.';
    }
    if (low.includes('overfit') || low.includes('bias') || low.includes('variance')) {
      return 'High variance = overfitting (train >> val). Fix with dropout, weight decay (AdamW), data augmentation, or early stopping.';
    }
    if (low.includes('plan') || low.includes('tip') || low.includes('focus')) {
      const target = weakConcepts[0] || 'Core Foundations';
      return `Spaced Repetition Tip: Focus 15 minutes today on "${target}" and finish an adaptive quiz to raise your mastery ring.`;
    }
    return `Concept Breakdown for "${q}": Break it into (1) mathematical objective, (2) forward-pass intuition, and (3) a 5-line Python check.`;
  };

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    // 1. Direct Google Gemini API
    if ((provider === 'google' || (provider === 'auto' && googleApiKey.trim())) && googleApiKey.trim()) {
      try {
        const reply = await callGoogleTutor(googleApiKey, trimmed, weakConcepts);
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', text: `[Gemini] ${reply}` },
        ]);
        setLoading(false);
        return;
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-err-${Date.now()}`,
            role: 'assistant',
            text: `${err instanceof Error ? err.message : 'Google API failed'}. Using fallback tutor.`,
          },
        ]);
      }
    }

    // 2. Direct Kaggle GPU Tutor Endpoint
    if ((provider === 'kaggle' || (provider === 'auto' && kaggleUrl.trim())) && kaggleUrl.trim()) {
      try {
        const kRes = await fetch(`${kaggleUrl.replace(/\/$/, '')}/tutor`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: trimmed, weakConcepts }),
        });
        if (kRes.ok) {
          const kData = await kRes.json();
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: 'assistant', text: `[Kaggle GPU] ${kData.reply}` },
          ]);
          setLoading(false);
          return;
        }
      } catch {
        // Fall through to Express / Local
      }
    }

    // 3. Express / Kaggle Backend
    if (provider !== 'local') {
      try {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: trimmed,
            weakConcepts,
            kaggleUrl: kaggleUrl || undefined,
            googleApiKey: googleApiKey.trim() || undefined,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: 'assistant', text: data.reply },
          ]);
          setLoading(false);
          return;
        }
      } catch {
        // Fallback below
      }
    }

    setMessages((prev) => [
      ...prev,
      { id: `a-${Date.now()}`, role: 'assistant', text: localTutorReply(trimmed) },
    ]);
    setLoading(false);
  };

  return (
    <div
      className={`rounded-3xl bg-[#130D22] border border-violet-400/15 p-5 flex flex-col justify-between transition-all ${
        expanded ? 'min-h-[420px]' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#F3EEFF]">AI Assistant</h2>
          <div className="text-[10px] font-mono text-violet-300/80">
            {googleApiKey.trim()
              ? 'Google Gemini API Active'
              : kaggleUrl
              ? 'Kaggle GPU Tutor Linked'
              : 'Built-in Adaptive Tutor'}
          </div>
        </div>
        <button
          onClick={() => setExpanded((v) => !v)}
          className="p-1.5 rounded-lg text-violet-300/70 hover:text-[#F3EEFF] hover:bg-violet-500/15"
          title="Expand chat history"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      <div className="my-4 flex flex-col items-center">
        <div className="relative w-24 h-24 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-violet-600/35 blur-xl" />
          <div
            className="ai-orb relative w-20 h-20 rounded-full shadow-[0_0_32px_rgba(139,92,246,0.65)]"
            style={{
              background:
                'radial-gradient(circle at 30% 30%, #E9D5FF 0%, #A855F7 35%, #5B21B6 72%, #1E103C 100%)',
            }}
          >
            <div
              className="absolute inset-1.5 rounded-full opacity-75"
              style={{
                background:
                  'conic-gradient(from 90deg, rgba(196,181,253,0.45), transparent 40%, rgba(232,121,249,0.5), transparent 85%)',
              }}
            />
          </div>
        </div>

        <div
          className={`mt-3 w-full space-y-2 overflow-y-auto ${
            expanded ? 'max-h-48' : 'max-h-24'
          } pr-1`}
        >
          {messages.slice(expanded ? -8 : -2).map((m) => (
            <div
              key={m.id}
              className={`px-3 py-2 rounded-xl text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'ml-6 bg-violet-500/25 text-[#F3EEFF] border border-violet-400/25'
                  : 'mr-2 bg-[#1A1230] text-violet-100/90 border border-violet-400/10'
              }`}
            >
              {m.text}
            </div>
          ))}
          {loading && (
            <div className="px-3 py-1.5 rounded-xl bg-[#1A1230] text-[11px] font-mono text-violet-300">
              Synthesizing explanation...
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => sendPrompt('Explain backpropagation simply')}
            className="py-1.5 px-2 rounded-full bg-[#24193E] hover:bg-[#312254] border border-violet-400/20 text-[11px] text-violet-200 transition-colors truncate"
          >
            Tip · Backprop
          </button>
          <button
            onClick={onStartQuickQuiz}
            className="py-1.5 px-2 rounded-full bg-[#24193E] hover:bg-[#312254] border border-violet-400/20 text-[11px] text-violet-200 transition-colors flex items-center justify-center gap-1"
          >
            <Sparkles className="w-3 h-3 text-violet-300" /> Quiz Me
          </button>
          <button
            onClick={() => sendPrompt('Give me a focused study tip')}
            className="py-1.5 px-2 rounded-full bg-[#24193E] hover:bg-[#312254] border border-violet-400/20 text-[11px] text-violet-200 transition-colors truncate"
          >
            Tip · Focus
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#1C1432] border border-violet-400/20 focus-within:border-violet-400"
        >
          <Mic className="w-4 h-4 text-violet-300/70 shrink-0" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me about..."
            className="flex-1 bg-transparent text-xs text-[#F3EEFF] placeholder:text-violet-300/50 outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="p-1.5 rounded-full text-violet-200 hover:bg-violet-500/25 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
