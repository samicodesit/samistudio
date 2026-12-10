const RESEND = 'https://api.resend.com';
const PRODUCTION_ORIGINS = ['https://samistudio.nl', 'https://www.samistudio.nl'];
const WINDOW_MS = 60_000;
const LIMIT = 12;

function reply(status, headers = {}) {
  return Response.json({ ok: status === 200 }, {
    status,
    headers: { 'cache-control': 'no-store', ...headers },
  });
}

export function createSignupHandler({ key, segment, topic, previewOrigin, fetch: send = fetch }) {
  // A small per-instance throttle. It does not impose a platform billing cap.
  const attempts = new Map();
  let windowEnds = 0;
  const origins = new Set([...PRODUCTION_ORIGINS, previewOrigin].filter(Boolean));

  return async request => {
    if (request.method !== 'POST') return reply(405, { allow: 'POST' });
    if (!origins.has(request.headers.get('origin'))) return reply(403);
    if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return reply(415);
    if (!key || !segment || !topic) return reply(503);

    let data;
    try {
      const body = await request.text();
      if (body.length > 1024) return reply(413);
      data = JSON.parse(body);
    } catch {
      return reply(400);
    }
    const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof data?.newsletter !== 'boolean') return reply(400);

    const now = Date.now();
    if (now >= windowEnds) {
      attempts.clear();
      windowEnds = now + WINDOW_MS;
    }
    const ip = request.headers.get('x-vercel-forwarded-for') || 'unknown';
    const count = attempts.get(ip) || 0;
    if (count >= LIMIT || (count === 0 && attempts.size >= 1000)) {
      return reply(429, { 'retry-after': String(Math.ceil((windowEnds - now) / 1000)) });
    }
    attempts.set(ip, count + 1);

    const contact = '/contacts/' + encodeURIComponent(email);
    const topics = [{ id: topic, subscription: data.newsletter ? 'opt_in' : 'opt_out' }];
    const signal = AbortSignal.timeout(4500);

    const call = (path, method, json) => send(RESEND + path, {
      method,
      signal,
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      ...(json === undefined ? {} : { body: JSON.stringify(json) }),
    });

    try {
      const existing = await call(contact, 'GET');
      if (existing.status === 404) {
        const created = await call('/contacts', 'POST', { email, segments: [{ id: segment }], topics });
        if (created.ok) return reply(200);
        if (created.status !== 409) return reply(503);
        // A simultaneous request may have just created the same contact.
      } else if (!existing.ok) {
        return reply(503);
      }

      const added = await call(contact + '/segments/' + encodeURIComponent(segment), 'POST');
      if (!added.ok && added.status !== 409) return reply(503);
      // A guide-only repeat request does not change prior newsletter preferences.
      if (data.newsletter && !(await call(contact + '/topics', 'PATCH', topics)).ok) return reply(503);
      return reply(200);
    } catch {
      return reply(503);
    }
  };
}

const signup = createSignupHandler({
  key: process.env.GROWTH_RESEND_API_KEY,
  segment: process.env.GROWTH_RESEND_SEGMENT_ID,
  topic: process.env.GROWTH_RESEND_TOPIC_ID,
  previewOrigin: process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
    ? 'https://' + process.env.VERCEL_URL
    : undefined,
});

export default { fetch: signup };
