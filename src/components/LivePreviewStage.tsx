import { useEffect, useRef, useState } from 'react';
import { Globe, Star } from 'lucide-react';
import type { EvaluationResult, HtmlState, PygameState, TkinterState, TrackId } from '../types';
import { AvatarIcon } from './AvatarIcon';
import { soundEngine } from '../audio/soundEngine';

interface LivePreviewStageProps {
  track: TrackId;
  avatarId: string;
  evaluation: EvaluationResult | null;
  livePreviewLabel: string;
  consoleOutputLabel: string;
}

function PygameCanvas({ state }: { state: PygameState }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let x = state.spriteX;
    let y = state.spriteY;
    let vx = state.speedX;
    let vy = state.speedY;
    let rafId = 0;

    const drawStar = (cx: number, cy: number, r: number, color: string) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const inner = a + Math.PI / 5;
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(inner) * (r * 0.45), cy + Math.sin(inner) * (r * 0.45));
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.strokeStyle = '#0F0F14';
      ctx.lineWidth = 4;
      ctx.fill();
      ctx.stroke();
    };

    const tick = () => {
      const s = stateRef.current;
      const w = canvas.width;
      const h = canvas.height;
      const r = s.spriteSize;

      if (s.bouncing) {
        if (Math.abs(vx) < 0.1) vx = s.speedX;
        if (Math.abs(vy) < 0.1) vy = s.speedY;
        x += vx;
        y += vy;
        if (x - r < 8) { x = 8 + r; vx = Math.abs(vx); }
        if (x + r > w - 8) { x = w - 8 - r; vx = -Math.abs(vx); }
        if (y - r < 8) { y = 8 + r; vy = Math.abs(vy); }
        if (y + r > h - 8) { y = h - 8 - r; vy = -Math.abs(vy); }
      } else {
        x = s.spriteX;
        y = s.spriteY;
      }

      ctx.fillStyle = s.bgColor;
      ctx.fillRect(0, 0, w, h);

      // Subtle arena grid
      ctx.strokeStyle = s.bgColor === '#FFFFFF' ? 'rgba(15,15,20,0.08)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Draw Hero Sprite
      if (s.shape === 'square') {
        ctx.fillStyle = s.spriteColor;
        ctx.strokeStyle = '#0F0F14';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(x - r, y - r, r * 2, r * 2, 10);
        ctx.fill();
        ctx.stroke();
      } else if (s.shape === 'star') {
        drawStar(x, y, r, s.spriteColor);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = s.spriteColor;
        ctx.strokeStyle = '#0F0F14';
        ctx.lineWidth = 4;
        ctx.fill();
        ctx.stroke();
      }

      // Friendly eyes on hero
      ctx.fillStyle = '#0F0F14';
      ctx.beginPath();
      ctx.arc(x - r * 0.25, y - r * 0.1, Math.max(2.5, r * 0.1), 0, Math.PI * 2);
      ctx.arc(x + r * 0.25, y - r * 0.1, Math.max(2.5, r * 0.1), 0, Math.PI * 2);
      ctx.fill();

      // Scoreboard HUD
      if (s.score > 0) {
        ctx.fillStyle = '#0F0F14';
        ctx.beginPath();
        ctx.roundRect(10, 10, 118, 30, 8);
        ctx.fill();
        ctx.fillStyle = '#FFE135';
        ctx.font = 'bold 15px Fredoka One, sans-serif';
        ctx.fillText(`SCORE: ${s.score}`, 20, 30);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [state.speedX, state.speedY, state.bouncing, state.spriteX, state.spriteY]);

  return (
    <canvas
      ref={canvasRef}
      width={340}
      height={220}
      data-testid="pygame-canvas"
      className="w-full max-w-[380px] h-auto rounded-2xl border-4 border-white/25 shadow-[0_6px_0_#09090D]"
    />
  );
}

function TkinterPreview({ state }: { state: TkinterState }) {
  const [clicks, setClicks] = useState(0);
  const [entryText, setEntryText] = useState('');

  return (
    <div
      className="w-full max-w-[360px] rounded-2xl border-4 border-[#0F0F14] overflow-hidden shadow-[0_8px_0_#09090D]"
      data-testid="tkinter-preview"
    >
      {/* Window Title Bar */}
      <div className="bg-[#0F0F14] text-white px-3.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#FF5DB1]" />
          <span className="w-3 h-3 rounded-full bg-[#FFE135]" />
          <span className="w-3 h-3 rounded-full bg-white" />
        </div>
        <div className="text-xs sm:text-sm truncate font-fredoka">{state.title}</div>
        <div className="w-8" />
      </div>

      {/* Window Body */}
      <div
        className="min-h-[180px] p-5 flex flex-col items-center justify-center gap-3 transition-colors duration-300"
        style={{ backgroundColor: state.bgColor }}
      >
        {state.widgets.length === 0 && (
          <div className="text-xs font-fredoka-body text-[#0F0F14]/60 text-center">
            Add a tk.Label, tk.Entry, or tk.Button to see it here!
          </div>
        )}
        {state.widgets.map((w, idx) => {
          if (w.type === 'Label') {
            return (
              <div
                key={`lbl-${idx}`}
                className="text-base font-bold text-[#0F0F14] px-2 text-center animate-km-pop"
                style={{ color: w.fg || '#0F0F14' }}
              >
                {w.text}
              </div>
            );
          }
          if (w.type === 'Entry') {
            return (
              <input
                key={`ent-${idx}`}
                type="text"
                value={entryText}
                onChange={(e) => setEntryText(e.target.value)}
                placeholder="Type hero name..."
                className="w-full max-w-[210px] rounded-lg border-3 border-[#0F0F14] bg-white px-3 py-1.5 text-sm text-[#0F0F14] font-fredoka-body outline-none focus:ring-2 focus:ring-[#FF5DB1]"
              />
            );
          }
          return (
            <button
              key={`btn-${idx}`}
              type="button"
              onClick={() => {
                soundEngine.playButton();
                setClicks((c) => c + 1);
              }}
              className="btn-3d rounded-xl px-5 py-2 text-sm border-3 border-[#0F0F14] shadow-[0_4px_0_#0F0F14] active:translate-y-1 cursor-pointer"
              style={{
                backgroundColor: w.bg || '#FFE135',
                color: w.bg === '#111118' || w.bg === '#FF5DB1' ? '#FFFFFF' : '#0F0F14',
              }}
            >
              {w.text || '(empty button)'}
            </button>
          );
        })}
        {clicks > 0 && (
          <div className="text-xs font-bold text-[#0F0F14]/75 font-fredoka-body">
            Button clicked {clicks} {clicks === 1 ? 'time' : 'times'}!
          </div>
        )}
      </div>
    </div>
  );
}

function HtmlBrowserPreview({ state }: { state: HtmlState }) {
  const [clicks, setClicks] = useState(0);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const isDarkBg = state.bgColor.toLowerCase() === '#111118' || state.bgColor.toLowerCase() === '#a855f7' || state.bgColor.toLowerCase() === '#3b82f6';
  const defaultFg = isDarkBg ? '#FFFFFF' : '#0F0F14';

  return (
    <div
      className="w-full max-w-[380px] rounded-2xl border-4 border-[#0F0F14] overflow-hidden shadow-[0_8px_0_#09090D]"
      data-testid="html-preview"
    >
      {/* Mini Browser Address Bar */}
      <div className="bg-[#0F0F14] text-white px-3 py-2 flex items-center gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF5DB1]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#FFE135]" />
          <span className="w-2.5 h-2.5 rounded-full bg-white" />
        </div>
        <div className="flex-1 bg-[#1C1C28] rounded-lg px-2.5 py-1 text-[11px] font-code text-[#FFE135] flex items-center gap-1.5 truncate">
          <Globe className="w-3 h-3 text-[#FF5DB1] shrink-0" />
          <span className="truncate">kidsmodo://{state.pageTitle}</span>
        </div>
      </div>

      {/* Rendered Safe Web Page Body */}
      <div
        className="min-h-[190px] p-4 flex flex-col items-start justify-start gap-2.5 transition-colors duration-300 text-left"
        style={{ backgroundColor: state.bgColor, color: defaultFg }}
      >
        {state.elements.length === 0 && (
          <div className="w-full text-center text-xs font-fredoka-body opacity-65 py-10">
            Write HTML tags like &lt;h1&gt;, &lt;p&gt;, &lt;ul&gt;, or &lt;button&gt; to see your live web page!
          </div>
        )}
        {state.elements.map((el, idx) => {
          const styleColor = el.textColor || defaultFg;
          if (el.tag === 'h1') {
            return (
              <h1
                key={`html-${idx}`}
                className="text-xl sm:text-2xl font-bold leading-tight animate-km-pop"
                style={{ color: styleColor }}
              >
                {el.text || '(empty <h1>)'}
              </h1>
            );
          }
          if (el.tag === 'h2') {
            return (
              <h2
                key={`html-${idx}`}
                className="text-lg font-bold leading-tight animate-km-pop"
                style={{ color: styleColor }}
              >
                {el.text || '(empty <h2>)'}
              </h2>
            );
          }
          if (el.tag === 'p') {
            return (
              <p
                key={`html-${idx}`}
                className="text-sm font-fredoka-body leading-snug"
                style={{ color: styleColor }}
              >
                {el.text || '(empty <p>)'}
              </p>
            );
          }
          if (el.tag === 'strong') {
            return (
              <strong key={`html-${idx}`} className="text-sm font-bold" style={{ color: styleColor }}>
                {el.text}
              </strong>
            );
          }
          if (el.tag === 'li') {
            return (
              <div key={`html-${idx}`} className="flex items-center gap-2 text-sm font-fredoka-body pl-1" style={{ color: styleColor }}>
                <span className="w-2 h-2 rounded-full bg-[#FF5DB1] shrink-0" />
                <span>{el.text || '(empty item)'}</span>
              </div>
            );
          }
          if (el.tag === 'a') {
            return (
              <span
                key={`html-${idx}`}
                className="inline-flex items-center gap-1 text-sm font-bold underline decoration-2 text-[#0F0F14] bg-[#FFE135] px-2.5 py-1 rounded-lg border-2 border-[#0F0F14]"
              >
                {el.text || '(empty link)'}
                {el.href && <span className="text-[10px] opacity-70 font-code">↗</span>}
              </span>
            );
          }
          if (el.tag === 'input') {
            return (
              <input
                key={`html-${idx}`}
                type="text"
                value={inputs[idx] || ''}
                onChange={(e) => setInputs((prev) => ({ ...prev, [idx]: e.target.value }))}
                placeholder={el.text || 'Type here...'}
                className="w-full max-w-[240px] rounded-lg border-2 border-[#0F0F14] bg-white px-2.5 py-1.5 text-xs text-[#0F0F14] font-fredoka-body outline-none focus:ring-2 focus:ring-[#FF5DB1]"
              />
            );
          }
          return (
            <button
              key={`html-${idx}`}
              type="button"
              onClick={() => {
                soundEngine.playButton();
                setClicks((c) => c + 1);
              }}
              className="btn-3d rounded-xl px-4 py-1.5 text-xs sm:text-sm border-3 border-[#0F0F14] shadow-[0_3px_0_#0F0F14] cursor-pointer"
              style={{
                backgroundColor: el.bgColor || '#FF5DB1',
                color: el.textColor || '#FFFFFF',
              }}
            >
              {el.text || '(empty button)'}
            </button>
          );
        })}
        {clicks > 0 && (
          <div className="text-[11px] font-bold font-fredoka-body opacity-80">
            Web button clicked {clicks} {clicks === 1 ? 'time' : 'times'}!
          </div>
        )}
      </div>
    </div>
  );
}

export function LivePreviewStage({
  track,
  avatarId,
  evaluation,
  livePreviewLabel,
  consoleOutputLabel,
}: LivePreviewStageProps) {
  const defaultPygame: PygameState = {
    bgColor: '#111118',
    spriteColor: '#FFE135',
    spriteSize: 24,
    spriteX: 170,
    spriteY: 110,
    speedX: 0,
    speedY: 0,
    score: 0,
    shape: 'circle',
    bouncing: false,
  };

  const defaultTkinter: TkinterState = {
    title: 'Untitled',
    bgColor: '#FFFFFF',
    width: 300,
    height: 200,
    widgets: [],
  };

  const defaultHtml: HtmlState = {
    pageTitle: 'my-page.html',
    bgColor: '#FFFFFF',
    elements: [],
  };

  const steps = Math.min(6, Math.max(0, evaluation?.robotSteps ?? 0));
  const collected = evaluation?.itemsCollected ?? [];

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Interactive Stage Box */}
      <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4 flex flex-col items-center justify-center shadow-[0_8px_0_#09090D] min-h-[270px]">
        <div className="w-full flex items-center justify-between mb-3">
          <span className="text-xs text-[#FFE135] uppercase tracking-wider">{livePreviewLabel}</span>
          {evaluation?.passed && (
            <span className="text-xs text-[#0F0F14] bg-[#FFE135] px-2.5 py-0.5 rounded-full border-2 border-[#0F0F14] animate-km-squish">
              PASS
            </span>
          )}
        </div>

        {track === 'pygame' ? (
          <PygameCanvas state={evaluation?.pygameState || defaultPygame} />
        ) : track === 'tkinter' ? (
          <TkinterPreview state={evaluation?.tkinterState || defaultTkinter} />
        ) : track === 'html' ? (
          <HtmlBrowserPreview state={evaluation?.htmlState || defaultHtml} />
        ) : (
          <div className="w-full flex flex-col items-center gap-4 py-2">
            {/* Speech Bubble */}
            <div className="bg-white text-[#0F0F14] border-3 border-[#0F0F14] rounded-2xl px-4 py-2 text-sm sm:text-base font-bold shadow-[0_4px_0_#0F0F14] min-h-[42px] flex items-center justify-center">
              {evaluation?.robotMessage || 'Press Run Code to wake me up!'}
            </div>

            {/* Stepping Track */}
            <div className="w-full max-w-[360px] bg-[#0F0F14] border-3 border-white/15 rounded-2xl p-3 relative">
              <div className="grid grid-cols-7 gap-1.5 items-center">
                {Array.from({ length: 7 }, (_, i) => (
                  <div
                    key={i}
                    className={`h-10 rounded-lg border-2 flex items-center justify-center transition-colors ${
                      i <= steps ? 'bg-[#FFE135]/20 border-[#FFE135]' : 'bg-[#1C1C28] border-white/10'
                    }`}
                  >
                    {i === steps ? (
                      <div className="animate-km-squish">
                        <AvatarIcon id={avatarId} size={32} />
                      </div>
                    ) : i === 6 ? (
                      <Star className="w-5 h-5 text-[#FF5DB1] fill-[#FF5DB1]" />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            {/* Collected Items */}
            {collected.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {collected.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="bg-[#FF5DB1] text-white border-2 border-[#0F0F14] rounded-xl px-2.5 py-1 text-xs animate-km-pop"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Console Output Box */}
      <div className="bg-[#0F0F14] border-4 border-[#0F0F14] rounded-3xl p-4 flex-1 min-h-[120px]">
        <div className="text-xs text-[#FF5DB1] mb-2">{consoleOutputLabel}</div>
        <div className="font-code text-xs sm:text-sm space-y-1 max-h-[130px] overflow-y-auto">
          {!evaluation && <div className="text-white/45">Output will appear when you run your code.</div>}
          {evaluation?.logs.map((line, i) => (
            <div key={i} className="text-[#FFE135] break-words">
              &gt; {line}
            </div>
          ))}
          {evaluation?.errorMessage && (
            <div className="text-[#FF5DB1] pt-1 font-fredoka-body text-sm">
              {evaluation.errorMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
