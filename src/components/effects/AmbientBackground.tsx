import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface AmbientBackgroundProps {
  tone?: 'navy' | 'surface';
  network?: boolean;
  grid?: boolean;
  fade?: boolean;
  className?: string;
}

/**
 * Ambient backdrop used behind hero and feature sections: a slowly drifting
 * mesh gradient, optional grid, an optional fading edge and a lightweight
 * canvas of drifting dots that link up to represent citizens connecting with
 * problem solvers. Everything animates on the compositor or a throttled
 * canvas, and collapses to a static frame when reduced motion is requested.
 */
export function AmbientBackground({
  tone = 'navy',
  network = false,
  grid = false,
  fade = true,
  className,
}: AmbientBackgroundProps) {
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-500',
          tone === 'navy' ? 'opacity-100' : 'opacity-80',
        )}
      >
        <span className="absolute -left-[12%] -top-[26%] h-[40rem] w-[40rem] animate-aurora rounded-full bg-brand-500/25 blur-[120px] dark:bg-brand-500/15" />
        <span className="absolute -right-[16%] top-[2%] h-[34rem] w-[34rem] animate-aurora rounded-full bg-teal-500/20 blur-[130px] [animation-delay:-8s] dark:bg-teal-500/12" />
        <span className="absolute -bottom-[30%] left-[18%] h-[36rem] w-[36rem] animate-aurora rounded-full bg-sky-500/15 blur-[140px] [animation-delay:-16s] dark:bg-sky-500/10" />
      </div>

      {grid ? (
        <div
          className={cn(
            'absolute inset-0',
            tone === 'navy' ? 'bg-grid-dark opacity-60' : 'bg-grid-light opacity-70',
          )}
        />
      ) : null}

      {network ? <NetworkCanvas /> : null}

      {fade ? (
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b to-transparent',
            tone === 'navy' ? 'from-transparent via-transparent to-navy-950/60' : 'from-transparent via-transparent to-surface',
          )}
        />
      ) : null}
    </div>
  );
}

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const MAX_LINK = 132;
const FPS_INTERVAL = 1000 / 30;

function NetworkCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let nodes: Node[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let visible = true;
    let dotColor = '110, 231, 196';
    let linkColor = '45, 212, 191';

    const readColors = () => {
      const styles = getComputedStyle(document.documentElement);
      const rgbTriplet = (name: string, fallback: string) => {
        const raw = styles.getPropertyValue(name).trim();
        return raw ? raw.split(/\s+/).join(', ') : fallback;
      };
      dotColor = rgbTriplet('--c-brand-300', dotColor);
      linkColor = rgbTriplet('--c-teal-400', linkColor);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * ratio));
      canvas.height = Math.max(1, Math.floor(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const count = Math.max(16, Math.min(56, Math.round((width * height) / 26000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: 0.9 + Math.random() * 1.5,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance > MAX_LINK) continue;
          const alpha = (1 - distance / MAX_LINK) * 0.22;
          ctx.strokeStyle = `rgba(${linkColor}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (const node of nodes) {
        ctx.fillStyle = `rgba(${dotColor}, 0.6)`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const step = (time: number) => {
      frame = window.requestAnimationFrame(step);
      if (!visible) return;
      if (time - last < FPS_INTERVAL) return;
      last = time;

      for (const node of nodes) {
        node.x += node.vx;
        node.y += node.vy;
        if (node.x < -12) node.x = width + 12;
        else if (node.x > width + 12) node.x = -12;
        if (node.y < -12) node.y = height + 12;
        else if (node.y > height + 12) node.y = -12;
      }
      draw();
    };

    const start = () => {
      resize();
      readColors();
      draw();
      if (!reduced) {
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(step);
      }
    };

    const handleResize = () => {
      start();
    };

    start();

    window.addEventListener('resize', handleResize);

    let intersection: IntersectionObserver | undefined;
    if ('IntersectionObserver' in window) {
      intersection = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0 },
      );
      intersection.observe(canvas);
    }

    const themeObserver = new MutationObserver(() => {
      readColors();
      draw();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
      intersection?.disconnect();
      themeObserver.disconnect();
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-70" />;
}
