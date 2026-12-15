import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export default function CursorDrone({
  intro,
  scanning = false,
  flight,
  heroBeam,
}) {
  const host = useRef(null);
  const introRef = useRef(intro);
  const scanningRef = useRef(scanning);

  introRef.current = intro;
  scanningRef.current = scanning;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const size = 128;
    let renderer;
    const signalDroneReady = () => {
      window.__portfolioDroneReady = true;
      window.dispatchEvent(new Event('portfolio-drone-ready'));
    };

    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      signalDroneReady();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    camera.position.set(4, 3, 6);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xa4b7c4, 3));
    const sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.position.set(4, 7, 8);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xb6daff, 2);
    fill.position.set(-5, 3, -4);
    scene.add(fill);

    let disposed = false;
    let frame = 0;
    let delayTimer = 0;
    let ready = false;
    let modelRig = null;
    let rotors = null;
    let sound = null;
    let x = innerWidth * 0.72 - size / 2;
    let y = innerHeight * 0.28 - size / 2;
    let targetX = x;
    let targetY = y;
    let selectionActive = false;
    let focus = null;
    let hoverTarget = null;
    let lastScan = 0;
    let contactArrived = false;
    let hitAt = -Infinity;
    let bank = 0;
    let drag = null;
    let entryStarted = false;
    let entering = false;
    let wasFlying = false;
    let lastShown = null;
    let lastProjOpacity = '';
    let lastBeamOpacity = '';
    let lastProjLeft = '';
    let lastProjTop = '';

    // Cached DOM references to avoid per-frame querySelector calls.
    let contactEl = null;
    let spaceEl = null;
    let heroHeadingEl = null;
    let logoCanvasEl = null;
    let focusNodes = null;
    let lastRoute = '';
    const sharedRange = document.createRange();

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();

    Promise.all([
      new GLTFLoader().loadAsync('/models/cursor-drone/scene.gltf'),
      fetch('/models/cursor-drone/rotor-indices.json').then((r) => {
        if (!r.ok) throw Error('Missing rotor data');
        return r.json();
      }),
    ])
      .then(([gltf, indices]) => {
        if (disposed) return;
        const model = gltf.scene;
        const background = model.getObjectByName('Plane');
        if (background) background.visible = false;
        const mesh = model.getObjectByName('helicopter_box_0');
        if (!mesh?.geometry) {
          signalDroneReady();
          return;
        }

        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(mesh);
        if (box.isEmpty()) {
          signalDroneReady();
          return;
        }
        const bounds = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const longest = Math.max(bounds.x, bounds.y, bounds.z);
        if (!longest) {
          signalDroneReady();
          return;
        }

        model.position.sub(center);
        modelRig = new THREE.Group();
        modelRig.add(model);
        modelRig.scale.setScalar(3.1 / longest);
        scene.add(modelRig);

        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          if ('metalness' in material) material.metalness = 0;
          if ('roughness' in material) material.roughness = Math.max(material.roughness, 0.65);
          if (material.color) material.color.multiplyScalar(2.4);
          material.needsUpdate = true;
        }

        // Partition rotor triangles into GPU-rotated sub-meshes once at load time.
        const indexAttr = mesh.geometry.index;
        if (indexAttr) {
          const leftSet = new Set(indices.left);
          const rightSet = new Set(indices.right);
          const src = indexAttr.array;
          const bodyTris = [];
          const leftTris = [];
          const rightTris = [];

          for (let i = 0; i < src.length; i += 3) {
            const a = src[i];
            const b = src[i + 1];
            const c = src[i + 2];
            if (leftSet.has(a) && leftSet.has(b) && leftSet.has(c)) {
              leftTris.push(a, b, c);
            } else if (rightSet.has(a) && rightSet.has(b) && rightSet.has(c)) {
              rightTris.push(a, b, c);
            } else {
              bodyTris.push(a, b, c);
            }
          }

          mesh.geometry.setIndex(bodyTris);

          const makeRotorPivot = (tris, cx) => {
            const geo = new THREE.BufferGeometry();
            for (const [name, attr] of Object.entries(mesh.geometry.attributes)) {
              geo.setAttribute(name, attr);
            }
            geo.setIndex(tris);
            const pivot = new THREE.Group();
            pivot.position.set(cx, 0, 0);
            const rotorMesh = new THREE.Mesh(geo, mesh.material);
            rotorMesh.position.set(-cx, 0, 0);
            pivot.add(rotorMesh);
            mesh.add(pivot);
            return pivot;
          };

          rotors = {
            leftPivot: makeRotorPivot(leftTris, -0.249),
            rightPivot: makeRotorPivot(rightTris, 0.249),
          };
        }

        ready = true;
        signalDroneReady();
      })
      .catch((error) => {
        console.warn('Drone model could not be loaded:', error);
        signalDroneReady();
      });

    const svgNS = 'http://www.w3.org/2000/svg';
    const beam = document.createElementNS(svgNS, 'svg');
    const defs = document.createElementNS(svgNS, 'defs');
    const gradient = document.createElementNS(svgNS, 'linearGradient');
    const beamPath = document.createElementNS(svgNS, 'path');
    beam.setAttribute('class', 'drone-selection-beam');
    beam.setAttribute('aria-hidden', 'true');
    gradient.setAttribute('id', 'drone-beam-gradient');
    gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
    for (const [offset, color, opacity] of [
      ['0%', '#b7ffcf', '.28'],
      ['70%', '#94ffb5', '.12'],
      ['100%', '#a8ffd1', '0'],
    ]) {
      const stop = document.createElementNS(svgNS, 'stop');
      stop.setAttribute('offset', offset);
      stop.setAttribute('stop-color', color);
      stop.setAttribute('stop-opacity', opacity);
      gradient.appendChild(stop);
    }
    defs.appendChild(gradient);
    beamPath.setAttribute('fill', 'url(#drone-beam-gradient)');
    beam.append(defs, beamPath);
    document.body.appendChild(beam);

    const projection = document.createElement('div');
    projection.className = 'drone-projection';
    projection.setAttribute('aria-hidden', 'true');
    [...'THANK YOU!'].forEach((character, index) => {
      const letter = document.createElement('span');
      letter.textContent = character === ' ' ? '\u00a0' : character;
      if (character !== ' ') {
        letter.className = 'drone-projection-letter';
        letter.style.setProperty('--flicker-time', `${5.5 + ((index * 2.37) % 7)}s`);
        letter.style.setProperty('--flicker-delay', `${-((index * 1.73) % 8)}s`);
      }
      projection.appendChild(letter);
    });
    document.body.appendChild(projection);

    const unlockSound = () => {
      if (sound) {
        if (sound.context.state === 'suspended') sound.context.resume().catch(() => {});
        return;
      }
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const context = new AudioContext();
        const gain = context.createGain();
        const filter = context.createBiquadFilter();
        const motor = context.createOscillator();
        const harmonic = context.createOscillator();
        const harmonicLevel = context.createGain();
        gain.gain.value = 0;
        filter.type = 'lowpass';
        filter.frequency.value = 550;
        motor.type = 'sawtooth';
        motor.frequency.value = 82;
        harmonic.type = 'triangle';
        harmonic.frequency.value = 124;
        harmonicLevel.gain.value = 0.32;
        motor.connect(filter);
        harmonic.connect(harmonicLevel).connect(filter);
        filter.connect(gain).connect(context.destination);
        motor.start();
        harmonic.start();
        sound = { context, gain };
        if (context.state === 'suspended') context.resume().catch(() => {});
      } catch (error) {
        console.warn('Drone sound unavailable:', error);
      }
    };

    const selectionChange = () => {
      const selection = window.getSelection();
      selectionActive = !!selection && selection.rangeCount > 0 && !selection.isCollapsed;
    };
    const onHoverTarget = (e) => {
      hoverTarget = e.detail?.element || null;
    };
    window.addEventListener('portfolio-drone-target', onHoverTarget);
    const onHit = () => {
      hitAt = performance.now();
    };

    const hitTarget = el.querySelector('.drone-hit-target');
    const dragStart = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      delete hitTarget.dataset.dragged;
      drag = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originX: x,
        originY: y,
        x,
        y,
        moved: false,
      };
      hitTarget.setPointerCapture(e.pointerId);
    };
    const dragMove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const deltaX = e.clientX - drag.startX;
      const deltaY = e.clientY - drag.startY;
      drag.moved ||= Math.hypot(deltaX, deltaY) > 6;
      drag.x = Math.max(0, Math.min(innerWidth - size, drag.originX + deltaX * 0.42));
      drag.y = Math.max(0, Math.min(innerHeight - size, drag.originY + deltaY * 0.42));
    };
    const dragEnd = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const moved = drag.moved;
      drag = null;
      if (moved) {
        hitTarget.dataset.dragged = 'true';
        setTimeout(() => {
          if (hitTarget) delete hitTarget.dataset.dragged;
        }, 0);
      }
    };

    hitTarget.addEventListener('pointerdown', dragStart);
    hitTarget.addEventListener('pointermove', dragMove);
    hitTarget.addEventListener('pointerup', dragEnd);
    hitTarget.addEventListener('pointercancel', dragEnd);
    hitTarget.addEventListener('lostpointercapture', dragEnd);
    window.addEventListener('portfolio-drone-hit', onHit);
    window.addEventListener('pointerdown', unlockSound, { capture: true, passive: true });
    window.addEventListener('keydown', unlockSound, { capture: true });
    document.addEventListener('selectionchange', selectionChange);

    const textBounds = (node) => {
      sharedRange.selectNodeContents(node);
      const rect = sharedRange.getBoundingClientRect();
      return rect.width && rect.height ? rect : node.getBoundingClientRect();
    };

    const scan = () => {
      if (!contactEl?.isConnected) contactEl = document.getElementById('contact');
      const contactRect = contactEl?.getBoundingClientRect();
      if (contactRect && contactRect.top < innerHeight * 0.58 && contactRect.bottom > innerHeight * 0.2) {
        if (focus?.kind !== 'contact') contactArrived = false;
        focus = { kind: 'contact' };
        return;
      }
      contactArrived = false;
      let best = null;
      let bestScore = Infinity;
      if (!focusNodes || lastRoute !== window.location.hash || focusNodes.some((n) => !n.isConnected)) {
        lastRoute = window.location.hash;
        focusNodes = Array.from(document.querySelectorAll('[data-drone-focus]'));
      }
      for (const node of focusNodes) {
        const r = node.id === 'logo-anchor' ? node.getBoundingClientRect() : textBounds(node);
        if (!r.width || !r.height || r.bottom < 60 || r.top > innerHeight - 40) continue;
        const score = Math.abs((r.top + r.bottom) / 2 - innerHeight * 0.46);
        if (score < bestScore) {
          best = { kind: node.id === 'logo-anchor' ? 'logo' : 'element', node };
          bestScore = score;
        }
      }
      focus = best;
    };

    const drawBeam = (tx, ty, spread, drop) => {
      const sx = x + size / 2;
      const sy = y + size * 0.57;
      const length = Math.max(1, Math.hypot(tx - sx, ty - sy));
      const px = -(ty - sy) / length;
      const py = (tx - sx) / length;
      gradient.setAttribute('x1', sx);
      gradient.setAttribute('y1', sy);
      gradient.setAttribute('x2', tx);
      gradient.setAttribute('y2', ty);
      beamPath.setAttribute(
        'd',
        `M ${sx + px * 7} ${sy + py * 7} L ${tx + px * spread} ${ty + py * spread} Q ${tx} ${
          ty + drop
        } ${tx - px * spread} ${ty - py * spread} L ${sx - px * 7} ${sy - py * 7} Z`
      );
    };

    const draw = (now) => {
      frame = 0;
      if (disposed || document.hidden) {
        if (sound && sound.context.state !== 'closed') {
          sound.gain.gain.setTargetAtTime(0, sound.context.currentTime, 0.1);
        }
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.05);
      const caseFlight = flight?.current;
      if (!caseFlight && (wasFlying || now - lastScan > 300)) {
        lastScan = now;
        scan();
      }
      wasFlying = Boolean(caseFlight);

      const shown = ready && (!introRef.current || scanningRef.current) && !document.hidden;
      const hovering = !!hoverTarget?.isConnected;
      const isContact = focus?.kind === 'contact' && !hovering;

      // Read all layout rects BEFORE any DOM style writes to avoid layout thrashing.
      let rect = null;
      let spaceRect = null;
      let headingRect = null;
      let logoRect = null;
      let projW = 0;
      let projH = 0;

      if (selectionActive) {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.rangeCount) {
          rect = sel.getRangeAt(0).getBoundingClientRect();
        }
      } else if (hovering) {
        rect = hoverTarget.getBoundingClientRect();
      } else if ((focus?.kind === 'element' || focus?.kind === 'logo') && focus.node.isConnected) {
        const box = focus.node.getBoundingClientRect();
        if (focus.kind === 'logo') {
          const width = Math.min(180, box.width * 0.3);
          const height = Math.min(180, box.height * 0.4);
          const cx = box.left + box.width * 0.5;
          const cy = box.top + box.height * 0.48;
          rect = {
            left: cx - width / 2,
            right: cx + width / 2,
            top: cy - height / 2,
            bottom: cy + height / 2,
            width,
            height,
          };
          if (!heroHeadingEl?.isConnected) heroHeadingEl = document.querySelector('.hero-copy h1');
          if (heroHeadingEl) headingRect = textBounds(heroHeadingEl);
          if (!logoCanvasEl?.isConnected) logoCanvasEl = document.querySelector('.logo-backdrop .earth-canvas');
          if (logoCanvasEl) logoRect = logoCanvasEl.getBoundingClientRect();
        } else {
          rect = textBounds(focus.node);
        }
      }

      if (isContact && !selectionActive) {
        if (!spaceEl?.isConnected) spaceEl = document.querySelector('.drone-projection-space');
        if (spaceEl) {
          spaceRect = spaceEl.getBoundingClientRect();
          projW = projection.offsetWidth;
          projH = projection.offsetHeight;
        }
      }

      // Compute target position.
      if (isContact && !selectionActive && spaceRect) {
        targetX = Math.max(0, Math.min(innerWidth - size, spaceRect.left + spaceRect.width / 2 - size / 2));
        targetY = Math.max(40, Math.min(innerHeight - size, spaceRect.top + spaceRect.height * 0.22 - size / 2));
      } else if (focus?.kind === 'logo' && !hovering && !selectionActive && headingRect) {
        targetX = Math.max(
          0,
          Math.min(innerWidth - size, headingRect.left + Math.min(110, headingRect.width * 0.25) - size / 2)
        );
        targetY = Math.max(55, Math.min(innerHeight - size, headingRect.top - size - 20));
      } else if (rect && rect.width && rect.height) {
        const floatX = reduced ? 0 : Math.sin(now * 0.0005) * 18;
        const floatY = reduced ? 0 : Math.sin(now * 0.0007) * 8;
        targetX = Math.max(0, Math.min(innerWidth - size, rect.left + rect.width / 2 - size / 2 + floatX));
        targetY = Math.max(55, Math.min(innerHeight - size, rect.top - size - 18 + floatY));
      }

      if (!entryStarted && shown && !scanningRef.current) {
        entryStarted = true;
        entering = !reduced;
        if (!reduced) {
          x = -size - 30;
          y = Math.max(0, Math.min(innerHeight - size, targetY - 35));
        }
      }

      if (caseFlight) {
        targetX = caseFlight.x - size / 2;
        targetY = caseFlight.y - size * 0.57;
        if (ready) {
          entryStarted = true;
          entering = false;
        }
      } else if (drag) {
        targetX = drag.x;
        targetY = drag.y;
      }

      const dx = targetX - x;
      const dy = targetY - y;
      const distance = Math.hypot(dx, dy);
      const speed = caseFlight ? 14 : drag ? 6 : 4.2;
      const smoothing = reduced || caseFlight?.stationary ? 1 : 1 - Math.exp(-dt * speed);
      x += dx * smoothing;
      y += dy * smoothing;
      if (entering && distance < 18) entering = false;

      if (isContact && !selectionActive && spaceRect && distance < 14) contactArrived = true;
      const projecting = shown && !scanningRef.current && isContact && !selectionActive && !!spaceRect && contactArrived;

      if (projecting && spaceRect) {
        const cx = spaceRect.left + spaceRect.width / 2;
        const cy = spaceRect.top + spaceRect.height * 0.72;
        rect = {
          left: cx - projW / 2,
          right: cx + projW / 2,
          top: cy - projH / 2,
          bottom: cy + projH / 2,
          width: projW,
          height: projH,
        };
      }

      // Now perform DOM style writes after all layout reads are complete.
      el.style.transform = `translate3d(${x}px,${y}px,0)`;
      if (shown !== lastShown) {
        lastShown = shown;
        el.style.opacity = shown ? '1' : '0';
        el.style.visibility = shown ? 'visible' : 'hidden';
      }
      if (sound && sound.context.state !== 'closed') {
        sound.gain.gain.setTargetAtTime(shown ? (distance > 3 ? 0.014 : 0.005) : 0, sound.context.currentTime, 0.15);
      }

      const projOpacity = projecting ? '1' : '0';
      if (projOpacity !== lastProjOpacity) {
        lastProjOpacity = projOpacity;
        projection.style.opacity = projOpacity;
      }
      if (spaceRect) {
        const nextLeft = `${spaceRect.left + spaceRect.width / 2}px`;
        const nextTop = `${spaceRect.top + spaceRect.height * 0.72}px`;
        if (nextLeft !== lastProjLeft) {
          lastProjLeft = nextLeft;
          projection.style.left = nextLeft;
        }
        if (nextTop !== lastProjTop) {
          lastProjTop = nextTop;
          projection.style.top = nextTop;
        }
      }

      let beamOpacity = 0;
      const logoLight = heroBeam.current;
      logoLight.active = false;
      beam.classList.toggle('is-case-beam', Boolean(caseFlight));
      if (shown && caseFlight?.opacity) {
        drawBeam(caseFlight.aimX, caseFlight.aimY, caseFlight.spread, 14);
        beamOpacity = caseFlight.opacity;
      } else if (
        shown &&
        !entering &&
        !caseFlight &&
        rect &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 0 &&
        rect.top < innerHeight &&
        rect.right > 0 &&
        rect.left < innerWidth
      ) {
        const tx = rect.left + rect.width / 2;
        const ty = rect.top + rect.height / 2;
        const length = Math.hypot(tx - (x + size / 2), ty - (y + size * 0.57));
        const range =
          focus?.kind === 'logo' && !hovering && !selectionActive
            ? Math.hypot(innerWidth, innerHeight)
            : Math.min(420, innerHeight * 0.7);
        if ((ty > y + size * 0.57 + 8 || hovering) && length < range) {
          const spread = hovering
            ? Math.min(180, Math.max(6, rect.width * 0.52))
            : Math.min(180, Math.max(22, rect.width * 0.5 + 10));
          if (focus?.kind === 'logo' && !hovering && !selectionActive && !scanningRef.current) {
            const targetLogoX = logoRect?.width ? logoRect.left + logoRect.width * 0.5 : tx;
            const targetLogoY = logoRect?.height ? logoRect.top + logoRect.height * 0.48 : ty;
            drawBeam(targetLogoX, targetLogoY, spread, Math.min(20, rect.height * 0.45));
            logoLight.active = true;
            logoLight.sourceX = x + size / 2;
            logoLight.sourceY = y + size * 0.57;
            logoLight.targetX = targetLogoX;
            logoLight.targetY = targetLogoY;
            logoLight.spread = spread;
          } else {
            drawBeam(tx, ty, spread, Math.min(20, rect.height * 0.45));
          }
          beamOpacity = 1;
        }
      }
      const nextBeamOpacity = String(beamOpacity);
      if (nextBeamOpacity !== lastBeamOpacity) {
        lastBeamOpacity = nextBeamOpacity;
        beam.style.opacity = nextBeamOpacity;
      }

      let renderMs = 0;
      if (modelRig) {
        if (!reduced) {
          bank = THREE.MathUtils.damp(bank, THREE.MathUtils.clamp(-dx * 0.004, -0.28, 0.28), 5, dt);
          const hitElapsed = Number.isFinite(hitAt) ? (now - hitAt) / 1000 : 3;
          const hitStrength = hitElapsed >= 0 && hitElapsed < 2 ? Math.exp(-hitElapsed * 2) : 0;
          modelRig.rotation.z = bank + Math.sin(hitElapsed * 16) * 0.8 * hitStrength;
          modelRig.rotation.x = Math.sin(hitElapsed * 12) * 0.55 * hitStrength;
          const cameraYaw = Math.atan2(camera.position.x, camera.position.z);
          const yaw =
            caseFlight?.turn === undefined
              ? Math.sin(hitElapsed * 9) * 0.35 * hitStrength
              : cameraYaw + caseFlight.turn;
          modelRig.rotation.y = THREE.MathUtils.damp(modelRig.rotation.y, yaw, 22, dt);
          modelRig.position.y =
            Math.sin(now * 0.003) * 0.04 - Math.sin(Math.min(Math.max(hitElapsed, 0), 2) * 5) * 0.28 * hitStrength;
          if (rotors) {
            const rotorSpeed = 18;
            rotors.leftPivot.rotation.z -= dt * rotorSpeed;
            rotors.rightPivot.rotation.z += dt * rotorSpeed;
          }
        }
        const t0 = performance.now();
        renderer.render(scene, camera);
        renderMs = performance.now() - t0;
      }

      if (renderMs > 28) {
        if (!delayTimer) {
          delayTimer = window.setTimeout(() => {
            delayTimer = 0;
            if (!disposed && !document.hidden && !frame) frame = requestAnimationFrame(draw);
          }, Math.min(200, Math.round(renderMs * 3)));
        }
      } else {
        frame = requestAnimationFrame(draw);
      }
    };

    const onVisibility = () => {
      if (!document.hidden && !disposed && !frame && !delayTimer) {
        clock.start();
        frame = requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    frame = requestAnimationFrame(draw);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(delayTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointerdown', unlockSound, true);
      window.removeEventListener('keydown', unlockSound, true);
      window.removeEventListener('portfolio-drone-hit', onHit);
      window.removeEventListener('portfolio-drone-target', onHoverTarget);
      document.removeEventListener('selectionchange', selectionChange);
      hitTarget.removeEventListener('pointerdown', dragStart);
      hitTarget.removeEventListener('pointermove', dragMove);
      hitTarget.removeEventListener('pointerup', dragEnd);
      hitTarget.removeEventListener('pointercancel', dragEnd);
      hitTarget.removeEventListener('lostpointercapture', dragEnd);
      beam.remove();
      projection.remove();
      if (sound && sound.context.state !== 'closed') sound.context.close().catch(() => {});
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
            Object.values(m).forEach((v) => {
              if (v?.isTexture) v.dispose();
            });
            m.dispose();
          });
        }
      });
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div ref={host} className={'cursor-drone' + (scanning ? ' is-scanning' : '')}>
      <button
        type="button"
        className="drone-hit-target"
        aria-label="Drag or tap the drone"
        onClick={(e) => {
          e.stopPropagation();
          if (e.currentTarget.dataset.dragged === 'true') {
            delete e.currentTarget.dataset.dragged;
            return;
          }
          window.dispatchEvent(new Event('portfolio-drone-hit'));
        }}
      />
    </div>
  );
}
