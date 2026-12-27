// One small client for any OpenAI-compatible API, with several providers.
// If one is slow, down or out of free quota, the next one is tried.
import { config } from '../config.js';

const state = config.llm.providers.map((p) => ({ ...p, restUntil: 0, fails: 0, calls: 0, ok: 0, failed: 0, lastError: null }));
// Per provider, for the status page. Never includes the key.
export const providerStats = () => state.map((p) => ({ name: p.name, model: p.model, calls: p.calls, ok: p.ok, failed: p.failed, lastError: p.lastError,
  restingSeconds: Math.max(0, Math.round((p.restUntil - Date.now()) / 1000)) }));
// 401 / 402 / 403: a bad key or no quota or billing left. That does not fix itself in seconds, so rest the provider for an hour.
const KEY_PROBLEM = new Set([401, 402, 403]);
export const aiStats = { calls: 0, ok: 0, failed: 0, blockedByNumberCheck: 0, lastError: null };
export const hasLlm = () => state.length > 0;
export const llmReady = () => state.some((p) => p.restUntil < Date.now());

/**
 * who = 'fan' (someone is waiting: chat check, Ask the match) or 'background' (commentary, summary).
 * Background work starts from the LAST provider, so it does not eat the quota fans need.
 */
export async function askLlm({ system, user, timeoutMs = 4000, who = 'fan', maxTokens = 700 }) {
  const order = who === 'fan' ? state : [...state].reverse();
  const deadline = Date.now() + timeoutMs;
  for (const p of order) {
    if (p.restUntil > Date.now()) continue;
    const left = deadline - Date.now();
    if (left < 300) break;
    aiStats.calls += 1; p.calls += 1;
    try {
      const res = await fetch(`${p.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${p.apiKey}` },
        // gpt-oss models "think" before answering. Low effort keeps the answer inside max_tokens and saves free quota.
        body: JSON.stringify({ model: p.model, temperature: 0.7, max_tokens: maxTokens, ...(/gpt-oss/.test(p.model) ? { reasoning_effort: 'low' } : {}),
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
        signal: AbortSignal.timeout(left),
      });
      if (!res.ok) {
        const retry = Number(res.headers.get('retry-after')) * 1000;
        throw Object.assign(new Error(`${p.name}: HTTP ${res.status}`), { retry, status: res.status });
      }
      const text = (await res.json()).choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error(`${p.name}: empty answer`);
      p.fails = 0; p.ok += 1; aiStats.ok += 1;
      return text;
    } catch (e) {
      p.fails += 1; p.failed += 1; aiStats.failed += 1;
      aiStats.lastError = e.name === 'TimeoutError' ? `${p.name}: too slow` : e.message; p.lastError = aiStats.lastError;
      // Rest a provider that keeps failing: 5 s, 10 s, 20 s ... up to 10 minutes.
      const rest = KEY_PROBLEM.has(e.status) ? 3600000 : e.retry || Math.min(600000, 5000 * 2 ** (p.fails - 1));
      if (e.status || p.fails >= 3) p.restUntil = Date.now() + rest;
    }
  }
  return null; // callers always have a plan B
}

export async function askLlmJson(opts) {
  const text = await askLlm(opts);
  if (!text) return null;
  const from = text.search(/[[{]/);
  const to = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
  try { return JSON.parse(text.slice(from, to + 1)); } catch { return null; }
}
