import React, { useEffect, useState } from 'react';

const socials = [
  {
    label: 'Email',
    href: 'mailto:kumneger.work@gmail.com',
    external: false,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </svg>
    ),
  },
  {
    label: 'GitHub',
    href: 'https://github.com/KumnegerB',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.08c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.7-1.5-2.5-.28-5.13-1.25-5.13-5.53 0-1.22.44-2.22 1.15-3-.12-.29-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15A10.7 10.7 0 0 1 12 6.22c.95 0 1.9.13 2.8.38 2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.67.11 2.96.72.78 1.15 1.78 1.15 3.01 0 4.3-2.63 5.25-5.14 5.53.4.35.76 1.04.76 2.09v3.05c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/kumneger-bekele-1b3773394/',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M5.2 3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM3.4 9h3.7v12H3.4V9Zm6 0h3.5v1.64h.05a3.86 3.86 0 0 1 3.47-1.9c3.71 0 4.4 2.44 4.4 5.61V21h-3.66v-5.89c0-1.4-.03-3.2-1.95-3.2-1.96 0-2.26 1.53-2.26 3.1V21H9.4V9Z" />
      </svg>
    ),
  },
];

function formatAddisTime() {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Addis_Ababa',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return 'UTC+3';
  }
}

export default function PortfolioFooter() {
  const [addisTime, setAddisTime] = useState(formatAddisTime);

  useEffect(() => {
    const timer = setInterval(() => setAddisTime(formatAddisTime()), 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <footer className="portfolio-footer" aria-label="Footer">
      <div className="footer-main">
        <p className="footer-copyright">
          © {new Date().getFullYear()} Kumneger Bekele
        </p>

        <p className="footer-clock">
          <span>ADDIS ABABA · EAT</span>
          <strong>{addisTime}</strong>
        </p>

        <div className="footer-right">
          <div className="footer-socials">
            {socials.map((item) => (
              <a
                key={item.label}
                className="footer-icon"
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noreferrer' : undefined}
                aria-label={item.label}
                title={item.label}
              >
                {item.icon}
              </a>
            ))}
          </div>
          <a className="footer-top-link" href="#home">
            Back to top <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
