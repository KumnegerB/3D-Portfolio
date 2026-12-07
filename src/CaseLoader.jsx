import React, { useLayoutEffect, useRef } from 'react';

const arrivalDuration = 400;
const turnStart = 870;
const castStart = turnStart + 300;
const castDuration = 430;
const scanStart = castStart + castDuration + 110;
const scanDuration = 1100;
const scanEnd = scanStart + scanDuration;
const sideAngle = Math.atan(3);
const clampProgress = value => Math.min(1, Math.max(0, value));
const ease = value => value * value * (3 - 2 * value);

export default function CaseLoader({ transition, name, flight, onReveal, onComplete }) {
  const overlay = useRef(null);
  const title = useRef(null);
  const beam = useRef(null);
  const beamGradient = useRef(null);

  useLayoutEffect(() => {
    const layer = overlay.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startedAt = performance.now();
    let frame;
    let revealed = false;

    const preventScroll = event => {
      if (!event.ctrlKey) event.preventDefault();
    };
    const preventScrollKeys = event => {
      if ([' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
      }
    };
    window.addEventListener('wheel', preventScroll, { passive: false, capture: true });
    window.addEventListener('touchmove', preventScroll, { passive: false, capture: true });
    window.addEventListener('keydown', preventScrollKeys);

    function animate(now) {
      const elapsed = now - startedAt;
      const width = layer.clientWidth;
      const height = layer.clientHeight;
      const centerX = width / 2;
      const titleY = height * .56;
      const droneY = titleY - Math.min(116, height * .19);
      const mountAt = reduced ? 420 : castStart + castDuration;
      if (!revealed && elapsed >= mountAt) {
        revealed = true;
        onReveal(transition);
      }

      if (reduced) {
        const fade = clampProgress((elapsed - mountAt) / 160);
        layer.style.setProperty('--scan-title-opacity', '1');
        layer.style.opacity = 1 - fade;
        if (fade < 1) {
          flight.current = { x: centerX, y: droneY, stationary: true };
        } else {
          flight.current = null;
          onComplete(transition);
          return;
        }
      } else if (elapsed < scanEnd) {
        const turn = ease(clampProgress((elapsed - turnStart) / (castStart - turnStart)));
        const cast = ease(clampProgress((elapsed - castStart) / castDuration));
        const sweep = ease(clampProgress((elapsed - scanStart) / scanDuration));
        const expanding = elapsed < scanStart;
        const beamX = expanding ? centerX * (1 - cast) : width * sweep;
        const top = droneY * (1 - cast);
        const bottom = droneY + (height - droneY) * cast;
        const beamOpacity = Math.min(1, cast * 3, (1 - sweep) * 12);
        const titleOpacity = ease(clampProgress((elapsed - 160) / 240)) *
          (1 - ease(clampProgress((sweep - .34) / .21)));

        layer.style.setProperty('--cover-opacity', transition.hasPreviousPage
          ? ease(clampProgress(elapsed / arrivalDuration)) : 1);
        layer.style.setProperty('--scan-title-opacity', titleOpacity);
        layer.style.setProperty('--reveal-x', `${width * sweep}px`);
        layer.style.setProperty('--beam-x', `${beamX}px`);
        layer.style.setProperty('--beam-top', `${top}px`);
        layer.style.setProperty('--beam-height', `${bottom - top}px`);
        layer.style.setProperty('--scan-line-opacity', beamOpacity);
        beamGradient.current.setAttribute('x1', centerX);
        beamGradient.current.setAttribute('x2', beamX);
        beam.current.setAttribute('d', `M ${centerX} ${droneY - 4} L ${beamX} ${top} L ${beamX} ${bottom} L ${centerX} ${droneY + 4} Z`);
        beam.current.setAttribute('opacity', beamOpacity * Math.min(1, Math.abs(beamX - centerX) / 36));

        const pose = { x: centerX, y: droneY, stationary: elapsed >= turnStart };
        if (elapsed < castStart) {
          flight.current = {
            ...pose, turn: -sideAngle * turn, aimX: centerX, aimY: titleY,
            spread: Math.min(title.current.offsetWidth * .55 + 16, width * .47),
            opacity: titleOpacity * (1 - turn),
          };
        } else {
          flight.current = {
            ...pose, turn: expanding ? -sideAngle : Math.atan(3 * (2 * sweep - 1)),
          };
        }
      } else {
        flight.current = null;
        onComplete(transition);
        return;
      }

      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      flight.current = null;
      window.removeEventListener('wheel', preventScroll, true);
      window.removeEventListener('touchmove', preventScroll, true);
      window.removeEventListener('keydown', preventScrollKeys);
    };
  }, [transition, flight, onReveal, onComplete]);

  return (
    <div
      className={`case-scan${transition.hasPreviousPage ? '' : ' has-no-previous-page'}`}
      ref={overlay}
      role="status"
      aria-label={transition.route === '#projects' ? 'Returning to projects' : `Opening ${name} case study`}
    >
      <div className="case-scan-mask">
        <div className="case-scan-cover" />
        <div className="drone-projection case-scan-title" ref={title} aria-hidden="true">
          {name.split(' ').map((word, index) => (
            <React.Fragment key={index}>
              {index > 0 && ' '}
              <span className="case-scan-word">
                {[...word].map((letter, position) => (
                  <span
                    className="drone-projection-letter"
                    key={position}
                    style={{ '--flicker-delay': `-${(index * 7 + position) * .31}s` }}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>
      <svg className="case-scan-beam" aria-hidden="true">
        <defs>
          <linearGradient id="case-scan-light" ref={beamGradient} gradientUnits="userSpaceOnUse" y1="0" y2="0">
            <stop offset="0%" stopColor="var(--scan-source)" />
            <stop offset="100%" stopColor="var(--scan-glow)" stopOpacity=".2" />
          </linearGradient>
        </defs>
        <path ref={beam} fill="url(#case-scan-light)" />
      </svg>
      <div className="case-scan-line" />
    </div>
  );
}
