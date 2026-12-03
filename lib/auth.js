import crypto from 'node:crypto';

const COOKIE = 'sanaa_admin';
const TTL_SECONDS = 8 * 60 * 60; // admin session lasts 8 hours
export const MIN_PASSWORD_LENGTH = 8;

const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest();

// The signing key is derived from the env secrets, so changing ADMIN_PASSWORD
// (or the Supabase secret key) in Vercel logs every open session out.
function signingKey() {
  return sha256(`sanaa-session|${process.env.ADMIN_PASSWORD}|${process.env.SUPABASE_SECRET_KEY}`);
}

export function passwordConfigured() {
  return String(process.env.ADMIN_PASSWORD || '').length >= MIN_PASSWORD_LENGTH;
}

export function passwordMatches(input) {
  if (!passwordConfigured()) return false;
  return crypto.timingSafeEqual(sha256(input ?? ''), sha256(process.env.ADMIN_PASSWORD));
}

function sign(payload) {
  return crypto.createHmac('sha256', signingKey()).update(payload).digest('base64url');
}

function readCookie(req, name) {
  const raw = req.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

export function isAdmin(req) {
  if (!passwordConfigured()) return false;
  const token = readCookie(req, COOKIE);
  const [exp, sig] = token.split('.');
  if (!exp || !sig) return false;
  const expected = sign(exp);
  if (expected.length !== sig.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return false;
  return Number(exp) > Date.now() / 1000;
}

export function sessionCookie() {
  const exp = String(Math.floor(Date.now() / 1000) + TTL_SECONDS);
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${TTL_SECONDS}`;
}

export function clearCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

// Blocks cross-site requests (CSRF): the request must come from this same site.
export function sameOrigin(req) {
  const origin = req.headers.get('origin');
  if (!origin) return req.headers.get('sec-fetch-site') !== 'cross-site';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function clientIpHash(req) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
  return crypto.createHash('sha256').update(`sanaa-ip|${ip}`).digest('hex');
}

export function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}
