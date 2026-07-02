import 'dotenv/config';

export interface LlmResponse {
  provider: 'gemini' | 'openai';
  model: string;
  content: string;
  latencyMs: number;
  fallbackUsed: boolean;
  attempts: LlmAttempt[];
}

export interface LlmAttempt {
  provider: 'gemini' | 'openai';
  model: string;
  status: 'success' | 'failed';
  latencyMs: number;
  error?: string;
}

export const isLlmConfigured = () => {
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  if (provider === 'openai') return Boolean(process.env.OPENAI_API_KEY);
  return Boolean(process.env.GEMINI_API_KEY);
};

const unique = (items: string[]) => [...new Set(items.map((item) => item.trim()).filter(Boolean))];

const geminiModelCandidates = () =>
  unique([
    process.env.GEMINI_MODEL || '',
    ...(process.env.GEMINI_FALLBACK_MODELS || '').split(','),
    'gemini-flash-lite-latest',
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash-lite',
    'gemini-2.0-flash-lite-001'
  ]);

export const explainWithLlm = async (prompt: string): Promise<LlmResponse> => {
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();

  if (provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY is required when LLM_PROVIDER=openai.');
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const startedAt = Date.now();
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        response_format: { type: 'json_object' }
      })
    });
    const latencyMs = Date.now() - startedAt;
    if (!response.ok) throw new Error(`OpenAI request failed: ${response.status} ${await response.text()}`);
    const body = await response.json();
    return {
      provider: 'openai',
      model,
      content: body.choices[0].message.content,
      latencyMs,
      fallbackUsed: false,
      attempts: [{ provider: 'openai', model, status: 'success', latencyMs }]
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is required when LLM_PROVIDER=gemini.');
  const attempts: LlmAttempt[] = [];

  for (const model of geminiModelCandidates()) {
    const startedAt = Date.now();
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json'
            }
          })
        }
      );
      const latencyMs = Date.now() - startedAt;

      if (!response.ok) {
        const error = `Gemini request failed: ${response.status} ${await response.text()}`;
        attempts.push({ provider: 'gemini', model, status: 'failed', latencyMs, error });
        continue;
      }

      const body = await response.json();
      attempts.push({ provider: 'gemini', model, status: 'success', latencyMs });
      return {
        provider: 'gemini',
        model,
        content: body.candidates[0].content.parts[0].text,
        latencyMs,
        fallbackUsed: attempts.length > 1,
        attempts
      };
    } catch (error) {
      attempts.push({
        provider: 'gemini',
        model,
        status: 'failed',
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }

  throw new Error(`Gemini request failed for all fallback models: ${attempts.map((attempt) => `${attempt.model}: ${attempt.error}`).join(' | ')}`);
};
