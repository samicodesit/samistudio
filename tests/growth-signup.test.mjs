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
