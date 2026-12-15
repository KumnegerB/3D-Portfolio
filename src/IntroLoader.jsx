import React, { useEffect, useRef, useState } from 'react';

const PRELOAD_IMAGES = [
  '/assets/KBLogo1.png',
  '/assets/about-portrait.jpg',
  '/assets/spendwise.png',
  '/assets/webos.jpg',
  '/assets/sira-logo.png',
  '/assets/hahu.png',
  '/assets/ilovetools-mark.svg',
  '/assets/BusTracker.png',
  '/assets/Ichat.png',
];

function preloadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    const done = () => resolve();
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(done, done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = src;
  });
}

export default function IntroLoader({ onComplete, label = 'LOADING PORTFOLIO' }) {
  const logo = useRef(null);
  const completeRef = useRef(onComplete);
  const [departing, setDeparting] = useState(false);
  completeRef.current = onComplete;

  useEffect(() => {
    let animation;
    let finishTimer;
    let cancelled = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finish = () => {
      if (!cancelled) completeRef.current();
    };

    const waitMinTime = new Promise((resolve) =>
      setTimeout(resolve, reduced ? 150 : 900)
    );

    const waitWindowLoad =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));

    const waitFonts = document.fonts?.ready?.catch(() => {}) ?? Promise.resolve();
    const waitImages = Promise.all(PRELOAD_IMAGES.map(preloadImage));

    const hasHeroLogo = Boolean(document.querySelector('.logo-backdrop .earth-canvas'));
    const waitHeroLogo =
      hasHeroLogo && !window.__portfolioLogoReady
        ? new Promise((resolve) => window.addEventListener('portfolio-logo-ready', resolve, { once: true }))
        : Promise.resolve();

    const hasDrone = Boolean(document.querySelector('.cursor-drone'));
    const waitDrone =
      hasDrone && !window.__portfolioDroneReady
        ? new Promise((resolve) => window.addEventListener('portfolio-drone-ready', resolve, { once: true }))
        : Promise.resolve();

    const safetyTimeout = new Promise((resolve) => setTimeout(resolve, 8000));

    Promise.race([
      Promise.all([waitMinTime, waitWindowLoad, waitFonts, waitImages, waitHeroLogo, waitDrone]),
      Promise.all([waitMinTime, safetyTimeout]),
    ]).then(() => {
      if (cancelled) return;
      const source = logo.current;
      const target = document.querySelector('[data-brand-logo]');
      setDeparting(true);
      if (!source || !target || reduced) {
        finishTimer = setTimeout(finish, reduced ? 200 : 500);
        return;
      }
      const from = source.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const scale = to.width / from.width;
      animation = source.animate(
        [
          { transform: 'translate(-50%, -50%) translate(0, 0) scale(1)' },
          { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${scale})` },
        ],
        { duration: 1450, easing: 'cubic-bezier(.76, 0, .24, 1)', fill: 'forwards' }
      );
      animation.finished.then(finish).catch(() => {});
    });

    return () => {
      cancelled = true;
      clearTimeout(finishTimer);
      animation?.cancel();
    };
  }, []);

  return (
    <div className={'intro-loader ' + (departing ? 'is-departing' : '')} aria-hidden="true">
      <div className="intro-loader-bg" />
      <div className="intro-loader-ring" />
      <img ref={logo} className="intro-loader-logo" src="/assets/KBLogo1.png" alt="" />
      <div className="intro-loader-label">{label}</div>
    </div>
  );
}
