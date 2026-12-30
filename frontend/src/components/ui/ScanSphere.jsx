import React, { useEffect, useRef } from 'react';

/**
 * A slowly rotating 3D sphere of points behind the link checker.
 *
 * Each check sends one scan plane down through it, and the points it passes
 * take the colour of the result. Decorative only: the panel says the same
 * thing in words, so this is hidden from assistive technology.
 *
 * Plain canvas with a small perspective projection rather than a 3D library.
 * It stops when it is off screen or the tab is hidden, and draws one still
 * frame under `prefers-reduced-motion`.
 */
const POINT_COUNT = 760;
const LINK_COUNT = 7;
const CAMERA = 3.2;
const SWEEP_SECONDS = 1.4;
const COLOR_TOKENS = {
  Low: '--text-muted',
  Medium: '--sev-medium',
  High: '--sev-high',
  Critical: '--sev-critical',
};

/** Evenly spread points on a unit sphere (Fibonacci lattice). */
const POINTS = Array.from({ length: POINT_COUNT }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / POINT_COUNT;
  const ring = Math.sqrt(1 - y * y);
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  return { x: Math.cos(angle) * ring, y, z: Math.sin(angle) * ring };
});

/** Arcs between points, lifted off the surface at their midpoint. */
const ARCS = Array.from({ length: LINK_COUNT }, (_, i) => {
  const a = POINTS[(i * 97 + 60) % POINT_COUNT];
  // The point closest to 57 degrees away, so every arc is a similar length.
  const b = POINTS.reduce((best, p) => {
    const off = (q) => Math.abs(a.x * q.x + a.y * q.y + a.z * q.z - 0.54);
    return off(p) < off(best) ? p : best;
  });
  const steps = 28;
  return Array.from({ length: steps + 1 }, (_unused, s) => {
    const t = s / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const z = a.z + (b.z - a.z) * t;
    const lift = (1 + 0.16 * Math.sin(Math.PI * t)) / (Math.hypot(x, y, z) || 1);
    return { x: x * lift, y: y * lift, z: z * lift };
  });
});

/** `checks` counts the checks made so far. Each change starts one sweep. */
export default function ScanSphere({ level = 'Low', checks = 0 }) {
  const canvasRef = useRef(null);
  const levelRef = useRef(level);
  const sweepRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let size = 0;
    let frame = 0;
    let last = 0;
    let time = 2.2;
    let onScreen = true;
    let colors = {};
    let shown = levelRef.current;
    let next = shown;
    let sweep = 1; // 0 at the top of the sphere, 1 when the sweep is over.
    const pointer = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };

    const readColors = () => {
      const css = getComputedStyle(document.body);
      const get = (name) => css.getPropertyValue(name).trim();
      colors = { line: get('--accent-text') };
      for (const [name, token] of Object.entries(COLOR_TOKENS)) colors[name] = get(token);
    };

    const draw = () => {
      const dpr = canvas.width / size || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const spin = time * 0.16 + tilt.x;
      const lean = 0.36 + tilt.y;
      const [cs, ss, cl, sl] = [Math.cos(spin), Math.sin(spin), Math.cos(lean), Math.sin(lean)];
      const half = size / 2;
      const radius = size * 0.37;

      const project = (p) => {
        const x = p.x * cs + p.z * ss;
        const z = p.z * cs - p.x * ss;
        const y2 = p.y * cl - z * sl;
        const z2 = p.y * sl + z * cl;
        const scale = CAMERA / (CAMERA - z2);
        return { x: half + x * radius * scale, y: half - y2 * radius * scale, scale, near: (z2 + 1) / 2 };
      };

      const sweeping = sweep < 1;
      const scanY = 1.1 - sweep * 2.2;

      for (const p of POINTS) {
        const q = project(p);
        const hit = sweeping ? Math.max(0, 1 - Math.abs(p.y - scanY) / 0.16) : 0;
        const r = (1.2 + q.near * 1.9) * q.scale * (1 + hit * 0.9);
        ctx.globalAlpha = Math.min(1, 0.14 + q.near * 0.66 + hit * 0.6);
        ctx.fillStyle = colors[p.y > scanY ? next : shown];
        ctx.fillRect(q.x - r / 2, q.y - r / 2, r, r);
      }

      ctx.strokeStyle = colors.line;
      ctx.fillStyle = colors.line;
      ctx.lineWidth = 1;
      for (const arc of ARCS) {
        const path = arc.map(project);
        ctx.globalAlpha = 0.08 + path[14].near * 0.3;
        ctx.beginPath();
        path.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        ctx.stroke();
      }

      // The scan plane, drawn where it cuts the sphere.
      const slice = sweeping ? Math.sqrt(Math.max(0, 1 - scanY * scanY)) * 1.05 : 0;
      if (slice > 0.05) {
        ctx.beginPath();
        for (let i = 0; i <= 64; i += 1) {
          const a = (i / 64) * Math.PI * 2;
          const q = project({ x: Math.cos(a) * slice, y: scanY, z: Math.sin(a) * slice });
          if (i) ctx.lineTo(q.x, q.y);
          else ctx.moveTo(q.x, q.y);
        }
        ctx.globalAlpha = 0.07;
        ctx.fill();
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      if (sweep < 1) {
        sweep = Math.min(1, sweep + dt / SWEEP_SECONDS);
        if (sweep === 1) shown = next;
      }
      tilt.x += (pointer.x * 0.5 - tilt.x) * Math.min(1, dt * 4);
      tilt.y += (pointer.y * 0.3 - tilt.y) * Math.min(1, dt * 4);
      draw();
      frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      if (reduced.matches) draw();
      else if (onScreen && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = () => {
      size = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = canvas.width;
      if (size) draw();
    };

    const onPointer = (e) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };

    sweepRef.current = () => {
      shown = next;
      next = levelRef.current;
      sweep = reduced.matches ? 1 : 0;
      if (reduced.matches) {
        shown = next;
        if (size) draw();
      }
    };

    readColors();
    const resizer = new ResizeObserver(resize);
    resizer.observe(canvas);
    const viewer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    viewer.observe(canvas);
    // The theme is a class on <body>, and public pages add `data-surface`.
    const themer = new MutationObserver(() => {
      readColors();
      if (size) draw();
    });
    themer.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-surface'] });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    window.addEventListener('pointermove', onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      viewer.disconnect();
      themer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  useEffect(() => {
    levelRef.current = level;
    if (checks > 0) sweepRef.current?.();
  }, [level, checks]);

  return <canvas ref={canvasRef} className="scan-sphere" aria-hidden="true" />;
}
