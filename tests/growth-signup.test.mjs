import test from 'node:test';
import assert from 'node:assert/strict';

const options = { key: 'test-key', segment: 'guide', topic: 'newsletter' };
const request = (newsletter = false, email = 'reader@example.com', origin = 'https://samistudio.nl') => new Request('https://samistudio.nl/api/growth-signup', {
  method: 'POST',
  headers: { origin, 'content-type': 'application/json' },
  body: JSON.stringify({ email, newsletter }),
});

function upstream(statuses) {
  const calls = [];
  return {
    calls,
    fetch: async (url, init) => {
      calls.push({ path: new URL(url).pathname, method: init.method, body: init.body && JSON.parse(init.body) });
      return new Response(null, { status: statuses.shift() ?? 500 });
    },
  };
}

test('new guide-only requests are added to the guide segment with newsletter opt-out', async () => {
  const { createSignupHandler } = await import('../api/growth-signup.mjs');
  const provider = upstream([404, 201]);
  const response = await createSignupHandler({ ...options, fetch: provider.fetch })(request());
  assert.equal(response.status, 200);
  assert.deepEqual(provider.calls[1].body, {
    email: 'reader@example.com',
    segments: [{ id: 'guide' }],
    topics: [{ id: 'newsletter', subscription: 'opt_out' }],
  });
});

test('a checked box explicitly subscribes a new contact to the newsletter topic', async () => {
  const { createSignupHandler } = await import('../api/growth-signup.mjs');
  const provider = upstream([404, 201]);
  const response = await createSignupHandler({ ...options, fetch: provider.fetch })(request(true));
  assert.equal(response.status, 200);
  assert.deepEqual(provider.calls[1].body.topics, [{ id: 'newsletter', subscription: 'opt_in' }]);
});

test('a repeat guide-only request preserves existing newsletter preferences', async () => {
  const { createSignupHandler } = await import('../api/growth-signup.mjs');
  const provider = upstream([200, 200]);
  const response = await createSignupHandler({ ...options, fetch: provider.fetch })(request());
  assert.equal(response.status, 200);
  assert.deepEqual(provider.calls.map(call => call.method), ['GET', 'POST']);
  assert.ok(provider.calls[1].path.endsWith('/segments/guide'));
});

test('a repeat request records a new explicit newsletter opt-in', async () => {
  const { createSignupHandler } = await import('../api/growth-signup.mjs');
  const provider = upstream([200, 200, 200]);
  const response = await createSignupHandler({ ...options, fetch: provider.fetch })(request(true));
  assert.equal(response.status, 200);
  assert.deepEqual(provider.calls[2].body, [{ id: 'newsletter', subscription: 'opt_in' }]);
});

test('provider failures cannot trigger the success message', async () => {
  const { createSignupHandler } = await import('../api/growth-signup.mjs');
  const provider = upstream([404, 429]);
  assert.equal((await createSignupHandler({ ...options, fetch: provider.fetch })(request())).status, 503);
});

test('invalid input and foreign origins do not call Resend', async () => {
  const { createSignupHandler } = await import('../api/growth-signup.mjs');
  const provider = upstream([]);
  const handler = createSignupHandler({ ...options, fetch: provider.fetch });
  assert.equal((await handler(request(false, 'invalid'))).status, 400);
  assert.equal((await handler(request(false, 'reader@example.com', 'https://elsewhere.example'))).status, 403);
  assert.equal(provider.calls.length, 0);
});

test('anonymous bursts are throttled without a paid service', async () => {
  const { createSignupHandler } = await import('../api/growth-signup.mjs');
  const provider = upstream([]);
  const handler = createSignupHandler({ ...options, fetch: provider.fetch });
  for (let i = 0; i < 12; i++) await handler(request());
  assert.equal((await handler(request())).status, 429);
  assert.equal(provider.calls.length, 12);
});

test('Vercel invokes the signup function through the Web Handler fetch interface', async () => {
  const { default: handler } = await import('../api/growth-signup.mjs');
  assert.equal(typeof handler.fetch, 'function');
  const response = await handler.fetch(new Request('https://samistudio.nl/api/growth-signup'));
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'POST');
});

const contactId = 'c5a259bf-c6ab-4e51-94a9-7e082eb50daf';
async function signupWithWelcome(steps, config = {}) {
  const { createSignupHandler } = await import('../api/growth-signup.mjs');
  const calls = [];
  const handler = createSignupHandler({ ...options, welcome: true, ...config,
    fetch: async (url, init) => {
      calls.push({ url, ...init });
      const step = steps.shift();
      if (step === 'offline') throw new Error('disconnected');
      if (step === 'created') return Response.json({ id: contactId }, { status: 201 });
      return new Response(null, { status: step ?? 500 });
    },
  });
  return { calls, handler };
}

test('only new production guide contacts trigger the welcome, independent of newsletter choice', async () => {
  for (const newsletter of [false, true]) {
    const { handler, calls } = await signupWithWelcome([404, 'created', 202, 200, 201, 200]);
    assert.equal((await handler(request(newsletter))).status, 200);
    const event = calls[2];
    assert.equal(event.url, 'https://api.resend.com/events/send');
    assert.equal(event.method, 'POST');
    assert.equal(event.headers.authorization, 'Bearer test-key');
    assert.equal(event.headers['Idempotency-Key'], 'guide-welcome-v1/' + contactId);
    assert.deepEqual(JSON.parse(event.body), { event: 'sami.x_guide.signup', contact_id: contactId });
    assert.equal((await handler(request(newsletter, ' Reader@Example.com '))).status, 200);
    assert.equal(calls.filter(c => c.url.endsWith('/events/send')).length, 1);
  }
});

test('existing contacts, concurrent conflicts, and failed saves never start a welcome', async () => {
  for (const [steps, status] of [[[200, 201, 200], 200], [[404, 409, 201, 200], 200], [[404, 503], 503], [[429], 503]]) {
    const { handler, calls } = await signupWithWelcome(steps);
    assert.equal((await handler(request(true))).status, status);
    assert.ok(!calls.some(c => c.url.endsWith('/events/send')));
  }
});

test('a preview or disabled integration cannot issue an event', async () => {
  const previewOrigin = 'https://preview.example.com';
  for (const [welcome, origin] of [[false, undefined], [true, previewOrigin]]) {
    const { handler, calls } = await signupWithWelcome([404, 'created'], { welcome, previewOrigin });
    assert.equal((await handler(request(false, undefined, origin))).status, 200);
    assert.equal(calls.length, 2);
  }
});

test('a lost response retries the same event with the same deduplication key', async () => {
  const { handler, calls } = await signupWithWelcome([404, 'created', 'offline', 202]);
  assert.equal((await handler(request())).status, 200);
  assert.equal(calls.length, 4);
  assert.equal(calls[2].body, calls[3].body);
  assert.equal(calls[2].headers['Idempotency-Key'], calls[3].headers['Idempotency-Key']);
});

test('an unconfirmed welcome preserves signup success and logs no recipient information', async t => {
  const log = t.mock.method(console, 'error', () => {});
  for (const [steps, count] of [[[404, 201], 2], [[404, 'created', 403], 3], [[404, 'created', 503, 503], 4]]) {
    const { handler, calls } = await signupWithWelcome(steps);
    assert.equal((await handler(request())).status, 200);
    assert.equal(calls.length, count);
  }
  assert.equal(log.mock.calls.length, 3);
  assert.doesNotMatch(JSON.stringify(log.mock.calls), /reader@|test-key|c5a259bf/);
});
