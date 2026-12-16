/**
 * Firebase RTDB REST helper. Server-side writes require FIREBASE_DATABASE_SECRET.
 * Read failures throw instead of silently looking like a missing database record.
 */
const FIREBASE_URL =
  process.env.FIREBASE_DATABASE_URL ||
  'https://taxipromax-new-default-rtdb.asia-southeast1.firebasedatabase.app';

function authQuery() {
  const secret = process.env.FIREBASE_DATABASE_SECRET || process.env.FIREBASE_SECRET || '';
  if (!secret) return '';
  return '?auth=' + encodeURIComponent(secret);
}

export function fbUrl(path) {
  const p = path.startsWith('/') ? path : '/' + path;
  const base = FIREBASE_URL.replace(/\.json$/, '').replace(/\/$/, '');
  return base + p + (p.endsWith('.json') ? '' : '.json') + authQuery();
}

async function readResponse(response, operation) {
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Firebase ${operation} failed (${response.status}): ${body.slice(0, 300)}`);
  }
  if (!body || body === 'null') return null;
  let value;
  try { value = JSON.parse(body); }
  catch { throw new Error(`Firebase ${operation} returned invalid JSON`); }
  if (value && typeof value === 'object' && value.error) {
    throw new Error(`Firebase ${operation} failed: ${String(value.error).slice(0, 300)}`);
  }
  return value;
}

export async function fbGet(path) {
  return readResponse(await fetch(fbUrl(path)), 'GET');
}

export async function fbPut(path, data) {
  const r = await fetch(fbUrl(path), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  try {
    const value = await readResponse(r, 'PUT');
    return { ok: true, body: value };
  } catch (error) {
    return { ok: false, body: error.message };
  }
}

export async function fbPatch(path, data) {
  const r = await fetch(fbUrl(path), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  try {
    const value = await readResponse(r, 'PATCH');
    return { ok: true, body: value };
  } catch (error) {
    return { ok: false, body: error.message };
  }
}

export async function fbDelete(path) {
  const r = await fetch(fbUrl(path), { method: 'DELETE' });
  try {
    await readResponse(r, 'DELETE');
    return true;
  } catch (error) {
    console.error('[firebase-rest] DELETE failed', error.message);
    return false;
  }
}

export function hasFirebaseSecret() {
  return !!(process.env.FIREBASE_DATABASE_SECRET || process.env.FIREBASE_SECRET);
}
