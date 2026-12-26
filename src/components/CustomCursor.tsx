import { useEffect, useRef } from 'react';

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  star: boolean;
}

const COLORS = ['#FFE135', '#FF5DB1', '#FFFFFF'];

export function CustomCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -100, y: -100, visible: false, overText: false, clicking: false });

  useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reducedMotion) return;

    document.body.classList.add('km-custom-cursor');
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: TrailParticle[] = [];
    let lastSpawn = 0;

    const spawnBurst = (x: number, y: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 1.4 + Math.random() * 2.8;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          maxLife: 1,
          size: 4 + Math.random() * 5,
          color: COLORS[i % COLORS.length],
          star: i % 2 === 0,
        });
      }
    };

    const onMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const inText =
        Boolean(target?.closest('.monaco-editor')) ||
        target?.tagName === 'TEXTAREA' ||
        (target?.tagName === 'INPUT' && ['text', 'password', 'email', 'number'].includes((target as HTMLInputElement).type));

      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      pointerRef.current.visible = true;
      pointerRef.current.overText = inText;

      const now = performance.now();
      if (!inText && now - lastSpawn > 18 && particles.length < 70) {
        lastSpawn = now;
        particles.push({
          x: e.clientX + (Math.random() - 0.5) * 6,
          y: e.clientY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8 - 0.3,
          life: 1,
          maxLife: 1,
          size: 4.5 + Math.random() * 4.5,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          star: Math.random() > 0.45,
        });
      }
    };

    const onDown = (e: MouseEvent) => {
      pointerRef.current.clicking = true;
      if (!pointerRef.current.overText) {
        spawnBurst(e.clientX, e.clientY, 8);
      }
    };

    const onUp = () => {
      pointerRef.current.clicking = false;
    };

    const onLeave = () => {
      pointerRef.current.visible = false;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    document.addEventListener('mouseleave', onLeave);

    let rafId = 0;
    const drawStar = (x: number, y: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const inner = a + Math.PI / 5;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(inner) * (r * 0.45), y + Math.sin(inner) * (r * 0.45));
      }
      ctx.closePath();
      ctx.fill();
    };

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.032;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life * 0.9;
        ctx.fillStyle = p.color;
        if (p.star) {
          drawStar(p.x, p.y, p.size * p.life);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.7 * p.life, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw custom playful cursor arrow when not over text editor
      const ptr = pointerRef.current;
      if (ptr.visible && !ptr.overText) {
        ctx.save();
        ctx.translate(ptr.x, ptr.y);
        const s = ptr.clicking ? 0.85 : 1;
        ctx.scale(s, s);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 22);
        ctx.lineTo(6.5, 16.5);
        ctx.lineTo(13, 25);
        ctx.lineTo(16.5, 22.5);
        ctx.lineTo(10.5, 14.5);
        ctx.lineTo(18, 13.5);
        ctx.closePath();
        ctx.fillStyle = '#FFE135';
        ctx.strokeStyle = '#0F0F14';
        ctx.lineWidth = 2.6;
        ctx.lineJoin = 'round';
        ctx.fill();
        ctx.stroke();

        // Pink core dot accent
        ctx.beginPath();
        ctx.arc(6.5, 10.5, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FF5DB1';
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.classList.remove('km-custom-cursor');
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[9999]"
    />
  );
}
