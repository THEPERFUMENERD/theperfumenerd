import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVerificationEmailHtml, sendVerificationEmail } from '../functions/verification-email.js';

test('verification email contains a button and escapes personalized HTML', () => {
  const html = createVerificationEmailHtml({
    recipientName: '<script>alert(1)</script>',
    verificationUrl: 'https://example.test/verify?a=1&b=2',
  });

  assert.match(html, /Verify your email/);
  assert.match(html, /href="https:\/\/example\.test\/verify\?a=1&amp;b=2"/);
  assert.match(html, /Hello &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>/);
});

test('verification email is sent through Resend with HTML and plain-text fallback', async () => {
  let request;
  await sendVerificationEmail({
    email: 'customer@example.com',
    recipientName: 'Customer',
    verificationUrl: 'https://example.test/verify?token=one-time',
    apiKey: 'resend-test-key',
    from: 'The Perfume Nerd <verify@example.com>',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true };
    },
  });

  assert.equal(request.url, 'https://api.resend.com/emails');
  assert.equal(request.options.headers.Authorization, 'Bearer resend-test-key');
  const body = JSON.parse(request.options.body);
  assert.deepEqual(body.to, ['customer@example.com']);
  assert.match(body.html, /Verify your email/);
  assert.match(body.text, /https:\/\/example\.test\/verify\?token=one-time/);
});

test('verification email reports provider failures and rejects non-HTTPS links', async () => {
  await assert.rejects(
    sendVerificationEmail({
      email: 'customer@example.com',
      verificationUrl: 'https://example.test/verify',
      apiKey: 'resend-test-key',
      from: 'verify@example.com',
      fetchImpl: async () => ({ ok: false, status: 422 }),
    }),
    /could not be delivered/i,
  );
  await assert.rejects(
    sendVerificationEmail({
      email: 'customer@example.com',
      verificationUrl: 'http://example.test/verify',
      apiKey: 'resend-test-key',
      from: 'verify@example.com',
      fetchImpl: async () => ({ ok: true }),
    }),
    /must use HTTPS/i,
  );
});
