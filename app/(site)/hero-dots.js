'use client';
import { useEffect, useRef } from 'react';

// Dot fields of the hero (left column and bottom band) drawn on a canvas. Dots near the cursor are pushed
// away and tinted violet, then spring back. Static grid when the user prefers reduced motion.
const GAP = 8;
const RADIUS = 110;

export default function HeroDots({ full = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dots = [], w = 0, h = 0, dpr = 1, raf = 0, mouse = { x: -9999, y: -9999 }, settled = false;

    // Opacity mask: strong on the left edge and along the bottom, fading toward the centre.
    const alphaAt = full ? () => 0.85 : (x, y) => Math.max(Math.max(0, 1 - x / (w * 0.3)) * (y > 100 ? 1 : 0), Math.max(0, (y - (h - 200)) / 200)) * 0.9;

    function layout() {
      const r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      dots = [];
      for (let y = GAP / 2; y < h; y += GAP) for (let x = GAP / 2; x < w; x += GAP) {
        const a = alphaAt(x, y);
        if (a > 0.04) dots.push({ x, y, ox: x, oy: y, vx: 0, vy: 0, a, t: 0 });
      }
      settled = false;
      draw();
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        const hot = d.t;
        ctx.fillStyle = hot > 0.02 ? `rgba(${207 - 68 * hot | 0},${209 - 142 * hot | 0},${204 + 41 * hot | 0},${d.a})` : `rgba(207,209,204,${d.a})`;
        const s = 1.6 + hot * 1.6;
        ctx.fillRect(d.x - s / 2, d.y - s / 2, s, s);
      }
    }

    function step() {
      let moving = false;
      for (const d of dots) {
        const dx = d.ox - mouse.x, dy = d.oy - mouse.y, dist = Math.hypot(dx, dy);
        let tx = d.ox, ty = d.oy, heat = 0;
        if (dist < RADIUS) {
          const f = (1 - dist / RADIUS) ** 2;
          tx += (dx / (dist || 1)) * f * 22; ty += (dy / (dist || 1)) * f * 22; heat = f;
        }
        d.vx = (d.vx + (tx - d.x) * 0.12) * 0.78; d.vy = (d.vy + (ty - d.y) * 0.12) * 0.78;
        d.x += d.vx; d.y += d.vy; d.t += (heat - d.t) * 0.15;
        if (Math.abs(d.vx) + Math.abs(d.vy) > 0.02 || d.t > 0.01) moving = true;
      }
      draw();
      settled = !moving && mouse.x < -1000;
      raf = settled ? 0 : requestAnimationFrame(step);
    }
    const wake = () => { if (!raf && !reduce) raf = requestAnimationFrame(step); };

    const onMove = e => { const r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; wake(); };
    const onLeave = () => { mouse = { x: -9999, y: -9999 }; wake(); };

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(host);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave); };
  }, [full]);

  return <canvas ref={ref} className="hero-dots" aria-hidden="true" />;
}
