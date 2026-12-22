import { useEffect, useRef } from 'react';

interface GalaxyCanvasProps {
  className?: string;
  density?: number;
}

export function GalaxyCanvas({ className = '', density = 65 }: GalaxyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;

    interface Particle {
      x: number;
      y: number;
      r: number;
      vx: number;
      vy: number;
      alpha: number;
      blue: boolean;
    }

    const particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const init = () => {
      particles.length = 0;
      for (let i = 0; i < density; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.45 + 0.35,
          vx: (Math.random() - 0.5) * 0.14,
          vy: -Math.random() * 0.12 - 0.03,
          alpha: Math.random() * 0.55 + 0.15,
          blue: Math.random() > 0.45,
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric galaxy blue nebula glow
      const g1 = ctx.createRadialGradient(
        width * 0.72,
        height * 0.36,
        20,
        width * 0.72,
        height * 0.36,
        Math.max(width * 0.42, 260),
      );
      g1.addColorStop(0, 'rgba(22, 119, 255, 0.14)');
      g1.addColorStop(0.45, 'rgba(18, 59, 140, 0.08)');
      g1.addColorStop(1, 'rgba(3, 4, 10, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      // Faint orbital planetary arc
      ctx.save();
      ctx.strokeStyle = 'rgba(142, 197, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(width * 0.78, height * 0.42, width * 0.34, height * 0.18, -0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -4) p.y = height + 4;
          if (p.x < -4) p.x = width + 4;
          if (p.x > width + 4) p.x = -4;
        }
        ctx.fillStyle = p.blue
          ? `rgba(142, 197, 255, ${p.alpha})`
          : `rgba(232, 237, 247, ${p.alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    init();
    draw();

    const onResize = () => {
      resize();
      init();
      if (prefersReduced) draw();
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block ${className}`}
    />
  );
}
