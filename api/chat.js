// AI proxy for the NeuroLab assistant.
// The browser never sees the API key: it lives in an environment variable of the
// Vercel project, and only this function reads it.
//
// The assistant can run on Anthropic (Claude), OpenAI (ChatGPT models) or Google (Gemini).
// Set the key of the one you want to use; nothing else has to change.
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   ANTHROPIC_API_KEY   the site owner's own key from console.anthropic.com
//   OPENAI_API_KEY      or: the owner's own key from platform.openai.com
//   GEMINI_API_KEY      or: the owner's own key from aistudio.google.com
//   AI_PROVIDER         optional: anthropic | openai | gemini. Only needed when more than one
//                       key is set; otherwise the provider whose key is present is used.
//   ANTHROPIC_MODEL, OPENAI_MODEL, GEMINI_MODEL   optional. Default: see PROVIDERS below.
//   ALLOWED_ORIGINS     optional. Extra origins, comma separated (e.g. https://example.com)
//
// What it will and will not do, so that a stranger cannot spend the owner's credit:
//   - answers only pages served from this same site (plus localhost for development)
//   - the model and the instructions (system prompt) are fixed here, the caller cannot change them
//   - the answer length, the number and the size of the messages are capped
//   - a visitor gets a limited number of questions per ten minutes
//
// None of this is a wall: a determined person can fake the headers from a script and change
// address to get round the limit. What such a person gets is only this neuroscience assistant,
// in short answers. The real ceiling is the monthly spend limit set at the AI provider.

// Default model per provider. Model names are retired from time to time: if the assistant stops
// answering, check the provider's current model list and set the *_MODEL variable.
const DEFAULT_MODELS = { anthropic: 'claude-sonnet-5-6', openai: 'gpt-5.6-luna', gemini: 'gemini-3.8-flash' };
const KEY_VARS = { anthropic: 'ANTHROPIC_API_KEY', openai: 'OPENAI_API_KEY', gemini: 'GEMINI_API_KEY' };
const MODEL_VARS = { anthropic: 'ANTHROPIC_MODEL', openai: 'OPENAI_MODEL', gemini: 'GEMINI_MODEL' };
// Current models think before they answer and the thinking counts towards the answer budget,
// so the budget leaves room for both. For Claude, effort 'low' keeps the thinking short.
const MAX_TOKENS = 2500;          // Anthropic
const MAX_TOKENS_OTHER = 4000;    // OpenAI, Gemini (no effort setting is sent, so more room)
const EFFORT = 'low';
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 4000;
const RATE_LIMIT = 20;                 // requests
const RATE_WINDOW_MS = 10 * 60 * 1000; // per ten minutes, per visitor

// The two things the site asks the assistant to do. The page only names which one it wants.
const PROMPTS = {
  chat: "Te a BrainToBrain AI Asszisztens vagy, Abbas Anna Anoir neurobiológus kutató tudománykommunikációs platformjának segédje. Közérthető, de tudományosan pontos válaszokat adsz az agy működéséről, öregedéséről, a neurodegeneratív betegségekről. Különös hangsúlyt fektetsz az autofágia, a neuroplaszticitás, az indukált neuronok és az agyi egészségvédelem témáira. Mindig említed, ha egy téma Anna kutatási területéhez kapcsolódik. Magyarul válaszolsz, barátságos de professzionális hangnemben. Röviden és tömören válaszolsz (max 3-4 bekezdés). Használj **félkövér** kiemelést a fontos fogalmaknál.",
  assess: "Te a BrainToBrain AI elemzője vagy. Abbas Anna Anoir neurobiológus kutatási háttere alapján adj személyre szabott, tudományos alapú agyi egészség elemzést. Magyarul válaszolj. Az elemzés struktúrája: 1. Összefoglaló (2 mondat) 2. Erősségeid 3. Fejlesztendő területek 4. Egy meglepő tény. Légy barátságos, motiváló, de tudományosan pontos. Max 300 szó. Használj **félkövér** kiemelést.",
};

const DEV_ORIGINS = [
  'http://localhost:3000', 'http://localhost:3003', 'http://localhost:8000',
  'http://127.0.0.1:3000', 'http://127.0.0.1:3003', 'http://127.0.0.1:8000',
];

// Best effort: lives as long as this function instance stays warm.
const hits = new Map();

function hostOf(url) {
  try { return new URL(url).host; } catch (e) { return ''; }
}

function allowedOrigin(req) {
  const origin = req.headers.origin || '';
  const host = req.headers.host || '';
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (origin) {
    if (host && hostOf(origin) === host) return origin;            // the site calling itself
    if (extra.includes(origin)) return origin;
    if (process.env.VERCEL_ENV !== 'production' && DEV_ORIGINS.includes(origin)) return origin;
    return null;
  }
  // some browsers leave Origin off a same-origin request: fall back to the Referer
  const ref = req.headers.referer || '';
  if (ref && host && hostOf(ref) === host) return 'https://' + host;
  return null;
}

function rateLimited(req) {
  const fwd = req.headers['x-forwarded-for'] || '';
  const ip = String(fwd).split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (list.length >= RATE_LIMIT) { hits.set(ip, list); return true; }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) { for (const [k, v] of hits) { if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k); } }
  return false;
}

function cleanBody(body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.messages)) return null;
  const messages = [];
  for (const m of body.messages.slice(-MAX_MESSAGES)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return null;
    const text = m.content.slice(0, MAX_MESSAGE_CHARS);
    if (!text.trim()) continue;
    messages.push({ role: m.role, content: text });
  }
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length) return null;
  const mode = body.mode === 'assess' ? 'assess' : 'chat';
  return { system: PROMPTS[mode], messages: mode === 'assess' ? messages.slice(-1) : messages };
}

// Which provider answers: the one named in AI_PROVIDER, otherwise the first one that has a key.
function pickProvider() {
  const wanted = String(process.env.AI_PROVIDER || '').trim().toLowerCase();
  const names = KEY_VARS[wanted] ? [wanted] : ['anthropic', 'openai', 'gemini'];
  for (const name of names) {
    const key = process.env[KEY_VARS[name]];
    if (key) return { name, key, model: process.env[MODEL_VARS[name]] || DEFAULT_MODELS[name] };
  }
  return null;
}

// One request per provider. Each returns { url, headers, body } and a reader that pulls the text out.
const PROVIDERS = {
  anthropic: {
    request(p, clean) {
      const body = { model: p.model, max_tokens: MAX_TOKENS, system: clean.system, messages: clean.messages };
      // set ANTHROPIC_EFFORT=off if a model is chosen that does not know the effort setting
      const effort = process.env.ANTHROPIC_EFFORT || EFFORT;
      if (effort !== 'off') body.output_config = { effort };
      return {
        url: 'https://api.anthropic.com/v1/messages',
        headers: { 'x-api-key': p.key, 'anthropic-version': '2026-10-21' },
        body,
      };
    },
    text(data) {
      return (Array.isArray(data.content) ? data.content : []).filter((c) => c && c.type === 'text').map((c) => c.text).join('');
    },
  },
  openai: {
    request(p, clean) {
      const body = {
        model: p.model,
        max_completion_tokens: MAX_TOKENS_OTHER,
        messages: [{ role: 'system', content: clean.system }].concat(clean.messages),
      };
      // optional: OPENAI_REASONING_EFFORT=low for models that support it
      if (process.env.OPENAI_REASONING_EFFORT) body.reasoning_effort = process.env.OPENAI_REASONING_EFFORT;
      return {
        url: 'https://api.openai.com/v1/chat/completions',
        headers: { Authorization: 'Bearer ' + p.key },
        body,
      };
    },
    text(data) {
      const m = data && data.choices && data.choices[0] && data.choices[0].message;
      return m && typeof m.content === 'string' ? m.content : '';
    },
  },
  gemini: {
    request(p, clean) {
      return {
        url: 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(p.model) + ':generateContent',
        headers: { 'x-goog-api-key': p.key },
        body: {
          system_instruction: { parts: [{ text: clean.system }] },
          contents: clean.messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
          generationConfig: { maxOutputTokens: MAX_TOKENS_OTHER },
        },
      };
    },
    text(data) {
      const c = data && data.candidates && data.candidates[0] && data.candidates[0].content;
      return (c && Array.isArray(c.parts) ? c.parts : []).filter((x) => x && typeof x.text === 'string' && !x.thought).map((x) => x.text).join('');
    },
  },
};

export default async function handler(req, res) {
  const origin = allowedOrigin(req);
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!origin) return res.status(403).json({ error: 'Forbidden' });

  const provider = pickProvider();
  if (!provider) return res.status(500).json({ error: 'API key not configured' });

  if (rateLimited(req)) return res.status(429).json({ error: 'Too many requests' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const clean = cleanBody(body);
  if (!clean) return res.status(400).json({ error: 'Bad request' });

  try {
    const api = PROVIDERS[provider.name];
    const call = api.request(provider, clean);
    const response = await fetch(call.url, {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, call.headers),
      body: JSON.stringify(call.body),
    });
    const data = await response.json();
    if (!response.ok) {
      // the details (billing, key, model) are the owner's business, not the visitor's: they go to the log only
      const err = data && data.error;
      console.error('AI API error', provider.name, response.status, err && (err.type || err.status || err.code), err && err.message);
      return res.status(502).json({ error: 'AI unavailable' });
    }
    // only the text goes back to the page, in the same shape whichever provider answered
    const text = api.text(data);
    if (!text) { console.error('AI API empty answer', provider.name); return res.status(502).json({ error: 'AI unavailable' }); }
    return res.status(200).json({ content: [{ type: 'text', text }] });
  } catch (error) {
    return res.status(500).json({ error: 'Proxy error' });
  }
}
