import React, { useRef } from 'react';

export default function AsciiPortrait() {
  const frameRef = useRef(null);

  const handlePointerMove = (event) => {
    if (event.pointerType === 'touch') return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const node = frameRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    node.style.setProperty('--rx', `${(-py * 10).toFixed(2)}deg`);
    node.style.setProperty('--ry', `${(px * 12).toFixed(2)}deg`);
    node.style.setProperty('--tilt-scale', '1.03');
  };

  const resetTilt = () => {
    const node = frameRef.current;
    if (!node) return;
    node.style.setProperty('--rx', '0deg');
    node.style.setProperty('--ry', '0deg');
    node.style.setProperty('--tilt-scale', '1');
  };

  return (
    <div
      ref={frameRef}
      className="story-portrait ascii-portrait"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
    >
      <img
        src="/assets/about-portrait.jpg"
        alt="Kumneger Bekele portrait"
        width="501"
        height="498"
        decoding="async"
      />
    </div>
  );
}
