import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { BlockColorId } from '../types/game';

export interface BurstCell {
  r: number;
  c: number;
  color: BlockColorId;
}

export interface ParticleLayerHandle {
  emitCells: (cells: BurstCell[], gridSize: number) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rot: number;
  vRot: number;
}

const COLOR_HEX: Record<BlockColorId, string[]> = {
  ruby: ['#fb7185', '#f43f5e', '#ffe4e6'],
  sapphire: ['#60a5fa', '#3b82f6', '#dbeafe'],
  emerald: ['#4ade80', '#10b981', '#dcfce7'],
  amber: ['#fde047', '#f59e0b', '#fef9c3'],
  amethyst: ['#c084fc', '#a855f7', '#f3e8ff'],
  cyan: ['#22d3ee', '#06b6d4', '#cffafe'],
};

export const ParticleLayer = React.forwardRef<
  ParticleLayerHandle,
  { boardPx: number; boardHeight?: number }
>(({ boardPx, boardHeight = boardPx }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  const startLoop = () => {
    if (rafRef.current !== null) return;

    const tick = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const list = particlesRef.current;

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22; // gentle gravity
        p.vx *= 0.98;
        p.rot += p.vRot;
        p.alpha -= 0.028;

        if (p.alpha <= 0) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      if (list.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useImperativeHandle(ref, () => ({
    emitCells: (cells: BurstCell[], gridSize: number) => {
      if (!boardPx || cells.length === 0) return;
      const cellWidth = boardPx / gridSize;
      const cellHeight = boardHeight / 6;
      // Cap particle count so low-end devices stay locked at 60fps
      const perCell = cells.length > 16 ? 4 : 6;

      cells.forEach(({ r, c, color }) => {
        const cx = (c + 0.5) * cellWidth;
        const cy = (r + 0.5) * cellHeight;
        const palette = COLOR_HEX[color] || COLOR_HEX.amber;

        for (let i = 0; i < perCell; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.6 + Math.random() * 4.2;
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * 8,
            y: cy + (Math.random() - 0.5) * 8,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            size: 4 + Math.random() * 5,
            color: palette[i % palette.length],
            alpha: 1,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.25,
          });
        }
      });

      startLoop();
    },
  }));

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={boardPx}
      height={boardHeight}
      className="pointer-events-none absolute inset-0 z-30"
    />
  );
});
