import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT || 8002);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'learnflow-ai-backend' });
});

app.post('/api/tutor', async (req, res) => {
  const { prompt = '', weakConcepts = [], kaggleUrl, googleApiKey } = req.body || {};

  // 1. Optional Kaggle GPU Tutor Forwarding
  if (kaggleUrl) {
    try {
      const upstream = await fetch(`${String(kaggleUrl).replace(/\/$/, '')}/tutor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, weakConcepts }),
      });
      if (upstream.ok) {
        const data = await upstream.json();
        return res.json({ reply: data.reply, source: 'kaggle-gpu' });
      }
    } catch {
      // fall through to Gemini / local engine
    }
  }

  // 2. Optional Gemini API
  const geminiKey = googleApiKey || process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are LearnFlow AI Tutor. Student weak areas: ${weakConcepts.join(', ')}. Answer concisely in 2-4 sentences: ${prompt}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (gRes.ok) {
        const gJson = await gRes.json();
        const text = gJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return res.json({ reply: text, source: 'gemini' });
      }
    } catch {
      // fall through
    }
  }

  // 3. Local Adaptive Curriculum Knowledge Engine
  const q = String(prompt).toLowerCase();
  let reply = `Adaptive Tutor Insight: Break "${prompt}" into objective, intuition, and a quick Python verification. Target weak topics: ${weakConcepts.join(', ') || 'none'}.`;
  if (q.includes('backprop')) {
    reply =
      'Backpropagation computes parameter gradients by applying the chain rule backward from the loss scalar L to each weight matrix W. Residual skip connections prevent gradient vanishing in deep stacks.';
  } else if (q.includes('tip') || q.includes('plan')) {
    reply = `Spaced Repetition Plan: Review ${weakConcepts[0] || 'Neural Networks'} for 15 minutes, then run the 3-question adaptive assessment to boost your SM-2 interval.`;
  }

  res.json({ reply, source: 'local-engine' });
});

app.listen(PORT, () => {
  console.log(`LearnFlow AI backend running on http://localhost:${PORT}`);
});
