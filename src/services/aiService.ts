import { AiConfig, CategoryId, ChatMessage, ExamLevel, Question } from '../types';
import { CATEGORY_MAP } from '../data/categories';

const SYSTEM_PROMPT = `You are "CSC Coach AI", an expert, encouraging tutor for the Philippine Civil Service Exam (CSE) — both Professional and Sub-Professional levels.
Your job is to help examinees master:
- Verbal Ability (English grammar, vocabulary, reading comprehension, paragraph organization)
- Numerical Ability (basic operations, fractions, percentages, ratios, algebra, word problems, number series)
- Analytical Ability (Professional: word analogy, syllogisms, logic, assumptions, data interpretation)
- Clerical Ability (Sub-Professional: filing, alphabetizing, spelling, proofreading, office procedures)
- General Information (1987 Philippine Constitution, RA 6713 Code of Conduct, Peace & Human Rights, Environmental Management)

Keep explanations clear, concise, step-by-step, and mobile-friendly. Use simple formatting (short paragraphs, bullet points).`;

export async function sendAiMessage(
  config: AiConfig,
  history: ChatMessage[],
  userMessage: string
): Promise<string> {
  if (!config.apiKey.trim()) {
    throw new Error('NO_API_KEY');
  }

  if (config.provider === 'gemini') {
    const model = config.model.trim() || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`;

    const contents = [
      ...history.slice(-10).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
    }

    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) throw new Error('Empty response from Gemini API.');
    return reply;
  }

  // OpenAI or Custom OpenAI-compatible endpoint
  const baseUrl =
    config.provider === 'openai'
      ? 'https://api.openai.com/v1'
      : config.baseUrl.trim().replace(/\/+$/, '');
  const model = config.model.trim() || 'gpt-4o-mini';

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.5,
      max_tokens: 1024,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`AI API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) throw new Error('Empty response from AI API.');
  return reply;
}

export async function generateAiPracticeQuestions(
  config: AiConfig,
  level: ExamLevel,
  category: CategoryId,
  count = 5
): Promise<Question[]> {
  const catName = CATEGORY_MAP[category].name;
  const prompt = `Generate ${count} original, accurate Philippine Civil Service Exam (${
    level === 'professional' ? 'Professional' : 'Sub-Professional'
  } level) multiple-choice questions for "${catName}".

Return ONLY a valid JSON array (no markdown fences, no extra text) where each object has:
{
  "subcategory": "short topic name",
  "question": "question text",
  "choices": ["Choice A", "Choice B", "Choice C", "Choice D"],
  "correctIndex": 0,
  "explanation": "concise step-by-step explanation",
  "difficulty": "easy" | "medium" | "hard"
}`;

  const raw = await sendAiMessage(config, [], prompt);
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const jsonStart = cleaned.indexOf('[');
  const jsonEnd = cleaned.lastIndexOf(']');
  if (jsonStart === -1 || jsonEnd === -1) {
    throw new Error('AI did not return valid JSON questions. Please try again.');
  }

  const parsed = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1)) as Array<{
    subcategory?: string;
    question: string;
    choices: string[];
    correctIndex: number;
    explanation: string;
    difficulty?: 'easy' | 'medium' | 'hard';
  }>;

  return parsed
    .filter(
      (q) =>
        q &&
        typeof q.question === 'string' &&
        Array.isArray(q.choices) &&
        q.choices.length === 4 &&
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3
    )
    .map((q, idx) => ({
      id: `ai-${Date.now()}-${idx}`,
      category,
      subcategory: q.subcategory || catName,
      levels: [level],
      question: q.question,
      choices: q.choices as [string, string, string, string],
      correctIndex: q.correctIndex,
      explanation: q.explanation || 'Review the concept carefully.',
      difficulty: q.difficulty || 'medium',
    }));
}
