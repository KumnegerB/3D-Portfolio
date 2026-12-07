const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON payload' });
  }

  // Silently accept honeypot triggers so automated bots do not retry.
  if (typeof body.company === 'string' && body.company.trim().length > 0) {
    return sendJson(res, 200, { ok: true });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!name || name.length > 100) {
    return sendJson(res, 400, { error: 'Please enter a valid name (1–100 characters).' });
  }
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return sendJson(res, 400, { error: 'Please enter a valid email address.' });
  }
  if (!message || message.length > 5000) {
    return sendJson(res, 400, { error: 'Please enter a message (1–5000 characters).' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return sendJson(res, 500, { error: 'Email service is not configured.' });
  }

  const toEmail = process.env.CONTACT_TO_EMAIL || 'kumneger.work@gmail.com';
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Portfolio Contact <onboarding@resend.dev>';

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `Portfolio message from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #183127;">
            <h2 style="margin: 0 0 12px;">New message from your portfolio</h2>
            <p style="margin: 0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p style="margin: 0 0 16px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
            <div style="padding: 14px 16px; background: #f4faf6; border-left: 3px solid #245c3d; white-space: pre-wrap;">${escapeHtml(message)}</div>
          </div>
        `,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return sendJson(res, 502, {
        error: data?.message || 'Unable to send message right now.',
      });
    }

    return sendJson(res, 200, { ok: true, id: data?.id });
  } catch {
    return sendJson(res, 502, { error: 'Could not reach the email service.' });
  }
}
