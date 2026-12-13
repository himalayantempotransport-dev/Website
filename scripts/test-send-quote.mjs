import assert from 'node:assert/strict';
import handler, {
  escapeHtml,
  formatQuoteEmail,
  normalizeIndianMobile,
  sendQuoteEmail,
  validateQuotePayload,
} from '../netlify/functions/send-quote.mjs';

// 1. Mobile normalization
assert.equal(normalizeIndianMobile('9876543210'), '+91 9876543210');
assert.equal(normalizeIndianMobile('+91 98765-43210'), '+91 9876543210');
assert.equal(normalizeIndianMobile('09876543210'), '+91 9876543210');
assert.equal(normalizeIndianMobile('1234567890'), null);
assert.equal(normalizeIndianMobile('abc'), null);

// 2. Payload validation & honeypot check
const valid = validateQuotePayload({
  from: 'Chandigarh',
  to: 'Delhi',
  type: 'Household Shifting',
  size: '2 BHK',
  mobile: '9876543210',
});
assert.equal(valid.ok, true);
assert.equal(valid.spam, false);
assert.deepEqual(valid.data, {
  from: 'Chandigarh',
  to: 'Delhi',
  type: 'Household Shifting',
  size: '2 BHK',
  mobile: '+91 9876543210',
});

const spam = validateQuotePayload({
  from: 'Chandigarh',
  to: 'Delhi',
  type: 'Household Shifting',
  size: '2 BHK',
  mobile: '9876543210',
  'bot-field': 'http://spam.example',
});
assert.equal(spam.ok, true);
assert.equal(spam.spam, true);

assert.equal(validateQuotePayload({ from: '123', to: 'Delhi', type: 'Home', size: '1 BHK', mobile: '9876543210' }).ok, false);
assert.equal(validateQuotePayload({ from: 'Pune', to: 'Delhi', type: 'Home', size: '1 BHK', mobile: '12345' }).ok, false);

// 3. Email formatting & XSS escaping
assert.equal(escapeHtml('<script>"test"&\'x\'</script>'), '&lt;script&gt;&quot;test&quot;&amp;&#39;x&#39;&lt;/script&gt;');
const formatted = formatQuoteEmail({
  from: 'Chandigarh <Sector 17>',
  to: 'Delhi',
  type: 'Office Relocation',
  size: '11–30 workstations',
  mobile: '+91 9876543210',
});
assert.match(formatted.subject, /Chandigarh <Sector 17> to Delhi \(Office Relocation\)/);
assert.match(formatted.text, /AUTOMATED NO-REPLY NOTIFICATION/);
assert.match(formatted.text, /From City:\s+Chandigarh <Sector 17>/);
assert.match(formatted.text, /Move Size:\s+11–30 workstations/);
assert.match(formatted.html, /Chandigarh &lt;Sector 17&gt;/);
assert.match(formatted.html, /tel:\+919876543210/);
assert.match(formatted.html, /Do not reply to this email/i);

// 4. Handler method & validation responses
const getRes = await handler(new Request('https://example.com/.netlify/functions/send-quote', { method: 'GET' }));
assert.equal(getRes.status, 405);

const badRes = await handler(new Request('https://example.com/.netlify/functions/send-quote', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ from: 'Chandigarh' }),
}));
assert.equal(badRes.status, 400);

const spamRes = await handler(new Request('https://example.com/.netlify/functions/send-quote', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 'bot-field': 'bot' }),
}));
assert.equal(spamRes.status, 200);
assert.deepEqual(await spamRes.json(), { ok: true });

// 5. Mocked Resend delivery via handler
const originalFetch = globalThis.fetch;
const originalKey = process.env.RESEND_API_KEY;
let capturedCall = null;
try {
  process.env.RESEND_API_KEY = 're_test_123';
  globalThis.fetch = async (url, init) => {
    capturedCall = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
  };

  const okRes = await handler(new Request('https://example.com/.netlify/functions/send-quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Chandigarh',
      to: 'Shimla',
      type: 'Household Shifting',
      size: '2 BHK',
      mobile: '9876543210',
    }),
  }));
  assert.equal(okRes.status, 200);
  assert.deepEqual(await okRes.json(), { ok: true });
  assert.equal(capturedCall.url, 'https://api.resend.com/emails');
  assert.deepEqual(capturedCall.body.to, ['himalayantempotransport@gmail.com']);
  assert.equal(capturedCall.body.reply_to, 'no-reply@himalayantempotransport.in');
  assert.match(capturedCall.body.html, /Chandigarh/);
  assert.match(capturedCall.body.html, /Shimla/);
  assert.match(capturedCall.body.html, /Household Shifting/);
  assert.match(capturedCall.body.html, /2 BHK/);
  assert.match(capturedCall.body.html, /\+91 9876543210/);
} finally {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.RESEND_API_KEY;
  else process.env.RESEND_API_KEY = originalKey;
}

// 6. Missing config error check
await assert.rejects(
  () => sendQuoteEmail(valid.data, {}),
  /Email transport is not configured/
);

console.log('All send-quote checks passed.');
