import { LessonModule } from '../types';

export type LearnFlowProvider = 'auto' | 'google' | 'kaggle' | 'local';

export async function callGoogleTutor(
  apiKey: string,
  prompt: string,
  weakConcepts: string[]
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text: `You are LearnFlow AI Tutor. Student focus/weak areas: ${
              weakConcepts.join(', ') || 'General CS & AI'
            }. Give crisp, accurate explanations with an actionable study tip.`,
          },
        ],
      },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 500 },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Google API (${res.status}): ${err.slice(0, 140)}`);
  }

  const data = await res.json();
  return (
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text || '')
      .join('')
      .trim() || 'No response generated.'
  );
}

export async function generateCustomModuleWithGoogle(
  apiKey: string,
  topic: string
): Promise<LessonModule> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const schemaPrompt = `Create an adaptive study module for topic "${topic}". Return ONLY valid JSON (no markdown fences) matching:
{
  "title": "short title",
  "subtitle": "concise subtitle",
  "contentMarkdown": ["paragraph 1", "paragraph 2", "paragraph 3"],
  "codeExample": "short relevant code or pseudocode snippet",
  "questions": [
    {
      "difficulty": "Foundational",
      "conceptTag": "tag",
      "prompt": "question text",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "why"
    },
    {
      "difficulty": "Intermediate",
      "conceptTag": "tag",
      "prompt": "question text",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 1,
      "explanation": "why"
    }
  ]
}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: schemaPrompt }] }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Google API (${res.status}) failed to generate module.`);
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const parsed = JSON.parse(raw);

  return {
    id: `ai-mod-${Date.now()}`,
    title: parsed.title || topic,
    subtitle: parsed.subtitle || 'Generated with Google Gemini API',
    progress: 0,
    lastStudied: 'Just created',
    mentorNote: 'Generated dynamically by Google Gemini API.',
    durationMins: 15,
    sm2IntervalDays: 1,
    contentMarkdown: Array.isArray(parsed.contentMarkdown)
      ? parsed.contentMarkdown
      : [`Core study guide for ${topic}.`],
    codeExample: parsed.codeExample || `# Study notes for ${topic}`,
    questions: (Array.isArray(parsed.questions) ? parsed.questions : []).map(
      (q: any, idx: number) => ({
        id: `gq-${Date.now()}-${idx}`,
        difficulty: q.difficulty || 'Foundational',
        conceptTag: q.conceptTag || topic,
        prompt: q.prompt || `Key question on ${topic}`,
        options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'],
        correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
        explanation: q.explanation || 'Review the concept notes above.',
      })
    ),
  };
}
