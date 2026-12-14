import { useCallback, useEffect, useRef, useState } from 'react';

const MASTER_VOLUME = 0.28;

// Fade between day/night tracks, preload in the background after load, and expose an AnalyserNode.
export default function useAmbientMusic(theme) {
  const [playing, setPlaying] = useState(false);
  const audio = useRef(null);
  const analyserRef = useRef(null);
  const graphRef = useRef(null);
  const settings = useRef({ theme, playing: false });
  const fadeFrame = useRef(0);

  settings.current.theme = theme;
  settings.current.playing = playing;

  const ensureTracks = useCallback((priorityTheme) => {
    if (audio.current) return audio.current;

    const light = new Audio('/audio/watchdogs-light.m4a');
    const dark = new Audio('/audio/watchdogs-dark.m4a');
    const tracks = { light, dark };
    const primary = tracks[priorityTheme] || dark;
    const secondary = primary === light ? dark : light;

    for (const track of [light, dark]) {
      track.loop = true;
      track.volume = 1;
    }

    // Buffer the active theme first so both tracks don't compete for bandwidth.
    primary.preload = 'auto';
    secondary.preload = 'metadata';

    let secondaryQueued = false;
    const bufferSecondary = () => {
      if (secondaryQueued) return;
      secondaryQueued = true;
      secondary.preload = 'auto';
      secondary.load();
    };
    primary.addEventListener('canplaythrough', bufferSecondary, { once: true });
    setTimeout(bufferSecondary, 3000);

    audio.current = tracks;
    return tracks;
  }, []);

  const ensureAudioGraph = useCallback((tracks) => {
    if (graphRef.current) return graphRef.current;
    const { light, dark } = tracks;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        const context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.75;

        const masterGain = context.createGain();
        masterGain.gain.value = MASTER_VOLUME;

        const lightGain = context.createGain();
        const darkGain = context.createGain();
        lightGain.gain.value = 0;
        darkGain.gain.value = 0;

        const lightSource = context.createMediaElementSource(light);
        const darkSource = context.createMediaElementSource(dark);

        lightSource.connect(lightGain).connect(analyser);
        darkSource.connect(darkGain).connect(analyser);
        analyser.connect(masterGain).connect(context.destination);

        graphRef.current = { context, gains: { light: lightGain, dark: darkGain } };
        analyserRef.current = analyser;
        return graphRef.current;
      }
    } catch {
      // Fallback: music still plays without the visualizer.
    }
    light.volume = 0;
    dark.volume = 0;
    return null;
  }, []);

  // Preload audio quietly after the page has finished loading.
  useEffect(() => {
    let timer = 0;
    const schedulePreload = () => {
      timer = window.setTimeout(() => {
        ensureTracks(settings.current.theme);
      }, 1200);
    };
    if (document.readyState === 'complete') {
      schedulePreload();
    } else {
      window.addEventListener('load', schedulePreload, { once: true });
    }
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', schedulePreload);
    };
  }, [ensureTracks]);

  const update = useCallback(() => {
    const tracks = audio.current;
    if (!tracks) return;
    cancelAnimationFrame(fadeFrame.current);
    const state = settings.current;
    const active = state.playing;
    const graph = graphRef.current;

    for (const track of Object.values(tracks)) {
      if (active && track.paused) track.play().catch(() => {});
    }

    let previous = 0;
    const fade = (now) => {
      const dt = previous ? Math.min((now - previous) / 1000, 0.1) : 0;
      previous = now;
      let changing = false;

      for (const [name, track] of Object.entries(tracks)) {
        if (graph) {
          const gainNode = graph.gains[name];
          const target = active && name === state.theme ? 1 : 0;
          const current = gainNode.gain.value;
          const next = Math.max(
            0,
            Math.min(1, current + Math.sign(target - current) * Math.min(Math.abs(target - current), dt * 2.2))
          );
          gainNode.gain.value = next;
          if (Math.abs(target - next) > 0.002) changing = true;
          if (!active && next <= 0.002) track.pause();
        } else {
          const target = active && name === state.theme ? MASTER_VOLUME : 0;
          const delta = target - track.volume;
          track.volume = Math.max(
            0,
            Math.min(1, track.volume + Math.sign(delta) * Math.min(Math.abs(delta), dt * 0.65))
          );
          if (Math.abs(target - track.volume) > 0.001) changing = true;
          if (!active && track.volume <= 0.001) track.pause();
        }
      }
      if (changing) fadeFrame.current = requestAnimationFrame(fade);
    };

    fadeFrame.current = requestAnimationFrame(fade);
  }, []);

  const toggle = useCallback(() => {
    const tracks = ensureTracks(settings.current.theme);
    const graph = ensureAudioGraph(tracks);

    settings.current.playing = !settings.current.playing;
    setPlaying(settings.current.playing);
    if (settings.current.playing) {
      if (graph?.context.state === 'suspended') {
        graph.context.resume().catch(() => {});
      }
      for (const track of Object.values(tracks)) track.play().catch(() => {});
    }
    update();
  }, [ensureTracks, ensureAudioGraph, update]);

  useEffect(() => {
    update();
  }, [theme, playing, update]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(fadeFrame.current);
      if (graphRef.current?.context.state !== 'closed') {
        graphRef.current?.context.close().catch(() => {});
      }
      graphRef.current = null;
      analyserRef.current = null;
      if (audio.current) {
        for (const track of Object.values(audio.current)) {
          track.pause();
          track.removeAttribute('src');
          track.load();
        }
      }
      audio.current = null;
    };
  }, []);

  return { playing, toggle, analyserRef };
}
