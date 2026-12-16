import React, { useEffect, useRef, useState } from 'react';

export default function AsciiPortrait() {
  const [active, setActive] = useState(false);
  const hostRef = useRef(null);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('portfolio-drone-target', {
        detail: { element: active ? hostRef.current : null },
      })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent('portfolio-drone-target', {
          detail: { element: null },
        })
      );
    };
  }, [active]);

  return (
    <div
      ref={hostRef}
      className={'story-portrait hologram-portrait' + (active ? ' is-hologram' : '')}
      tabIndex={0}
      role="button"
      aria-pressed={active}
      aria-label="Reveal futuristic hologram portrait"
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') setActive(true);
      }}
      onPointerLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onClick={() => setActive((v) => !v)}
    >
      <div className="hologram-figure">
        <img
          className="hologram-shadow"
          src="/assets/about-portrait.webp"
          alt="Kumneger Bekele portrait"
          width="558"
          height="945"
          decoding="async"
        />
        <img
          className="hologram-glow"
          src="/assets/about-portrait.webp"
          alt=""
          aria-hidden="true"
          width="558"
          height="945"
          decoding="async"
        />
      </div>
    </div>
  );
}
