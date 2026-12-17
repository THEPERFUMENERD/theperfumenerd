const escapeHtml = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

export function createVerificationEmailHtml({ recipientName, verificationUrl }) {
  const greeting = recipientName ? `Hello ${escapeHtml(recipientName)},` : 'Hello,';
  const safeUrl = escapeHtml(verificationUrl);
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background:#f7f4ef;color:#292724;font-family:Arial,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e8e2d9">
      <tr><td style="padding:36px 32px;text-align:center">
        <p style="margin:0 0 22px;color:#806347;font-size:12px;font-weight:bold;letter-spacing:3px">THE PERFUME NERD</p>
        <h1 style="margin:0 0 18px;font-family:Georgia,serif;font-size:28px;font-weight:normal">Verify your email</h1>
        <p style="margin:0 0 26px;color:#625d56;font-size:15px;line-height:1.6">${greeting} confirm your email address to finish setting up your account.</p>
        <a href="${safeUrl}" style="display:inline-block;padding:14px 26px;background:#806347;color:#fff;text-decoration:none;font-size:14px;font-weight:bold">Verify your email</a>
        <p style="margin:28px 0 8px;color:#77716a;font-size:12px;line-height:1.6">If the button doesn’t work, copy and paste this link into your browser:</p>
        <p style="margin:0;word-break:break-all;font-size:12px;line-height:1.6"><a href="${safeUrl}" style="color:#806347">${safeUrl}</a></p>
        <p style="margin:28px 0 0;color:#918a81;font-size:11px;line-height:1.6">If you didn’t create a Perfume Nerd account, you can ignore this email.</p>
      </td></tr>
    </table>
  </body>
</html>`;
}

export async function sendVerificationEmail({
  email,
  recipientName,
  verificationUrl,
  apiKey,
  from,
  fetchImpl = fetch,
}) {
  if (!apiKey || !from) {
    throw Object.assign(new Error('Verification email delivery is not configured.'), { status: 503 });
  }
  const link = new URL(verificationUrl);
  if (link.protocol !== 'https:') {
    throw new Error('Verification link must use HTTPS.');
  }
  const greetingName = typeof recipientName === 'string' ? recipientName.trim().slice(0, 100) : '';
  const html = createVerificationEmailHtml({ recipientName: greetingName, verificationUrl: link.toString() });
  const text = `${greetingName ? `Hello ${greetingName},\n\n` : 'Hello,\n\n'}Confirm your email address to finish setting up your account:\n${link.toString()}\n\nIf you didn’t create a Perfume Nerd account, you can ignore this email.`;
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Verify your email | The Perfume Nerd',
      html,
      text,
    }),
  });
  if (!response.ok) {
    console.error('Resend rejected the verification email request.', { status: response.status });
    throw Object.assign(new Error('Verification email could not be delivered. Please try again later.'), { status: 503 });
  }
}
