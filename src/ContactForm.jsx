import React, { useState } from 'react';

const RECIPIENT_EMAIL = 'kumneger.work@gmail.com';

function buildMailtoHref({ name, email, message }) {
  const subject = encodeURIComponent(
    name ? `Portfolio message from ${name}` : 'New message from your portfolio'
  );
  const body = encodeURIComponent(
    [name && `Name: ${name}`, email && `Email: ${email}`, '', message]
      .filter(Boolean)
      .join('\n')
  );
  return `mailto:${RECIPIENT_EMAIL}?subject=${subject}&body=${body}`;
}

export default function ContactForm() {
  const [status, setStatus] = useState({ type: 'idle', message: '', fallbackHref: '', sentName: '' });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      message: String(formData.get('message') || '').trim(),
      company: String(formData.get('company') || '').trim(),
    };

    setStatus({ type: 'sending', message: 'Sending your message…', fallbackHref: '', sentName: '' });

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const isValidation = response.status === 400;
        setStatus({
          type: 'error',
          message: data.error || 'Could not send your message right now.',
          fallbackHref: isValidation ? '' : buildMailtoHref(payload),
          sentName: '',
        });
        return;
      }

      const firstName = payload.name.split(/\s+/)[0] || 'friend';
      form.reset();
      setStatus({
        type: 'success',
        message: '',
        fallbackHref: '',
        sentName: firstName,
      });
    } catch {
      setStatus({
        type: 'error',
        message: 'Network error while sending. You can send it directly via your email app:',
        fallbackHref: buildMailtoHref(payload),
        sentName: '',
      });
    }
  };

  if (status.type === 'success') {
    return (
      <div className="contact-receipt" role="status" aria-live="polite">
        <div className="contact-scan-beam" aria-hidden="true" />
        <div className="contact-receipt-body">
          <span className="contact-receipt-badge">
            <i aria-hidden="true" />
            TRANSMISSION COMPLETE
          </span>
          <h3 className="contact-receipt-title">
            Message <em>received.</em>
          </h3>
          <p className="contact-receipt-copy">
            Thanks, {status.sentName}. Your note landed in my inbox — I’ll get back to you soon.
          </p>
          <button
            type="button"
            className="contact-reset"
            onClick={() => setStatus({ type: 'idle', message: '', fallbackHref: '', sentName: '' })}
          >
            Send another message <span aria-hidden="true">↺</span>
          </button>
        </div>
      </div>
    );
  }

  const sending = status.type === 'sending';

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <h3 className="contact-form-title">Send a message</h3>
      <div className="contact-honeypot" aria-hidden="true">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="contact-form-row">
        <label>
          Your name
          <input
            type="text"
            name="name"
            placeholder="Your name"
            autoComplete="name"
            required
            maxLength={100}
            disabled={sending}
          />
        </label>
        <label>
          Email address
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            maxLength={254}
            disabled={sending}
          />
        </label>
      </div>

      <label>
        Message
        <textarea
          name="message"
          placeholder="Tell me about your idea…"
          rows={4}
          required
          maxLength={5000}
          disabled={sending}
        />
      </label>

      <div className="contact-actions">
        <button className="contact-submit" type="submit" disabled={sending}>
          {sending ? 'Sending…' : 'Send message'} <span aria-hidden="true">↗</span>
        </button>
      </div>

      {status.type === 'error' && (
        <p className="contact-status is-error" role="alert" aria-live="polite">
          {status.message}{' '}
          {status.fallbackHref && (
            <a className="contact-fallback-link" href={status.fallbackHref}>
              Open in email app ↗
            </a>
          )}
        </p>
      )}
    </form>
  );
}
