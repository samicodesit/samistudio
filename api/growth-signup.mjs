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

// Only a successful creation may start the welcome. A retry of the same
// event is safe even if Resend accepted it but the response was lost.
async function welcomeNewContact(created, call, deadline) {
  let failure = 'missing contact id';
  try {
    const { id } = await created.json();
    if (typeof id === 'string' && id) {
      const body = { event: 'sami.x_guide.signup', contact_id: id };
      const headers = { 'Idempotency-Key': 'guide-welcome-v1/' + id };
      for (let attempt = 0; attempt < 2; attempt++) {
        const remaining = deadline - Date.now();
        if (remaining <= 0) break;
        let delay = 250;
        try {
          const result = await call('/events/send', 'POST', body, headers,
            AbortSignal.timeout(Math.min(1900, remaining)));
          if (result.ok) return;
          failure = result.status;
          if (result.status < 500 && ![408, 409, 429].includes(result.status)) break;
          const retryAfter = Number(result.headers.get('retry-after'));
          if (retryAfter > 0) delay = retryAfter * 1000;
          else if (result.status === 429) delay = 1000;
        } catch {
          failure = 'network';
        }
        if (attempt || Date.now() + delay >= deadline) break;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  } catch {
    failure = 'invalid contact response';
  }
  // The guide signup itself succeeded. Never log the address or provider body.
  console.error('Guide welcome event not confirmed', failure);
}

export function createSignupHandler({ key, segment, topic, previewOrigin, welcome = false, fetch: send = fetch }) {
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

    const call = (path, method, json, headers = {}, timeout = signal) => send(RESEND + path, {
      method,
      signal: timeout,
      headers: { ...headers, authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      ...(json === undefined ? {} : { body: JSON.stringify(json) }),
    });

    try {
      const existing = await call(contact, 'GET');
      if (existing.status === 404) {
        const created = await call('/contacts', 'POST', { email, segments: [{ id: segment }], topics });
        if (created.ok) {
          if (welcome && PRODUCTION_ORIGINS.includes(request.headers.get('origin'))) {
            await welcomeNewContact(created, call, now + 5300);
          }
          return reply(200);
        }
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
  welcome: process.env.VERCEL_ENV === 'production',
  key: process.env.GROWTH_RESEND_API_KEY,
  segment: process.env.GROWTH_RESEND_SEGMENT_ID,
  topic: process.env.GROWTH_RESEND_TOPIC_ID,
  previewOrigin: process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
    ? 'https://' + process.env.VERCEL_URL
    : undefined,
});

export default { fetch: signup };
