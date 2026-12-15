const SYSTEM_INSTRUCTION = `You are Kumneger Bekele's AI portfolio assistant.
Be concise, friendly, and helpful (2 to 4 short sentences max unless asked for details).
Only state facts from the portfolio profile below. If asked something unrelated or unknown, say you only know about Kumneger's portfolio and suggest emailing him.

PROFILE:
- Name: Kumneger Bekele — Full-stack developer & software engineering graduate from Ethiopia (AASTU).
- Achievement: Bronze medalist at the National Inter-University Chess Competition in Jimma (representing AASTU).
- Current Experience: Frontend Developer at Jirtuu Software Labs (Present).
- Past Experience: Frontend Developer Intern at INSA (Jul 2025 – Sep 2025) — built responsive features with Next.js & Tailwind CSS and performed penetration testing.
- Projects:
  1. SpendWise — Personal finance app for importing CSV transactions, tracking budgets, and AI spending Q&A (Next.js, TypeScript, Prisma, PostgreSQL, Gemini). Case study: #/case-study/spendwise | Live: https://spendwise-finance1.vercel.app/
  2. WebOS — AI-native desktop OS in the browser with IndexedDB persistent file system, 15+ apps, live Chromium-streamed browser via Playwright + WebSocket, and Gemini Ctrl+K agent that builds mini-apps (React, TypeScript, Vite, Tailwind CSS, IndexedDB, Playwright, Gemini). Case study: #/case-study/webos | Live: https://web-os-drab.vercel.app/
  3. Sira — Neighborhood gigs mobile platform with maps, real-time WebSocket chat, and ratings (React Native, Expo, Python API, PostgreSQL). Case study: #/case-study/sira | Live: https://sira-download-web.vercel.app/
  4. Ha-hu Lä-Ləje — Amharic literacy mobile platform for children & parents with offline SQLite sync, Laravel + Node.js backend, PostgreSQL, Redis, Clerk (React Native, Expo, TypeScript, AWS). Case study: #/case-study/ha-hu-la-l-je
  5. iLoveTOOLS — Browser-based image and PDF toolkit for resizing, converting, merging, and organizing files (JavaScript, HTML, CSS). Case study: #/case-study/ilovetools | Live: https://ilovetools-rust.vercel.app/
  6. Bus Tracker — Real-time web app for tracking buses and drivers on an interactive Leaflet map (Next.js, Supabase, Leaflet.js). Case study: #/case-study/bus-tracker | Live: https://bustracker-et.vercel.app
  7. I Chat — Real-time web messaging app with auth and conversation history (Next.js, Supabase, Tailwind CSS). Case study: #/case-study/i-chat | Live: https://ichat-kb.vercel.app
- Tech Stack:
  - Languages: Java, C++, JavaScript, TypeScript, Python
  - Frontend: HTML, CSS, React, Next.js, Three.js, Tailwind CSS
  - Backend: Node.js, Express, REST APIs, Laravel
  - Database: PostgreSQL, MySQL, MongoDB, Supabase, Neon, SQLite, Redis
  - Mobile: React Native, Expo
  - Cloud & DevOps: AWS, Docker, Kubernetes, Vercel, Git & GitHub
- Contact: Email kumneger.work@gmail.com | GitHub https://github.com/KumnegerB | LinkedIn https://www.linkedin.com/in/kumneger-bekele-1b3773394/

NAVIGATION ACTION TAG:
When the user asks to view a specific project or section, you may optionally append ONE tag at the very end of your reply in the exact format [[NAV:<href>|<label>]] using only one of these hrefs:
#about, #projects, #skills, #journey, #contact, #/case-study/spendwise, #/case-study/webos, #/case-study/sira, #/case-study/ha-hu-la-l-je, #/case-study/ilovetools, #/case-study/bus-tracker, #/case-study/i-chat`;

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

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const contents = rawMessages
    .slice(-8)
    .map((item) => {
      const role = item?.role === 'model' ? 'model' : 'user';
      const text = typeof item?.text === 'string' ? item.text.trim().slice(0, 600) : '';
      return text ? { role, parts: [{ text }] } : null;
    })
    .filter(Boolean);

  if (!contents.length || contents[contents.length - 1].role !== 'user') {
    return sendJson(res, 400, { error: 'Please enter a message.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return sendJson(res, 503, { error: 'GEMINI_API_KEY is not configured yet.' });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents,
        generationConfig: {
          temperature: 0.65,
          maxOutputTokens: 320,
        },
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return sendJson(res, 502, {
        error: data?.error?.message || 'KB could not reach Gemini right now.',
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part?.text || '')
        .join('')
        .trim() || '';

    if (!reply) {
      return sendJson(res, 502, { error: 'Received an empty response from Gemini.' });
    }

    return sendJson(res, 200, { reply });
  } catch {
    return sendJson(res, 502, { error: 'Could not reach the Gemini API.' });
  }
}
