import nodemailer from 'nodemailer';

const DEFAULT_RECIPIENT = 'himalayantempotransport@gmail.com';
const DEFAULT_NO_REPLY = 'no-reply@himalayantempotransport.in';

/**
 * Escapes special HTML characters in user-provided text before inserting into HTML emails.
 * @param {string} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes an Indian mobile input into `+91 XXXXXXXXXX` or returns null if invalid.
 * @param {string} raw
 * @returns {string | null}
 */
export function normalizeIndianMobile(raw) {
  const value = String(raw || '').trim();
  if (!/^(?:\+?91[ -]?|0)?[6-9](?:[ -]?[0-9]){9}$/.test(value)) {
    return null;
  }
  const digits = value.replace(/\D/g, '').slice(-10);
  return `+91 ${digits}`;
}

/**
 * Validates and normalizes quote form submission fields.
 * @param {Record<string, unknown>} payload
 */
export function validateQuotePayload(payload) {
  const honeypot = String(payload['bot-field'] ?? payload.botField ?? '').trim();
  if (honeypot) {
    return { ok: true, spam: true };
  }

  const from = String(payload.from ?? '').trim().slice(0, 80);
  const to = String(payload.to ?? '').trim().slice(0, 80);
  const type = String(payload.type ?? '').trim().slice(0, 80);
  const size = String(payload.size ?? '').trim().slice(0, 80);
  const mobile = normalizeIndianMobile(payload.mobile);

  if (!/\p{L}/u.test(from)) {
    return { ok: false, error: 'Enter a valid pickup city or area.' };
  }
  if (!/\p{L}/u.test(to)) {
    return { ok: false, error: 'Enter a valid delivery city or area.' };
  }
  if (!type) {
    return { ok: false, error: 'Select a relocation type.' };
  }
  if (!size) {
    return { ok: false, error: 'Select a move size.' };
  }
  if (!mobile) {
    return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
  }

  return {
    ok: true,
    spam: false,
    data: { from, to, type, size, mobile },
  };
}

/**
 * Formats the quote details into subject, plain-text, and HTML no-reply email content.
 * @param {{ from: string, to: string, type: string, size: string, mobile: string }} quote
 * @param {Date} [now]
 */
export function formatQuoteEmail(quote, now = new Date()) {
  const submittedAt = now.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const subject = `New Quote Request: ${quote.from} to ${quote.to} (${quote.type})`;
  const telHref = `tel:${quote.mobile.replace(/\s+/g, '')}`;

  const text = [
    'AUTOMATED NO-REPLY NOTIFICATION — Himalayan Tempo Transport',
    'Do not reply to this email. Contact the customer on the mobile number below.',
    '',
    `From City:       ${quote.from}`,
    `To City:         ${quote.to}`,
    `Relocation Type: ${quote.type}`,
    `Move Size:       ${quote.size}`,
    `Mobile Number:   ${quote.mobile}`,
    `Submitted At:    ${submittedAt} IST`,
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#171717;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e5e5;border-radius:8px;overflow:hidden;">
    <div style="background:#171717;color:#ffffff;padding:18px 24px;">
      <p style="margin:0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#facc15;">Automated No-Reply Notification</p>
      <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;">New Transport Quote Request</h1>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 16px;font-size:14px;color:#525252;">
        A visitor submitted a quote request on the Himalayan Tempo Transport website.
      </p>
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;color:#525252;width:38%;">From City</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;font-weight:600;">${escapeHtml(quote.from)}</td>
        </tr>
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;color:#525252;">To City</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;font-weight:600;">${escapeHtml(quote.to)}</td>
        </tr>
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;color:#525252;">Relocation Type</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;font-weight:600;">${escapeHtml(quote.type)}</td>
        </tr>
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;color:#525252;">Move Size</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;font-weight:600;">${escapeHtml(quote.size)}</td>
        </tr>
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;color:#525252;">Mobile Number</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;font-weight:600;">
            <a href="${escapeHtml(telHref)}" style="color:#0f172a;text-decoration:underline;">${escapeHtml(quote.mobile)}</a>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 12px;color:#525252;">Submitted At</td>
          <td style="padding:10px 12px;">${escapeHtml(submittedAt)} IST</td>
        </tr>
      </table>
      <p style="margin:20px 0 0;padding:12px 14px;background:#fafafa;border-radius:6px;font-size:12px;color:#525252;">
        This is an automated no-reply message. Please do not reply to this email; call or WhatsApp the customer on ${escapeHtml(quote.mobile)}.
      </p>
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

/**
 * Sends the formatted quote email via Resend API or SMTP (nodemailer).
 * @param {{ from: string, to: string, type: string, size: string, mobile: string }} quote
 * @param {Record<string, string | undefined>} [env]
 */
export async function sendQuoteEmail(quote, env = process.env) {
  const recipient = env.QUOTE_TO_EMAIL || DEFAULT_RECIPIENT;
  const noReply = env.NO_REPLY_EMAIL || DEFAULT_NO_REPLY;
  const { subject, text, html } = formatQuoteEmail(quote);

  if (env.RESEND_API_KEY) {
    const fromAddress =
      env.RESEND_FROM || 'Himalayan Tempo Transport (No-Reply) <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [recipient],
        reply_to: noReply,
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Resend API error (${response.status}): ${detail}`);
    }
    return response.json();
  }

  if (env.SMTP_USER && env.SMTP_PASS) {
    const host = env.SMTP_HOST || 'smtp.gmail.com';
    const port = Number(env.SMTP_PORT || 465);
    const rawPass = env.SMTP_PASS.trim();
    const pass = host.includes('gmail.com') ? rawPass.replace(/\s+/g, '') : rawPass;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: env.SMTP_USER.trim(),
        pass,
      },
    });

    const fromAddress =
      env.SMTP_FROM || `Himalayan Tempo Transport (No-Reply) <${env.SMTP_USER}>`;

    return transporter.sendMail({
      from: fromAddress,
      to: recipient,
      replyTo: noReply,
      subject,
      text,
      html,
      headers: {
        'Auto-Submitted': 'auto-generated',
        'X-Auto-Response-Suppress': 'All',
      },
    });
  }

  throw new Error(
    'Email transport is not configured. Set RESEND_API_KEY or SMTP_USER and SMTP_PASS.'
  );
}

async function parseRequestBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return request.json();
  }
  if (
    contentType.includes('application/x-www-form-urlencoded') ||
    contentType.includes('multipart/form-data')
  ) {
    const formData = await request.formData();
    return Object.fromEntries(formData.entries());
  }
  const raw = await request.text();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return Object.fromEntries(new URLSearchParams(raw).entries());
  }
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export default async function handler(request) {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }

  let payload;
  try {
    payload = await parseRequestBody(request);
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid request payload.' }, 400);
  }

  const result = validateQuotePayload(payload || {});
  if (!result.ok) {
    return jsonResponse({ ok: false, error: result.error }, 400);
  }
  if (result.spam) {
    return jsonResponse({ ok: true });
  }

  try {
    await sendQuoteEmail(result.data);
    return jsonResponse({ ok: true });
  } catch (error) {
    console.error('Failed to send quote email:', error);
    return jsonResponse(
      { ok: false, error: 'Unable to send quote notification right now.' },
      500
    );
  }
}
