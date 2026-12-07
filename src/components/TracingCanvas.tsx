import { UiIcon } from './UiIcon';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { evaluateStrokeProgress, getPointAtProgress, isNearStrokeStart } from '../engine/tracingEngine';
import type { StrokePath, StrokePoint, TracingCanvasProps } from '../types/game';

interface InkStroke {
  points: StrokePoint[];
  color: string;
  accuracy: number;
}

interface Sparkle extends StrokePoint {
  born: number;
  drift: number;
  color: string;
  shape: string;
}

const pencilStep = 2400;
const sparkleLifetime = 550;
const buttonClass = 'min-h-11 rounded-2xl px-3 py-2 text-sm font-bold sm:min-h-12 sm:px-5 sm:text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4';

function drawLine(ctx: CanvasRenderingContext2D, points: StrokePoint[], color: string | CanvasGradient, width: number) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 1) ctx.lineTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawInk(ctx: CanvasRenderingContext2D, { points, color }: InkStroke) {
  if (color !== 'rainbow' || points.length < 2) {
    drawLine(ctx, points, color === 'rainbow' ? '#f05e79' : color, 4.6);
    return;
  }

  let traveled = 0;
  const rainbow = (length: number) => `hsl(${(length * 5) % 360}, 82%, 58%)`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const span = Math.hypot(b.x - a.x, b.y - a.y);
    if (span === 0) continue;
    const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    const steps = Math.ceil(span / 8);
    for (let step = 0; step <= steps; step++) {
      gradient.addColorStop(step / steps, rainbow(traveled + span * step / steps));
    }
    drawLine(ctx, [a, b], gradient, 4.6);
    traveled += span;
  }
}

function drawPaper(ctx: CanvasRenderingContext2D, strokes: StrokePath[], accentColor: string) {
  // 深色柔和繪本黑板底色，讓文字外框、虛線筆順與七彩蠟筆筆跡高對比清晰可見
  const paper = ctx.createLinearGradient(0, 0, 100, 100);
  paper.addColorStop(0, '#252D52');
  paper.addColorStop(1, '#1A203D');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 100, 100);
  ctx.strokeStyle = 'rgba(205, 220, 255, 0.28)';
  ctx.lineWidth = 0.45;
  ctx.strokeRect(5, 5, 90, 90);
  ctx.setLineDash([1.3, 2]);
  drawLine(ctx, [{ x: 5, y: 5 }, { x: 95, y: 95 }], 'rgba(205, 220, 255, 0.16)', 0.35);
  drawLine(ctx, [{ x: 95, y: 5 }, { x: 5, y: 95 }], 'rgba(205, 220, 255, 0.16)', 0.35);
  drawLine(ctx, [{ x: 50, y: 5 }, { x: 50, y: 95 }], 'rgba(205, 220, 255, 0.28)', 0.45);
  drawLine(ctx, [{ x: 5, y: 50 }, { x: 95, y: 50 }], 'rgba(205, 220, 255, 0.28)', 0.45);
  ctx.setLineDash([]);
  // 直接以筆畫路徑繪製高對比清晰描紅字槽（外框亮色輪廓＋深藍內槽），確保跨裝置與虛線 100% 貼合
  ctx.save();
  ctx.globalAlpha = 0.88;
  for (const stroke of strokes) {
    drawLine(ctx, stroke.points, '#FFF4DC', 14.2);
  }
  ctx.globalAlpha = 0.55;
  for (const stroke of strokes) {
    drawLine(ctx, stroke.points, accentColor, 12.2);
  }
  ctx.globalAlpha = 0.94;
  for (const stroke of strokes) {
    drawLine(ctx, stroke.points, '#2B345E', 10.2);
  }
  ctx.restore();
}

/** 以純向量繪製五角星，避免 iOS Safari 在 Canvas 縮放時 Emoji fillText 座標偏移 */
function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke?: string,
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
}

/** 以純向量繪製示範小鉛筆（筆尖精準對齊 tip.x, tip.y，跨裝置零偏移） */
function drawVectorPencil(ctx: CanvasRenderingContext2D, tipX: number, tipY: number) {
  ctx.save();
  ctx.translate(tipX, tipY);
  // 靠近右邊界時向左傾，否則向右傾，避免超出畫布
  const dir = tipX > 82 ? -1 : 1;
  ctx.scale(dir, 1);
  ctx.rotate(-Math.PI / 4);
  // 筆芯（精準對齊原點 0,0）
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(2.4, -1.2);
  ctx.lineTo(2.4, 1.2);
  ctx.closePath();
  ctx.fillStyle = '#4A3728';
  ctx.fill();
  // 木頭錐部
  ctx.beginPath();
  ctx.moveTo(2.2, -1.1);
  ctx.lineTo(5.2, -2.6);
  ctx.lineTo(5.2, 2.6);
  ctx.lineTo(2.2, 1.1);
  ctx.closePath();
  ctx.fillStyle = '#F7D7A8';
  ctx.fill();
  // 黃色筆身
  ctx.fillStyle = '#FFC845';
  ctx.fillRect(5.0, -2.6, 8.8, 5.2);
  // 銀色金屬環
  ctx.fillStyle = '#D9DEE7';
  ctx.fillRect(13.8, -2.6, 1.6, 5.2);
  // 粉紅橡皮擦
  ctx.beginPath();
  ctx.roundRect(15.3, -2.6, 2.8, 5.2, [0, 1.4, 1.4, 0]);
  ctx.fillStyle = '#FF8FAB';
  ctx.fill();
  ctx.restore();
}

function drawGuide(ctx: CanvasRenderingContext2D, stroke: StrokePath, color: string, pulse: number) {
  const start = stroke.points[0];
  if (!start) return;
  // 取起筆前段（0.06 -> 0.14）計算出發方向，避免一筆多轉折的注音（如ㄅ、ㄋ、ㄣ）箭頭歪斜
  const a = getPointAtProgress(stroke, 0.06);
  const b = getPointAtProgress(stroke, 0.14);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = ctx.canvas.width * 0.02;
  if (a.x !== b.x || a.y !== b.y) {
    ctx.translate(b.x, b.y);
    ctx.rotate(angle);
    drawLine(ctx, [{ x: -4.2, y: -2.6 }, { x: 0, y: 0 }, { x: -4.2, y: 2.6 }], color, 1.7);
  }
  ctx.restore();

  // 起點脈動光環與純向量金黃星星（精準位於 start.x, start.y）
  ctx.save();
  ctx.beginPath();
  ctx.arc(start.x, start.y, 4.8 + pulse * 2.2, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 209, 102, ${0.36 - pulse * 0.16})`;
  ctx.fill();

  ctx.shadowColor = '#ffbf44';
  ctx.shadowBlur = ctx.canvas.width * (0.012 + pulse * 0.015);
  const outerR = 4.2 + pulse * 0.9;
  drawStar(ctx, start.x, start.y, outerR, outerR * 0.48, '#FFD166', '#FFFFFF');
  ctx.restore();
}

function drawDemo(ctx: CanvasRenderingContext2D, strokes: StrokePath[], elapsed: number, color: string) {
  const index = Math.floor(elapsed / pencilStep);
  const progress = Math.min(1, (elapsed % pencilStep) / (pencilStep - 400));
  for (let i = 0; i < index; i++) drawLine(ctx, strokes[i].points, color, 3.1);
  const stroke = strokes[index];
  if (!stroke?.points.length) return;

  const tip = getPointAtProgress(stroke, progress);
  const points: StrokePoint[] = [];
  const sampleCount = Math.ceil(progress * 72);
  for (let i = 0; i < sampleCount; i++) points.push(getPointAtProgress(stroke, i / 72));
  points.push(tip);
  drawLine(ctx, points, color, 3.1);

  drawVectorPencil(ctx, tip.x, tip.y);
}

function pointerPoint(event: PointerEvent<HTMLCanvasElement>): StrokePoint {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  const normalize = (value: number, size: number) => Math.max(0, Math.min(100, value / (size || 1) * 100));
  return { x: normalize(event.clientX - left, width), y: normalize(event.clientY - top, height) };
}

function TracingBoard({
  strokes, symbol, accentColor, brushColor, onStrokeComplete, onAllStrokesComplete, onDrawMove, onStrokeStart,
}: TracingCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const completed = useRef<InkStroke[]>([]);
  const draft = useRef<InkStroke | null>(null);
  const pointer = useRef<number | null>(null);
  const sparkles = useRef<Sparkle[]>([]);
  const demoStart = useRef<number | null>(null);
  const [step, setStep] = useState(0);
  const [hasDemo, setHasDemo] = useState(false);
  const [showStartHint, setShowStartHint] = useState(false);

  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext('2d');
    if (!surface || !ctx) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number;
    let cssSize = surface.clientWidth;
    let lastInk: InkStroke[] | undefined;
    let lastDraft: InkStroke | null | undefined;
    let lastPointCount = 0;
    let wasAnimated = false;
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(([entry]) => {
      cssSize = entry.contentRect.width;
    });
    observer?.observe(surface);

    const paint = (now: number) => {
      const pixels = Math.max(1, Math.round((observer ? cssSize : surface.clientWidth) * (window.devicePixelRatio || 1)));
      const resized = surface.width !== pixels || surface.height !== pixels;
      const ink = completed.current;
      const active = draft.current;
      const pointCount = active?.points.length ?? 0;
      const index = ink.length;
      const elapsed = demoStart.current === null ? null : now - demoStart.current;
      if (elapsed !== null && elapsed >= strokes.length * pencilStep) demoStart.current = null;
      const demonstrating = elapsed !== null && demoStart.current !== null;
      const animated = demonstrating || sparkles.current.length > 0 || (!active && index < strokes.length && !motion.matches);
      frame = window.requestAnimationFrame(paint);
      if (!resized && !animated && !wasAnimated && ink === lastInk && active === lastDraft && pointCount === lastPointCount) return;
      lastInk = ink;
      lastDraft = active;
      lastPointCount = pointCount;
      wasAnimated = animated;

      if (resized) {
        surface.width = pixels;
        surface.height = pixels;
      }
      ctx.setTransform(pixels / 100, 0, 0, pixels / 100, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      drawPaper(ctx, strokes, accentColor);

      ctx.setLineDash([1.1, 2.6]);
      for (let i = demonstrating ? 0 : index; i < strokes.length; i++) {
        drawLine(ctx, strokes[i].points, i === index ? accentColor : '#c9a78e', i === index ? 1.35 : 0.85);
      }
      ctx.setLineDash([]);

      if (demonstrating) {
        drawDemo(ctx, strokes, Math.max(0, elapsed), accentColor);
      } else {
        for (const stroke of ink) drawInk(ctx, stroke);
        if (active) drawInk(ctx, active);
        if (!active && strokes[index]) {
          drawGuide(ctx, strokes[index], accentColor, motion.matches ? 0.5 : (1 + Math.sin(now / 210)) / 2);
        }
      }

      sparkles.current = sparkles.current.filter(({ born }) => now - born < sparkleLifetime);
      ctx.save();
      for (const sparkle of sparkles.current) {
        const age = Math.max(0, (now - sparkle.born) / sparkleLifetime);
        ctx.globalAlpha = 1 - age;
        const sx = sparkle.x + sparkle.drift * age;
        const sy = sparkle.y - age * 8;
        const r = (1 - age * 0.4) * 2.2;
        drawStar(ctx, sx, sy, r, r * 0.45, sparkle.color);
      }
      ctx.restore();
    };

    frame = window.requestAnimationFrame(paint);
    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [strokes, symbol, accentColor]);

  function clearDraft(surface: HTMLCanvasElement | null) {
    const id = pointer.current;
    pointer.current = null;
    draft.current = null;
    if (id !== null && surface?.hasPointerCapture(id)) surface.releasePointerCapture(id);
  }

  function handleStart(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = strokes[completed.current.length];
    if (event.button !== 0 || pointer.current !== null || demoStart.current !== null || !stroke) return;
    const point = pointerPoint(event);
    if (!isNearStrokeStart(point, stroke)) {
      setShowStartHint(true);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = event.pointerId;
    draft.current = { points: [point], color: brushColor, accuracy: 60 };
    setShowStartHint(false);
    onStrokeStart?.();
  }

  function handleMove(event: PointerEvent<HTMLCanvasElement>) {
    const ink = draft.current;
    if (pointer.current !== event.pointerId || !ink) return;
    const point = pointerPoint(event);
    const last = ink.points[ink.points.length - 1];
    if (Math.hypot(last.x - point.x, last.y - point.y) < 0.35) return;
    ink.points.push(point);
    const now = performance.now();
    const latest = sparkles.current[sparkles.current.length - 1];
    if (!latest || now - latest.born >= 45) {
      const heart = Math.random() < 0.5;
      sparkles.current.push({ ...point, born: now, drift: Math.random() * 10 - 5, color: heart ? '#ed6e9a' : '#edab28', shape: heart ? '♥' : '✦' });
      soundEngine.playBrushSparkle();
    }
    onDrawMove?.(point.x, point.y);
  }

  function handleEnd(event: PointerEvent<HTMLCanvasElement>) {
    const ink = draft.current;
    const index = completed.current.length;
    if (pointer.current !== event.pointerId || !ink || !strokes[index]) return;
    ink.points.push(pointerPoint(event));
    clearDraft(event.currentTarget);

    const result = evaluateStrokeProgress(ink.points, strokes[index]);
    if (!result.isComplete) {
      setShowStartHint(true);
      return;
    }
    ink.accuracy = result.accuracy;
    const finished = [...completed.current, ink];
    completed.current = finished;
    const count = finished.length;
    setStep(count);
    soundEngine.playStrokeComplete();
    onStrokeComplete?.(index, strokes.length);
    if (count === strokes.length) {
      const total = finished.reduce((sum, item) => sum + item.accuracy, 0);
      onAllStrokesComplete?.(Math.round(total / count));
    }
  }

  function startDemo() {
    clearDraft(canvas.current);
    sparkles.current = [];
    setShowStartHint(false);
    demoStart.current = performance.now();
    setHasDemo(true);
  }

  function reset() {
    clearDraft(canvas.current);
    completed.current = [];
    sparkles.current = [];
    demoStart.current = null;
    setShowStartHint(false);
    setStep(0);
  }

  const hint = showStartHint ? '從星星開始畫！' : strokes[step]?.hint;
  return (
    <section className="grid min-w-0 gap-1.5 lg:contents">
      <div className="trace-canvas-box mx-auto max-w-full max-sm:[@media(max-height:720px)]:max-h-[38dvh] max-sm:[@media(max-height:720px)]:max-w-[38dvh] lg:col-span-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <canvas
          ref={canvas}
          className="block h-full w-full touch-none select-none rounded-3xl border-4 border-[#FFE4B5] bg-[#1F2647] shadow-lg"
          style={{ touchAction: 'none' }}
          aria-label={`描紅畫板 ${symbol}`}
          onPointerDown={handleStart}
          onPointerMove={handleMove}
          onPointerUp={handleEnd}
          onPointerCancel={(event) => {
            if (pointer.current === event.pointerId) clearDraft(event.currentTarget);
          }}
          onLostPointerCapture={(event) => {
            if (pointer.current === event.pointerId) clearDraft(event.currentTarget);
          }}
        />
      </div>
      <div className="grid gap-1 lg:col-span-6 lg:col-start-7 lg:row-start-2 lg:self-start">
        <p className="theme-surface-text min-h-5 text-center text-sm font-semibold text-amber-950 sm:text-base" role="status">
          {strokes.length > 0 && (step === strokes.length ? '全部畫好了！' : hint || `第 ${step + 1} 筆，共 ${strokes.length} 筆`)}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className={`${buttonClass} whitespace-nowrap bg-amber-200 text-amber-950`} onClick={startDemo} disabled={!strokes.length}>
            <UiIcon name="eyes" className="size-[1em]" /> {hasDemo ? '再示範一次' : '看小鉛筆示範'}
          </button>
          <button type="button" className={`${buttonClass} whitespace-nowrap bg-rose-100 text-rose-950`} onClick={reset}>
            <UiIcon name="broom" className="size-[1em]" /> 擦掉重寫
          </button>
        </div>
      </div>
    </section>
  );
}

export function TracingCanvas(props: TracingCanvasProps) {
  const boardKey = JSON.stringify([props.symbol, props.strokes.map(({ points }) => points)]);
  return <TracingBoard key={boardKey} {...props} />;
}

export default TracingCanvas;
