import type { StrokePath, StrokePoint } from '../types/game';

const distance = (a: StrokePoint, b: StrokePoint) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = (value: number) => Math.min(1, Math.max(0, value));

function arcLengths(points: StrokePoint[]): number[] {
  let length = 0;
  return points.map((point, index) => {
    if (index > 0) length += distance(points[index - 1], point);
    return length;
  });
}

function pointAtDistance(points: StrokePoint[], lengths: number[], offset: number): StrokePoint {
  if (offset <= 0) return { ...points[0] };
  let low = 1;
  let high = points.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (lengths[mid] < offset) low = mid + 1;
    else high = mid;
  }
  const start = points[low - 1];
  const end = points[low];
  const fraction = (offset - lengths[low - 1]) / (lengths[low] - lengths[low - 1]);
  return { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction };
}

export function resampleStroke(points: StrokePoint[], sampleCount = 24): StrokePoint[] {
  const count = Math.floor(sampleCount);
  if (!points.length || !Number.isFinite(count) || count < 1) return [];
  const lengths = arcLengths(points);
  const total = lengths[lengths.length - 1];
  return Array.from({ length: count }, (_, i) =>
    pointAtDistance(points, lengths, total * (i / Math.max(1, count - 1))),
  );
}

function segmentFraction(p: StrokePoint, a: StrokePoint, b: StrokePoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  return lengthSquared ? unit(((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared) : 0;
}

function distanceAtFraction(p: StrokePoint, a: StrokePoint, b: StrokePoint, t: number): number {
  return Math.hypot(p.x - (a.x + (b.x - a.x) * t), p.y - (a.y + (b.y - a.y) * t));
}

export function pointToSegmentDistance(p: StrokePoint, a: StrokePoint, b: StrokePoint): number {
  return distanceAtFraction(p, a, b, segmentFraction(p, a, b));
}

export function isNearStrokeStart(point: StrokePoint, stroke: StrokePath, radius = 16): boolean {
  const start = stroke.points[0];
  return !!start && distance(point, start) <= radius;
}

export function getPointAtProgress(stroke: StrokePath, t: number): StrokePoint {
  const { points } = stroke;
  if (!points.length) return { x: 0, y: 0 };
  const lengths = arcLengths(points);
  return pointAtDistance(points, lengths, lengths[lengths.length - 1] * unit(Number.isNaN(t) ? 0 : t));
}

export function evaluateStrokeProgress(
  userPoints: StrokePoint[],
  targetStroke: StrokePath,
  tolerance = 14,
): { progress: number; coverage: number; isComplete: boolean; accuracy: number } {
  const target = resampleStroke(targetStroke.points);
  if (!target.length || !userPoints.length) {
    return { progress: 0, coverage: 0, isComplete: false, accuracy: 60 };
  }

  const lengths = arcLengths(userPoints);
  const total = lengths[lengths.length - 1];
  const start = target[0];
  const end = target[target.length - 1];
  const isLoop = distance(start, end) <= tolerance;
  let covered = 0;
  let quality = 0;
  let previousOffset: number | undefined;
  let forward = 0;
  let backward = 0;
  let startOffset = Infinity;
  let endOffset = -Infinity;

  // 依目標筆順比對最近的落筆位置，允許小幅度回描。
  for (let index = 0; index < target.length; index++) {
    const point = target[index];
    let nearest = distance(point, userPoints[0]);
    let offset = 0;
    if (index === 0 && nearest <= Math.max(16, tolerance)) startOffset = 0;
    if (index === target.length - 1 && nearest <= tolerance) endOffset = 0;
    for (let i = 1; i < userPoints.length; i++) {
      const a = userPoints[i - 1];
      const b = userPoints[i];
      const fraction = segmentFraction(point, a, b);
      const gap = distanceAtFraction(point, a, b, fraction);
      const position = lengths[i - 1] + fraction * (lengths[i] - lengths[i - 1]);
      if (index === 0 && gap <= Math.max(16, tolerance)) startOffset = Math.min(startOffset, position);
      if (index === target.length - 1 && gap <= tolerance) endOffset = Math.max(endOffset, position);
      if (gap < nearest) {
        nearest = gap;
        offset = position;
      }
    }

    if (nearest > tolerance) continue;
    covered++;
    quality += tolerance > 0 ? 1 - nearest / tolerance : 1;
    // 閉合筆畫的首尾可能對應同一落點，方向只比較中間的取樣點。
    if (isLoop && (index === 0 || index === target.length - 1)) continue;
    if (previousOffset !== undefined) {
      const change = offset - previousOffset;
      forward += Math.max(0, change);
      backward += Math.max(0, -change);
    }
    previousOffset = offset;
  }

  const coverage = covered / target.length;
  const direction = forward + backward > 0 ? forward / (forward + backward) : 0;
  const targetLengths = arcLengths(targetStroke.points);
  const targetLength = targetLengths[targetLengths.length - 1];
  const isComplete = coverage >= 0.72 && (
    targetLength === 0 ||
    (endOffset > startOffset && total >= targetLength * 0.25 && direction >= 0.5)
  );
  const accuracy = Math.round(60 + 40 * (0.7 * quality / target.length + 0.2 * coverage + 0.1 * (targetLength === 0 ? coverage : direction)));
  return { progress: isComplete ? 1 : coverage * (0.9 + 0.1 * direction), coverage, isComplete, accuracy };
}
