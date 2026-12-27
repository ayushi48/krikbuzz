import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import crypto from 'node:crypto';
import os from 'node:os';

// .env lives in the project's main folder, wherever the command is run from.
dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '../../.env'), quiet: true });

const env = process.env;
const isProd = env.NODE_ENV === 'production';
const int = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);

if (isProd && (!env.JWT_SECRET || env.JWT_SECRET.length < 16)) {
  throw new Error('JWT_SECRET (16+ characters) must be set in production');
}

// Up to 4 LLM providers, tried in order: LLM_*, LLM2_*, LLM3_*, LLM4_*.
// Any OpenAI-compatible API works (Groq, Gemini, OpenRouter...).
const providers = ['LLM', 'LLM2', 'LLM3', 'LLM4']
  .map((p) => ({
    name: env[`${p}_NAME`] || p.toLowerCase(),
    baseUrl: (env[`${p}_BASE_URL`] || '').replace(/\/$/, ''),
    apiKey: env[`${p}_API_KEY`] || '',
    model: env[`${p}_MODEL`] || '',
  }))
  .filter((p) => p.baseUrl && p.apiKey && p.model);

export const config = {
  isProd,
  port: int(env.PORT, 4000),
  mongoUrl: env.MONGO_URL || 'mongodb://127.0.0.1:27017/krikbuzz',
  mongoDb: env.MONGO_DB || 'krikbuzz',
  redisUrl: env.REDIS_URL || '',
  jwtSecret: env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  instanceId: `${os.hostname()}-${process.pid}-${crypto.randomBytes(2).toString('hex')}`,
  admin: { email: (env.ADMIN_EMAIL || '').toLowerCase(), password: env.ADMIN_PASSWORD || '' },
  fan: { email: (env.FAN_EMAIL || '').toLowerCase(), password: env.FAN_PASSWORD || '' },
  googleClientId: env.GOOGLE_CLIENT_ID || '', // public value, empty = Google button hidden
  // The contract says at least one ball every 3 s. 2.5 s leaves room for slow networks, and 3 s is the most we allow.
  // The 3D view speeds each ball up to fit (see director.js), so nothing is skipped.
  ballMs: Math.min(3000, Math.max(200, int(env.BALL_INTERVAL_MS, 2500))),
  overs: int(env.OVERS_PER_INNINGS, 20),
  // Free hosts (like Render free) sleep after 15 min with no visitors. The server visits its own public link
  // every 10 min so the match stays live. Render sets RENDER_EXTERNAL_URL by itself. KEEP_AWAKE_URL=off turns it off.
  keepAwakeUrl: env.KEEP_AWAKE_URL === 'off' ? '' : (env.KEEP_AWAKE_URL || env.RENDER_EXTERNAL_URL || '').replace(/\/$/, ''),
  // Balls of the last N matches are kept. Older ones are deleted so a free database never fills up.
  keepLoops: Math.max(2, int(env.KEEP_LOOPS, 8)),
  llm: { providers, commentaryEveryMs: int(env.AI_COMMENTARY_INTERVAL_MS, 20000) },
  vapidSubject: env.VAPID_SUBJECT || 'mailto:admin@example.com',
};
