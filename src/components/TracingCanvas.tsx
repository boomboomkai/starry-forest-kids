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

const pencilStep = 1100;
const sparkleLifetime = 550;
const buttonClass = 'min-h-12 rounded-2xl px-5 py-3 font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4';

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
  const paper = ctx.createLinearGradient(0, 0, 100, 100);
  paper.addColorStop(0, '#fffdf6');
  paper.addColorStop(1, '#fff2dd');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 100, 100);
  ctx.strokeStyle = '#df9d824d';
  ctx.lineWidth = 0.4;
  ctx.strokeRect(5, 5, 90, 90);
  ctx.setLineDash([1.3, 2]);
  drawLine(ctx, [{ x: 5, y: 5 }, { x: 95, y: 95 }], '#df9d8240', 0.35);
  drawLine(ctx, [{ x: 95, y: 5 }, { x: 5, y: 95 }], '#df9d8240', 0.35);
  drawLine(ctx, [{ x: 50, y: 5 }, { x: 50, y: 95 }], '#df9d8260', 0.45);
  drawLine(ctx, [{ x: 5, y: 50 }, { x: 95, y: 50 }], '#df9d8260', 0.45);
  ctx.setLineDash([]);
  // 直接以筆畫路徑繪製柔和寬大的描紅字槽，確保跨裝置與虛線 100% 精準貼合不偏移
  ctx.save();
  ctx.globalAlpha = 0.22;
  for (const stroke of strokes) {
    drawLine(ctx, stroke.points, accentColor, 12.5);
  }
  ctx.globalAlpha = 0.55;
  for (const stroke of strokes) {
    drawLine(ctx, stroke.points, '#fffaf0', 9.2);
  }
  ctx.restore();
}

function drawGuide(ctx: CanvasRenderingContext2D, stroke: StrokePath, color: string, pulse: number) {
  const start = stroke.points[0];
  if (!start) return;
  const a = getPointAtProgress(stroke, 0.2);
  const b = getPointAtProgress(stroke, 0.32);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = ctx.canvas.width * 0.024;
  if (a.x !== b.x || a.y !== b.y) {
    ctx.translate(b.x, b.y);
    ctx.rotate(angle);
    drawLine(ctx, [{ x: -5, y: -3 }, { x: 0, y: 0 }, { x: -5, y: 3 }], color, 1.8);
  }
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#ffbf44';
  ctx.shadowBlur = ctx.canvas.width * (0.015 + pulse * 0.022);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${8 + pulse * 2}px sans-serif`;
  ctx.fillText('⭐', start.x, start.y);
  ctx.restore();
}

function drawDemo(ctx: CanvasRenderingContext2D, strokes: StrokePath[], elapsed: number, color: string) {
  const index = Math.floor(elapsed / pencilStep);
  const progress = Math.min(1, (elapsed % pencilStep) / (pencilStep - 180));
  for (let i = 0; i < index; i++) drawLine(ctx, strokes[i].points, color, 3.1);
  const stroke = strokes[index];
  if (!stroke?.points.length) return;

  const tip = getPointAtProgress(stroke, progress);
  const points: StrokePoint[] = [];
  const sampleCount = Math.ceil(progress * 48);
  for (let i = 0; i < sampleCount; i++) points.push(getPointAtProgress(stroke, i / 48));
  points.push(tip);
  drawLine(ctx, points, color, 3.1);

  ctx.save();
  ctx.shadowColor = '#ffc65b';
  ctx.shadowBlur = ctx.canvas.width * 0.035;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (tip.x > 87) {
    ctx.translate(tip.x, tip.y);
    ctx.scale(-1, 1);
    ctx.fillText('✏️', -1, -4.5);
  } else {
    ctx.fillText('✏️', tip.x - 1, tip.y - 4.5);
  }
  ctx.restore();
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
      ctx.font = '5px sans-serif';
      for (const sparkle of sparkles.current) {
        const age = Math.max(0, (now - sparkle.born) / sparkleLifetime);
        ctx.globalAlpha = 1 - age;
        ctx.fillStyle = sparkle.color;
        ctx.fillText(sparkle.shape, sparkle.x + sparkle.drift * age, sparkle.y - age * 8);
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
    <section className="mx-auto w-full max-w-md space-y-3">
      <canvas
        ref={canvas}
        className="block aspect-square w-full touch-none select-none rounded-3xl bg-amber-50 shadow-md"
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
      <p className="min-h-6 text-center font-semibold text-amber-950" role="status">
        {strokes.length > 0 && (step === strokes.length ? '全部畫好了！' : hint || `第 ${step + 1} 筆，共 ${strokes.length} 筆`)}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={`${buttonClass} whitespace-nowrap bg-amber-200 text-amber-950`} onClick={startDemo} disabled={!strokes.length}>
          {hasDemo ? '👀 再示範一次' : '👀 看小鉛筆示範'}
        </button>
        <button type="button" className={`${buttonClass} whitespace-nowrap bg-rose-100 text-rose-950`} onClick={reset}>
          🧹 擦掉重寫
        </button>
      </div>
    </section>
  );
}

export function TracingCanvas(props: TracingCanvasProps) {
  const boardKey = JSON.stringify([props.symbol, props.strokes.map(({ points }) => points)]);
  return <TracingBoard key={boardKey} {...props} />;
}

export default TracingCanvas;
