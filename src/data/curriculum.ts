import { CalendarSession, LessonModule } from '../types';

export const WEEK_DAYS = [
  { key: 'Su', label: 'Su', date: '04' },
  { key: 'Mo', label: 'Mo', date: '05' },
  { key: 'Tu', label: 'Tu', date: '06' },
  { key: 'We', label: 'We', date: '07' },
  { key: 'Th', label: 'Th', date: '08' },
  { key: 'Fr', label: 'Fr', date: '09' },
];

export const INITIAL_SESSIONS: CalendarSession[] = [
  {
    id: 'ses-1',
    dayKey: 'Tu',
    timeRange: '12:00 - 13:45',
    topOffsetPct: 6,
    title: 'How Machine Learning Works: From Data to Decisions',
    topicId: 'key-ai-concepts',
    participants: ['DM', 'AR', 'SL'],
  },
  {
    id: 'ses-2',
    dayKey: 'Tu',
    timeRange: '16:00 - 17:45',
    topOffsetPct: 68,
    title: 'Neural Networks Explained: Patterns, Layers, Intelligence',
    topicId: 'neural-nets',
    participants: ['DM', 'KN', 'MP'],
  },
  {
    id: 'ses-3',
    dayKey: 'We',
    timeRange: '13:00 - 14:30',
    topOffsetPct: 22,
    title: 'Transformers & Attention: Scaling Sequence Models',
    topicId: 'ai-basics',
    participants: ['DM', 'AR'],
  },
  {
    id: 'ses-4',
    dayKey: 'Th',
    timeRange: '15:00 - 16:30',
    topOffsetPct: 52,
    title: 'Spaced Repetition & Evaluation Benchmarks Lab',
    topicId: 'key-ai-concepts',
    participants: ['DM', 'SL'],
  },
];

export const INITIAL_LESSONS: LessonModule[] = [
  {
    id: 'key-ai-concepts',
    title: 'Key AI Concepts You Should Know',
    subtitle: 'Gradient Descent, Bias-Variance Tradeoff & Generalization',
    progress: 75,
    lastStudied: '5 min ago',
    mentorNote: 'Strong recall on loss surfaces! Push into regularization drills.',
    durationMins: 18,
    sm2IntervalDays: 3,
    contentMarkdown: [
      'Supervised learning maps input features X to targets y by minimizing an empirical loss function L(θ) over a training distribution.',
      'The bias-variance tradeoff governs generalization: high bias underfits structural patterns, while high variance overfits training noise.',
      'Adaptive optimizers such as AdamW scale parameter updates using exponential moving averages of first and second gradient moments.',
    ],
    codeExample: `# Minimal gradient descent step with L2 weight decay
def step(weights, grads, lr=1e-3, wd=1e-2):
    return [w - lr * (g + wd * w) for w, g in zip(weights, grads)]`,
    questions: [
      {
        id: 'q1',
        difficulty: 'Foundational',
        conceptTag: 'Bias-Variance',
        prompt: 'A model achieves 99.4% accuracy on training data but 61.2% on validation. Which issue dominates?',
        options: [
          'High Variance (Overfitting)',
          'High Bias (Underfitting)',
          'Vanishing Learning Rate',
          'Label Leakage in Validation',
        ],
        correctIndex: 0,
        explanation:
          'A large gap between near-perfect training accuracy and poor validation accuracy is the classic signature of high variance (overfitting).',
      },
      {
        id: 'q2',
        difficulty: 'Intermediate',
        conceptTag: 'Optimization',
        prompt: 'Why does AdamW decouple weight decay from the adaptive gradient scaling term?',
        options: [
          'To eliminate the need for backpropagation',
          'So L2 regularization remains uniform across parameters regardless of gradient magnitude',
          'To convert classification loss into MSE',
          'To double batch size automatically',
        ],
        correctIndex: 1,
        explanation:
          'In standard Adam, dividing L2 gradients by adaptive variance dampens regularization on large-gradient weights; AdamW applies decay directly to weights.',
      },
      {
        id: 'q3',
        difficulty: 'Advanced',
        conceptTag: 'Generalization',
        prompt: 'Which technique reduces variance without increasing model bias when training deep networks?',
        options: [
          'Removing validation splits',
          'Ensembling independent checkpoints or applying stochastic depth / dropout',
          'Increasing polynomial feature degree',
          'Lowering dataset diversity',
        ],
        correctIndex: 1,
        explanation:
          'Ensembling and stochastic regularization average multiple sub-networks, reducing variance while preserving representational capacity.',
      },
    ],
  },
  {
    id: 'ai-basics',
    title: 'AI Basics: Terms, Models, and Data',
    subtitle: 'Tokenization, Embeddings & Cosine Similarity',
    progress: 90,
    lastStudied: '2 h ago',
    mentorNote: "You're almost done! Complete the embedding drill to master this unit.",
    durationMins: 14,
    sm2IntervalDays: 6,
    contentMarkdown: [
      'Modern language models convert raw text into subword tokens (BPE) mapped into dense vector embeddings.',
      'Semantic similarity between two embedding vectors u and v is measured via cosine similarity: (u · v) / (||u|| ||v||).',
      'Retrieval-Augmented Generation (RAG) grounds LLM responses in retrieved vector chunks to mitigate hallucinations.',
    ],
    codeExample: `import math

def cosine_sim(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    norm = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))
    return dot / norm if norm else 0.0`,
    questions: [
      {
        id: 'q4',
        difficulty: 'Foundational',
        conceptTag: 'Embeddings',
        prompt: 'Why is cosine similarity often preferred over Euclidean distance for text embeddings?',
        options: [
          'It measures angular orientation regardless of vector magnitude',
          'It requires integer-only arithmetic',
          'It ignores semantic context',
          'It always returns values greater than 10',
        ],
        correctIndex: 0,
        explanation:
          'Cosine similarity normalizes vector lengths, focusing purely on semantic direction in embedding space.',
      },
      {
        id: 'q5',
        difficulty: 'Intermediate',
        conceptTag: 'RAG',
        prompt: 'In a RAG pipeline, what happens when chunk size is set too large (e.g. 4,000 tokens)?',
        options: [
          'Retrieval precision drops because unrelated topics dilute the chunk embedding',
          'Embeddings automatically become 1-dimensional',
          'Tokenizers stop working',
          'Latency drops to zero',
        ],
        correctIndex: 0,
        explanation:
          'Overly large chunks compress many distinct ideas into a single vector, reducing semantic specificity during top-k search.',
      },
    ],
  },
  {
    id: 'neural-nets',
    title: 'Neural Networks Explained',
    subtitle: 'Layers, Non-Linear Activations & Backpropagation',
    progress: 48,
    lastStudied: 'Yesterday',
    mentorNote: 'Focus on activation derivatives and residual skip connections.',
    durationMins: 22,
    sm2IntervalDays: 1,
    contentMarkdown: [
      'Without non-linear activations (ReLU, GELU, SiLU), stacking linear layers collapses mathematically into a single linear matrix.',
      'Residual connections (x + F(x)) create an unobstructed gradient highway during backpropagation, enabling very deep architectures.',
      'Layer Normalization stabilizes hidden activation distributions across feature dimensions within each token.',
    ],
    codeExample: `def gelu_approx(x: float) -> float:
    import math
    return 0.5 * x * (1 + math.tanh(math.sqrt(2 / math.pi) * (x + 0.044715 * x**3)))`,
    questions: [
      {
        id: 'q6',
        difficulty: 'Foundational',
        conceptTag: 'Activations',
        prompt: 'What happens if all activation functions in a 10-layer MLP are removed?',
        options: [
          'The network collapses into an equivalent single linear transformation',
          'Training becomes 10x deeper non-linearly',
          'Backpropagation reverses direction',
          'Parameters become quantized to int8',
        ],
        correctIndex: 0,
        explanation:
          'A composition of linear transformations is always another linear transformation: W2(W1 x) = (W2 W1)x.',
      },
      {
        id: 'q7',
        difficulty: 'Intermediate',
        conceptTag: 'ResNets',
        prompt: 'Why do residual skip connections (y = F(x) + x) help train deep neural networks?',
        options: [
          'They allow gradients to flow directly through the identity path, preventing vanishing gradients',
          'They delete half the layers at inference time',
          'They replace the optimizer',
          'They remove the need for loss functions',
        ],
        correctIndex: 0,
        explanation:
          'The derivative of x with respect to x is 1, giving gradients a direct path back to early layers.',
      },
    ],
  },
];
