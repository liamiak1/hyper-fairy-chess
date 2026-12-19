/**
 * Geometry for drawing the folded 3-player board as one hexagon.
 *
 * The game's topology (shared/game/board/topology.ts) is three 8x4 sections
 * whose inner ranks are glued together at the centre: the right half of each
 * inner rank joins the left half of the next section's, files reversed. That is
 * exactly the classic hexagonal three-player chess board:
 *
 *   - Each section is split down the middle into two 4x4 halves.
 *   - Each half is drawn as a kite: centre of the hexagon, midpoint of the
 *     player's side, one corner of that side, and the midpoint of the
 *     neighbouring rim side.
 *   - The six kites tile the hexagon. Each player's back rank is one full side
 *     of it; the sides in between are the outer files of two players.
 *
 * Every pair of squares that the topology joins shares an edge in this picture
 * (see the tests), so nothing has to be labelled — the board shows the fold.
 * The only oddity is the centre, where six squares meet at a point instead of
 * four, as on any three-player board.
 *
 * Coordinates are SVG user units, y pointing down, with the hexagon centred on
 * the origin. White's side is at the bottom, black's upper right, red's upper
 * left (play passes anticlockwise).
 */

export type Pt = [number, number];

export const HEX_RADIUS = 100;

/** Hexagon corner k (0..5). Corners 2s and 2s+1 bound section s's back rank. */
export function hexVertex(k: number): Pt {
  const a = ((240 + 60 * (((k % 6) + 6) % 6)) * Math.PI) / 180;
  // Math angle, flipped to SVG's y-down.
  return [HEX_RADIUS * Math.cos(a), -HEX_RADIUS * Math.sin(a)];
}

function mid(a: Pt, b: Pt): Pt {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

/** Bilinear interpolation over a quadrilateral given as p00, p10, p11, p01. */
function bilerp(p00: Pt, p10: Pt, p11: Pt, p01: Pt, u: number, v: number): Pt {
  const w00 = (1 - u) * (1 - v);
  const w10 = u * (1 - v);
  const w11 = u * v;
  const w01 = (1 - u) * v;
  return [
    w00 * p00[0] + w10 * p10[0] + w11 * p11[0] + w01 * p01[0],
    w00 * p00[1] + w10 * p10[1] + w11 * p11[1] + w01 * p01[1],
  ];
}

const ORIGIN: Pt = [0, 0];

/**
 * The four corners of a square, in order round the cell.
 *
 * @param fileIndex 0..23 (a..x); eight files per section
 * @param rank 1..4; rank 1 is the back rank, rank 4 the inner rank at the centre
 */
export function cellPolygon(fileIndex: number, rank: number): Pt[] {
  const section = Math.floor(fileIndex / 8);
  const local = fileIndex % 8;
  const vA = hexVertex(2 * section); // back corner on the a-file side
  const vB = hexVertex(2 * section + 1); // back corner on the h-file side
  const sideMid = mid(vA, vB);

  // u runs across the half (0..1), v from back rank (0) to the centre (1).
  let quad: [Pt, Pt, Pt, Pt];
  let u0: number;
  if (local < 4) {
    // Left half: from the outer a-file edge (u=0) to the middle of the side.
    const rimMid = mid(hexVertex(2 * section - 1), vA);
    quad = [vA, sideMid, ORIGIN, rimMid];
    u0 = local / 4;
  } else {
    // Right half: from the middle of the side (u=0) to the outer h-file edge.
    const rimMid = mid(vB, hexVertex(2 * section + 2));
    quad = [sideMid, vB, rimMid, ORIGIN];
    u0 = (local - 4) / 4;
  }
  const u1 = u0 + 0.25;
  const v0 = (rank - 1) / 4;
  const v1 = rank / 4;

  return [
    bilerp(...quad, u0, v0),
    bilerp(...quad, u1, v0),
    bilerp(...quad, u1, v1),
    bilerp(...quad, u0, v1),
  ];
}

/** Average of the corners: a good spot for a piece or a dot. */
export function polygonCenter(points: Pt[]): Pt {
  const sx = points.reduce((s, p) => s + p[0], 0);
  const sy = points.reduce((s, p) => s + p[1], 0);
  return [sx / points.length, sy / points.length];
}

/** Unsigned area (shoelace). */
export function polygonArea(points: Pt[]): number {
  let a = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

/** Outline of a whole section: its back side, both rims, and the centre. */
export function sectionOutline(section: number): Pt[] {
  const vA = hexVertex(2 * section);
  const vB = hexVertex(2 * section + 1);
  return [
    mid(hexVertex(2 * section - 1), vA),
    vA,
    vB,
    mid(vB, hexVertex(2 * section + 2)),
    ORIGIN,
  ];
}

/**
 * Where to write a player's name: just outside their side, rotated to lie
 * along it but never upside down for someone reading the screen.
 */
export function sectionLabel(section: number, offset = 9): { at: Pt; rotate: number } {
  const vA = hexVertex(2 * section);
  const vB = hexVertex(2 * section + 1);
  const m = mid(vA, vB);
  const len = Math.hypot(m[0], m[1]);
  const at: Pt = [m[0] + (m[0] / len) * offset, m[1] + (m[1] / len) * offset];
  let rotate = (Math.atan2(vB[1] - vA[1], vB[0] - vA[0]) * 180) / Math.PI;
  if (rotate > 90) rotate -= 180;
  if (rotate <= -90) rotate += 180;
  return { at, rotate };
}

export function toPointsAttr(points: Pt[]): string {
  return points.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ');
}
