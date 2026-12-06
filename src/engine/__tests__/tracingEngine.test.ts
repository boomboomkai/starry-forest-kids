import { describe, expect, it } from 'vitest';
import type { StrokePath } from '../../types/game';
import {
  evaluateStrokeProgress,
  getPointAtProgress,
  isNearStrokeStart,
  pointToSegmentDistance,
  resampleStroke,
} from '../tracingEngine';

const line: StrokePath = { points: [{ x: 10, y: 50 }, { x: 90, y: 50 }] };
const corner: StrokePath = { points: [{ x: 10, y: 10 }, { x: 70, y: 10 }, { x: 70, y: 30 }] };
const loop: StrokePath = {
  points: [{ x: 25, y: 25 }, { x: 75, y: 25 }, { x: 75, y: 75 }, { x: 25, y: 75 }, { x: 25, y: 25 }],
};

describe('resampleStroke', () => {
  it('預設取 24 點並保留首尾', () => {
    const points = resampleStroke(line.points);
    expect(points).toHaveLength(24);
    expect(points[0]).toEqual(line.points[0]);
    expect(points[23]).toEqual(line.points[1]);
  });

  it('按折線長度等距取樣並略過重複點', () => {
    expect(resampleStroke([corner.points[0], ...corner.points], 5)).toEqual([
      { x: 10, y: 10 }, { x: 30, y: 10 }, { x: 50, y: 10 }, { x: 70, y: 10 }, { x: 70, y: 30 },
    ]);
  });

  it('處理空筆畫、零長度筆畫與只取一點', () => {
    const point = { x: 3, y: 5 };
    expect(resampleStroke([])).toEqual([]);
    expect(resampleStroke([point, point], 3)).toEqual([point, point, point]);
    expect(resampleStroke(line.points, 1)).toEqual([line.points[0]]);
    expect(resampleStroke(line.points, 0)).toEqual([]);
  });
});

describe('pointToSegmentDistance', () => {
  it('計算垂直距離、線段外的距離與重合端點的距離', () => {
    const [a, b] = line.points;
    expect(pointToSegmentDistance({ x: 20, y: 54 }, a, b)).toBe(4);
    expect(pointToSegmentDistance({ x: 6, y: 53 }, a, b)).toBe(5);
    expect(pointToSegmentDistance({ x: 94, y: 53 }, a, b)).toBe(5);
    expect(pointToSegmentDistance({ x: 14, y: 53 }, a, a)).toBe(5);
  });
});

describe('isNearStrokeStart', () => {
  it('接受半徑邊界，支援自訂半徑與空筆畫', () => {
    expect(isNearStrokeStart({ x: 26, y: 50 }, line)).toBe(true);
    expect(isNearStrokeStart({ x: 27, y: 50 }, line)).toBe(false);
    expect(isNearStrokeStart({ x: 26, y: 50 }, line, 15)).toBe(false);
    expect(isNearStrokeStart(line.points[0], { points: [] })).toBe(false);
  });
});

describe('getPointAtProgress', () => {
  it('沿實際弧長移動並限制進度範圍', () => {
    expect(getPointAtProgress(corner, 0.5)).toEqual({ x: 50, y: 10 });
    expect(getPointAtProgress(corner, 0.875)).toEqual({ x: 70, y: 20 });
    expect(getPointAtProgress(corner, -1)).toEqual(corner.points[0]);
    expect(getPointAtProgress(corner, 2)).toEqual(corner.points[2]);
    expect(getPointAtProgress({ points: [] }, 0.5)).toEqual({ x: 0, y: 0 });
  });
});

describe('evaluateStrokeProgress', () => {
  it('精準描繪可得滿分，稀疏輸入也能覆蓋整筆', () => {
    expect(evaluateStrokeProgress(line.points, line)).toEqual({
      progress: 1, coverage: 1, isComplete: true, accuracy: 100,
    });
  });

  it('接受幼兒輕微抖動和小幅回描', () => {
    const result = evaluateStrokeProgress([
      { x: 14, y: 54 }, { x: 30, y: 44 }, { x: 28, y: 55 },
      { x: 50, y: 57 }, { x: 70, y: 45 }, { x: 85, y: 53 },
    ], line);
    expect(result.coverage).toBeGreaterThanOrEqual(0.72);
    expect(result.isComplete).toBe(true);
    expect(result.accuracy).toBeGreaterThanOrEqual(60);
    expect(result.accuracy).toBeLessThan(100);
  });

  it('只畫一半時回報部分進度', () => {
    const result = evaluateStrokeProgress([line.points[0], { x: 50, y: 50 }], line);
    expect(result.isComplete).toBe(false);
    expect(result.progress).toBeGreaterThan(0);
    expect(result.progress).toBeLessThan(1);
    expect(result.coverage).toBeLessThan(0.72);
  });

  it('即使覆蓋率足夠也需要畫到終點附近', () => {
    const result = evaluateStrokeProgress([line.points[0], { x: 74, y: 50 }], line);
    expect(result.coverage).toBeGreaterThanOrEqual(0.72);
    expect(result.isComplete).toBe(false);
  });

  it('拒絕偏離軌道與反向描畫', () => {
    expect(evaluateStrokeProgress([{ x: 10, y: 80 }, { x: 90, y: 80 }], line).coverage).toBe(0);
    const reversed = evaluateStrokeProgress([...line.points].reverse(), line);
    expect(reversed.coverage).toBe(1);
    expect(reversed.isComplete).toBe(false);
  });

  it('使用指定容錯值', () => {
    const nearby = [{ x: 10, y: 57 }, { x: 90, y: 57 }];
    expect(evaluateStrokeProgress(nearby, line).isComplete).toBe(true);
    expect(evaluateStrokeProgress(nearby, line, 5).isComplete).toBe(false);
  });

  it('可完成閉合筆畫，僅停在起點或反向繞行均不完成', () => {
    expect(evaluateStrokeProgress(loop.points, loop).isComplete).toBe(true);
    expect(evaluateStrokeProgress([loop.points[0]], loop).isComplete).toBe(false);
    expect(evaluateStrokeProgress([...loop.points].reverse(), loop).isComplete).toBe(false);
  });

  it('空輸入與空目標皆回傳零進度', () => {
    const empty = { progress: 0, coverage: 0, isComplete: false, accuracy: 60 };
    expect(evaluateStrokeProgress([], line)).toEqual(empty);
    expect(evaluateStrokeProgress(line.points, { points: [] })).toEqual(empty);
  });
});
