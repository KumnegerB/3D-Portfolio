import React, { useEffect, useRef } from 'react';

const LINES = 12;
const SEGMENTS = 56;
const SIZE = 96;
const THEME_RGB = {
  dark: [184, 241, 208],
  light: [36, 92, 61],
};

export default function MusicWaveRibbon({ playing, theme, analyserRef }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ playing, theme });
  const prevThemeRef = useRef(theme);
  const shiftRef = useRef(0);
  const colorRef = useRef([...(THEME_RGB[theme] || THEME_RGB.dark)]);

  stateRef.current = { playing, theme };

  useEffect(() => {
    if (prevThemeRef.current !== theme) {
      prevThemeRef.current = theme;
      if (playing) shiftRef.current = 1;
    }
  }, [theme, playing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SIZE * dpr);
    canvas.height = Math.round(SIZE * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cx = SIZE / 2;
    const cy = SIZE / 2;
    const baseRadius = 24;

    let frame = 0;
    let phase = 0;
    let avgBass = 0;
    let beat = 0;
    let visibility = playing ? 1 : 0;
    let bins = null;
    let smoothBins = new Float32Array(SEGMENTS);
    let last = 0;

    const draw = (now) => {
      frame = 0;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;

      const { playing: isPlaying, theme: currentTheme } = stateRef.current;
      visibility += ((isPlaying ? 1 : 0) - visibility) * Math.min(1, dt * 6);

      if (!isPlaying && visibility < 0.01) {
        ctx.clearRect(0, 0, SIZE, SIZE);
        return;
      }

      // Smoothly crossfade stroke color between dark & light themes.
      const targetRgb = THEME_RGB[currentTheme] || THEME_RGB.dark;
      const rgb = colorRef.current;
      const colorStep = Math.min(1, dt * 3.8);
      rgb[0] += (targetRgb[0] - rgb[0]) * colorStep;
      rgb[1] += (targetRgb[1] - rgb[1]) * colorStep;
      rgb[2] += (targetRgb[2] - rgb[2]) * colorStep;

      // Track-switch tuning envelope (~0.95s) when theme flips during playback.
      if (shiftRef.current > 0) {
        shiftRef.current = Math.max(0, shiftRef.current - dt / 0.95);
      }
      const shiftProgress = 1 - shiftRef.current;
      const shiftBell = shiftRef.current > 0 ? Math.sin(shiftProgress * Math.PI) : 0;
      const shiftPinch = shiftRef.current > 0 ? Math.sin(shiftProgress * Math.PI * 2) : 0;

      let bass = 0;
      const analyser = analyserRef?.current;
      if (analyser && isPlaying) {
        if (!bins || bins.length !== analyser.frequencyBinCount) {
          bins = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteFrequencyData(bins);

        for (let i = 0; i < 6; i++) bass += bins[i] / 255;
        bass /= 6;
        avgBass += (bass - avgBass) * Math.min(1, dt * 3.5);
        const transient = Math.max(0, bass - avgBass);
        beat = Math.max(beat * Math.exp(-dt * 8), Math.min(1, transient * 4.5));

        const half = SEGMENTS / 2;
        const maxBin = Math.min(40, bins.length - 1);
        for (let s = 0; s < SEGMENTS; s++) {
          const mirror = s < half ? s : SEGMENTS - 1 - s;
          const binIndex = Math.round((mirror / half) * maxBin);
          const target = bins[binIndex] / 255;
          smoothBins[s] += (target - smoothBins[s]) * Math.min(1, dt * 16);
        }
      } else {
        beat *= Math.exp(-dt * 6);
        for (let s = 0; s < SEGMENTS; s++) smoothBins[s] *= Math.exp(-dt * 6);
      }

      if (!reduced) {
        phase += dt * (1.2 + bass * 2.2 + beat * 1.8 + shiftBell * 8.5);
      }

      ctx.clearRect(0, 0, SIZE, SIZE);
      const strokeRgb = `${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}`;

      for (let i = 0; i < LINES; i++) {
        const t = i / (LINES - 1);
        const offset = t - 0.5;
        const edgeFade = 1 - Math.abs(offset) * 0.72;
        const alpha = (0.14 + edgeFade * 0.24 + beat * 0.22 + shiftBell * 0.16) * visibility;

        ctx.strokeStyle = `rgba(${strokeRgb}, ${Math.min(0.9, alpha).toFixed(3)})`;
        ctx.lineWidth = 0.85 + shiftBell * 0.25;
        ctx.beginPath();

        for (let s = 0; s <= SEGMENTS; s++) {
          const index = s % SEGMENTS;
          const theta = (index / SEGMENTS) * Math.PI * 2;
          const spec = smoothBins[index];

          const harmonic =
            Math.sin(theta * 3 + phase + offset * 2.6) * (2.2 + bass * 5.2 + shiftBell * 2.4) +
            Math.cos(theta * 2 - phase * 0.85 + offset * 3.4) * (1.6 + beat * 4.5);
          const radialSpread =
            offset * (4.5 + spec * 9 + beat * 5 + shiftBell * 6) * Math.cos(theta * 2 + phase * 0.6);
          const r = baseRadius + spec * 9.5 + harmonic + radialSpread - shiftPinch * 4.2 + shiftBell * 2.5;

          const x = cx + Math.cos(theta) * r;
          const y = cy + Math.sin(theta) * r;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.closePath();
        ctx.stroke();
      }

      if (!reduced && (isPlaying || visibility > 0.01)) {
        frame = requestAnimationFrame(draw);
      }
    };

    if (playing) {
      last = 0;
      frame = requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, SIZE, SIZE);
    }

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [playing, analyserRef]);

  return (
    <canvas
      ref={canvasRef}
      className={`music-wave-ribbon${playing ? ' is-playing' : ''}`}
      aria-hidden="true"
    />
  );
}
