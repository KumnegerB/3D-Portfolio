import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';

const LogoScene = lazy(() => import('./LogoScene.jsx'));

export default function LogoBackdrop({ theme, heroBeam, mobile = false, intro = false }) {
  const backdrop = useRef(null);
  const [inBackground, setInBackground] = useState(false);
  const [flourishing, setFlourishing] = useState(false);

  useEffect(() => {
    if (!mobile || inBackground || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFlourishing(false);
      return;
    }

    let waitTimer = 0;
    let endTimer = 0;
    const schedule = () => {
      waitTimer = window.setTimeout(() => {
        if (!document.hidden) {
          setFlourishing(true);
          endTimer = window.setTimeout(() => {
            setFlourishing(false);
            schedule();
          }, 1950);
        } else {
          schedule();
        }
      }, 3500 + Math.random() * 5000);
    };

    schedule();
    return () => {
      window.clearTimeout(waitTimer);
      window.clearTimeout(endTimer);
    };
  }, [mobile, inBackground]);

  useLayoutEffect(() => {
    let frame = 0;
    let lastW = 0;
    let lastH = 0;
    let initialized = false;
    const apply = () => {
      const anchor = document.getElementById('logo-anchor');
      const node = backdrop.current;
      if (!anchor || !node) return;
      const rect = anchor.getBoundingClientRect();
      const height = Math.max(window.innerHeight, 1);
      const travel = Math.max(0, Math.min(1, window.scrollY / (height * 0.8)));
      const eased = travel * travel * (3 - 2 * travel);
      const width = rect.width;
      const boxHeight = rect.height;
      if (!width || !boxHeight) return;

      const centerScale = Math.max(
        1,
        Math.min(
          Math.min(window.innerWidth * 0.84, 900) / width,
          Math.min(height * 0.88, 850) / boxHeight
        )
      );
      const project = document.getElementById('projects');
      const projectRect = project?.getBoundingClientRect();
      const clamp = (value) => Math.max(0, Math.min(1, value));
      let projectMix = 0;
      if (!mobile && projectRect) {
        const entering = clamp((height * 0.75 - projectRect.top) / (height * 0.75));
        const leaving = clamp((projectRect.bottom - height * 0.25) / (height * 0.75));
        projectMix = entering * leaving;
        projectMix = projectMix * projectMix * (3 - 2 * projectMix);
      }

      const targetX =
        window.innerWidth / 2 +
        (Math.max(80, window.innerWidth * 0.13) - window.innerWidth / 2) * projectMix;
      const targetScale =
        centerScale + (Math.max(0.72, centerScale * 0.58) - centerScale) * projectMix;
      const dx = (targetX - (rect.left + width / 2)) * eased;
      const dy = (height / 2 - (rect.top + boxHeight / 2)) * eased;
      const scale = 1 + (targetScale - 1) * eased;

      if (!initialized) {
        node.style.left = '0px';
        node.style.top = '0px';
        initialized = true;
      }
      if (width !== lastW || boxHeight !== lastH) {
        node.style.width = width + 'px';
        node.style.height = boxHeight + 'px';
        lastW = width;
        lastH = boxHeight;
      }
      const tx = rect.left + dx;
      const ty = rect.top + dy;
      node.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${scale})`;
      node.style.opacity = mobile
        ? String(1 - eased * 0.8)
        : String(1 - eased * (0.6 - projectMix * 0.16));
      node.style.pointerEvents = !mobile && travel < 0.05 ? 'auto' : 'none';
      setInBackground(window.scrollY >= height * 0.8);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [mobile]);

  return (
    <div className="logo-backdrop" ref={backdrop}>
      {mobile ? (
        <div className={'mobile-hero-emblem' + (inBackground ? ' is-bg' : '')} aria-hidden="true">
          <div className="mobile-hero-emblem-float">
            <img
              className={flourishing ? 'is-flourishing' : undefined}
              src="/assets/KBLogo1.png"
              alt=""
              width="500"
              height="500"
            />
          </div>
        </div>
      ) : (
        <Suspense fallback={null}>
          <LogoScene inBackground={inBackground} theme={theme} heroBeam={heroBeam} intro={intro} />
        </Suspense>
      )}
    </div>
  );
}
