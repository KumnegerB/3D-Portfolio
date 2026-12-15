import React, { useEffect, useRef, useState } from 'react';

const INITIAL_MESSAGE = {
  role: 'model',
  text: 'Hey! Ask me about Kumneger’s projects, tech stack, experience, or how to reach him.',
};

const STARTER_PROMPTS = [
  'Tell me about WebOS',
  'What’s his tech stack?',
  'Show his experience',
  'How can I contact him?',
];

const NAV_TAG_RE = /\[\[NAV:(#[a-z0-9/_-]+)\|([^\]]+)\]\]/i;

function parseReply(rawText) {
  const match = rawText.match(NAV_TAG_RE);
  if (!match) return { text: rawText.trim(), nav: null };
  return {
    text: rawText.replace(NAV_TAG_RE, '').trim(),
    nav: { href: match[1], label: match[2].trim() },
  };
}

export default function DroneChat({ open, hidden = false, onOpen, onClose }) {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sendFlash, setSendFlash] = useState(0);
  const [answerFlash, setAnswerFlash] = useState(0);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 140);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, loading, open]);

  if (hidden && !open) return null;

  const hasUserMessages = messages.some((m) => m.role === 'user');

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextMessages = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setSendFlash((n) => n + 1);
    setLoading(true);

    try {
      const historyPayload = nextMessages
        .filter((_, idx) => idx > 0)
        .slice(-8)
        .map(({ role, text }) => ({ role, text }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyPayload }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.error || 'Could not reach the assistant right now.');
        return;
      }

      const parsed = parseReply(data.reply || '');
      setAnswerFlash((n) => n + 1);
      setMessages((current) => [
        ...current,
        { role: 'model', text: parsed.text, nav: parsed.nav, isNew: true },
      ]);
    } catch {
      setError('Network error while contacting the assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleNavigate = (href) => {
    if (href.startsWith('#/case-study/')) {
      window.location.hash = href;
      onClose();
      return;
    }
    const target = document.getElementById(href.slice(1));
    if (target) {
      target.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    } else {
      window.location.hash = href;
    }
  };

  const handleReset = () => {
    if (loading) return;
    setMessages([INITIAL_MESSAGE]);
    setError('');
    setAnswerFlash(0);
    inputRef.current?.focus();
  };

  return (
    <>
      {open && (
        <>
          <div className="kb-robot-beam" aria-hidden="true" />
          <aside className="drone-chat-panel" role="dialog" aria-label="AI assistant">
            <div className="drone-chat-light-veil" aria-hidden="true" />
            <div className="drone-chat-emitter" aria-hidden="true" />
            <div key={`scan-${answerFlash}`} className="drone-chat-scan-beam" aria-hidden="true" />

            <div className="drone-chat-header">
              <div className="drone-chat-identity">
                <span className="drone-chat-dot" aria-hidden="true" />
                <strong>AI ASSISTANT</strong>
              </div>
              <div className="drone-chat-controls">
                <button
                  type="button"
                  className="drone-chat-icon-btn"
                  onClick={handleReset}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  disabled={loading}
                >
                  ↺
                </button>
                <button
                  type="button"
                  className="drone-chat-icon-btn"
                  onClick={onClose}
                  title="Close chat"
                  aria-label="Close chat"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="drone-chat-messages" ref={listRef} aria-live="polite">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`drone-chat-msg is-${msg.role}${msg.isNew ? ' is-reply-shine' : ''}`}
                >
                  <p>{msg.text}</p>
                  {msg.nav && (
                    <button
                      type="button"
                      className="drone-chat-nav-chip"
                      onClick={() => handleNavigate(msg.nav.href)}
                    >
                      {msg.nav.label} <span aria-hidden="true">↗</span>
                    </button>
                  )}
                </div>
              ))}

              {loading && (
                <div className="drone-chat-msg is-model is-thinking" role="status" aria-label="AI is thinking">
                  <span />
                  <span />
                  <span />
                </div>
              )}

              {!hasUserMessages && !loading && (
                <div className="drone-chat-starters">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="drone-chat-starter"
                      onClick={() => sendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {error && (
                <p className="drone-chat-error" role="alert">
                  {error}
                </p>
              )}
            </div>

            <form className="drone-chat-form" onSubmit={handleSubmit}>
              <div className="drone-chat-input-wrap">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask AI"
                  maxLength={600}
                  disabled={loading}
                  aria-label="Ask AI"
                />
                {sendFlash > 0 && <span key={sendFlash} className="drone-chat-input-shine" aria-hidden="true" />}
              </div>
              <button type="submit" disabled={loading || !input.trim()} aria-label="Send message">
                ↗
              </button>
            </form>
          </aside>
        </>
      )}

      <button
        type="button"
        className={'kb-robot-trigger' + (open ? ' is-open' : '') + (loading ? ' is-thinking' : '')}
        onClick={open ? onClose : onOpen}
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
        aria-expanded={open}
      >
        <svg viewBox="0 0 38 38" width="38" height="38" fill="none" aria-hidden="true">
          <line x1="19" y1="6.5" x2="19" y2="11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle className="kb-robot-emitter" cx="19" cy="4" r="2.2" fill="currentColor" />
          <rect x="4" y="18" width="3" height="7" rx="1.2" fill="currentColor" opacity="0.7" />
          <rect x="31" y="18" width="3" height="7" rx="1.2" fill="currentColor" opacity="0.7" />
          <rect x="7" y="11" width="24" height="20" rx="5" stroke="currentColor" strokeWidth="1.9" />
          <rect x="10.5" y="15.5" width="17" height="8.5" rx="2.5" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
          <circle className="kb-robot-eye" cx="14.5" cy="19.8" r="1.9" fill="currentColor" />
          <circle className="kb-robot-eye" cx="23.5" cy="19.8" r="1.9" fill="currentColor" />
          <line x1="14.5" y1="27" x2="23.5" y2="27" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        </svg>
      </button>
    </>
  );
}
