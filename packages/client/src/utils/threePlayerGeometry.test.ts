import { describe, it, expect } from 'vitest';
import { THREE_PLAYER_TOPOLOGY, type Position, type File, type Rank } from '@hyper-fairy-chess/shared';
import {
  cellPolygon,
  polygonArea,
  HEX_RADIUS,
  hexVertex,
  sectionLabel,
  type Pt,
} from './threePlayerGeometry';

const EPS = 1e-6;
const same = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS;

function pos(fi: number, rank: number): Position {
  return { file: String.fromCharCode(97 + fi) as File, rank: rank as Rank };
}

function allCells(): { fi: number; rank: number }[] {
  const out = [];
  for (let fi = 0; fi < 24; fi++) for (let rank = 1; rank <= 4; rank++) out.push({ fi, rank });
  return out;
}

/** Number of corners two cells have in common. */
function sharedCorners(a: Pt[], b: Pt[]): number {
  return a.filter((p) => b.some((q) => same(p, q))).length;
}

describe('3-player hexagon geometry', () => {
  it('tiles the hexagon: 96 cells whose areas add up to the hexagon', () => {
    const cells = allCells();
    expect(cells).toHaveLength(96);
    const total = cells.reduce((s, c) => s + polygonArea(cellPolygon(c.fi, c.rank)), 0);
    const hexArea = ((3 * Math.sqrt(3)) / 2) * HEX_RADIUS * HEX_RADIUS;
    expect(total).toBeCloseTo(hexArea, 6);
  });

  it('draws every pair of orthogonally adjacent squares sharing an edge, across the fold too', () => {
    let crossings = 0;
    for (const { fi, rank } of allCells()) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const step = THREE_PLAYER_TOPOLOGY.step(pos(fi, rank), dx, dy);
        if (!step) continue;
        if (step.crossed) crossings++;
        const nFi = step.pos.file.charCodeAt(0) - 97;
        const shared = sharedCorners(cellPolygon(fi, rank), cellPolygon(nFi, step.pos.rank));
        expect(shared, `${pos(fi, rank).file}${rank} -> ${step.pos.file}${step.pos.rank}`).toBe(2);
      }
    }
    // 3 sections x 8 inner-rank squares cross the fold going forwards.
    expect(crossings).toBe(24);
  });

  it('puts each back rank along one side of the hexagon', () => {
    for (let s = 0; s < 3; s++) {
      const a = cellPolygon(s * 8, 1)[0];
      const h = cellPolygon(s * 8 + 7, 1)[1];
      expect(same(a, hexVertex(2 * s))).toBe(true);
      expect(same(h, hexVertex(2 * s + 1))).toBe(true);
    }
  });

  it('has white at the bottom with the a-file on the left', () => {
    const a1 = cellPolygon(0, 1)[0];
    const h1 = cellPolygon(7, 1)[1];
    expect(a1[1]).toBeGreaterThan(0);
    expect(a1[0]).toBeLessThan(h1[0]);
  });

  it('keeps side labels readable (never upside down)', () => {
    for (let s = 0; s < 3; s++) {
      const { rotate } = sectionLabel(s);
      expect(rotate).toBeGreaterThan(-90);
      expect(rotate).toBeLessThanOrEqual(90);
    }
  });
});
