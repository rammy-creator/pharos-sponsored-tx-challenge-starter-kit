import { diagnose } from '../tracks/02-preflight-guard/sponsorfix.mjs';

const WINDOW_MS = 60_000;
const LIMIT_PER_WINDOW = 18;
const requests = new Map();

export const config = { maxDuration: 30 };

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.end(JSON.stringify(payload));
}

function withinDemoLimit(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : 'unknown';
  const now = Date.now();
  for (const [key, item] of requests) {
    if (now - item.start >= WINDOW_MS) requests.delete(key);
  }
  const entry = requests.get(ip);
  if (!entry || now - entry.start >= WINDOW_MS) {
    requests.set(ip, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= LIMIT_PER_WINDOW;
}

function bodyObject(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  return {};
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Use POST for read-only diagnosis.' });
  }
  if (!withinDemoLimit(req)) {
    return send(res, 429, { error: 'Demo request limit reached. Wait a minute and try again.' });
  }
  try {
    const payload = bodyObject(req);
    if (typeof payload.from !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(payload.from)) {
      return send(res, 400, { error: 'A valid public sender address is required.' });
    }
    const input = Number(payload.run);
    if (!Number.isSafeInteger(input) || input < 0 || input > 1_000_000) {
      return send(res, 400, { error: 'Input must be a whole number from 0 to 1000000.' });
    }
    const report = await diagnose({ from: payload.from, run: String(input) });
    return send(res, 200, report);
  } catch {
    return send(res, 502, { error: 'Read-only diagnosis failed. Please retry shortly.' });
  }
}
