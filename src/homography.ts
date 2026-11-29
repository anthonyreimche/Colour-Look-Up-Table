// The homography that carries the chart's unit square onto the four corners
// the user dragged, and back. A port of darktable's src/chart/common.c, with
// the gaussian elimination it uses from src/iop/gaussian_elimination.h.
//
// The solve is in double precision and the result is stored as floats; the
// two apply functions run in float. Every float operation is rounded with
// Math.fround, so the numbers agree with the C bit for bit.

const f = Math.fround;

export interface Point {
  x: number;
  y: number;
}

/** Nine floats, row-major: the 3x3 matrix of the mapping. */
export type Homography = Float32Array;

/** Gaussian elimination with partial pivoting; leaves A triangular and p holding the row swaps. Returns false when A is singular. */
function gaussMakeTriangular(A: Float64Array, p: Int32Array, n: number): boolean {
  p[n - 1] = n - 1;
  for (let k = 0; k < n; k++) {
    let m = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(A[k + n * i]) > Math.abs(A[k + n * m])) m = i;
    p[k] = m;
    const t1 = A[k + n * m];
    A[k + n * m] = A[k + n * k];
    A[k + n * k] = t1;
    if (t1 === 0) return false;
    for (let i = k + 1; i < n; i++) A[k + n * i] /= -t1;
    if (k !== m) {
      for (let i = k + 1; i < n; i++) {
        const t2 = A[i + n * m];
        A[i + n * m] = A[i + n * k];
        A[i + n * k] = t2;
      }
    }
    for (let j = k + 1; j < n; j++) for (let i = k + 1; i < n; i++) A[i + n * j] += A[k + j * n] * A[i + k * n];
  }
  return true;
}

function gaussSolveTriangular(A: Float64Array, p: Int32Array, b: Float64Array, n: number): void {
  for (let k = 0; k < n - 1; k++) {
    const m = p[k];
    const t = b[m];
    b[m] = b[k];
    b[k] = t;
    for (let i = k + 1; i < n; i++) b[i] += A[k + n * i] * t;
  }
  for (let k = n - 1; k > 0; k--) {
    b[k] /= A[k + n * k];
    const t = b[k];
    for (let i = 0; i < k; i++) b[i] -= A[k + n * i] * t;
  }
  b[0] /= A[0];
}

/**
 * The homography taking each `source` corner to its `target` corner (four
 * points each), or null when the corners are degenerate and the system has no
 * solution. Upstream fixes h[8] at 1 and solves a 9x9 system for the rest.
 */
export function getHomography(source: readonly Point[], target: readonly Point[]): Homography | null {
  const [x1, y1, x2, y2, x3, y3, x4, y4] = source.flatMap((p) => [f(p.x), f(p.y)]);
  const [u1, v1, u2, v2, u3, v3, u4, v4] = target.flatMap((p) => [f(p.x), f(p.y)]);

  const P = Float64Array.of(
    -x1, -y1, -1, 0, 0, 0, x1 * u1, y1 * u1, u1,
    0, 0, 0, -x1, -y1, -1, x1 * v1, y1 * v1, v1,
    -x2, -y2, -1, 0, 0, 0, x2 * u2, y2 * u2, u2,
    0, 0, 0, -x2, -y2, -1, x2 * v2, y2 * v2, v2,
    -x3, -y3, -1, 0, 0, 0, x3 * u3, y3 * u3, u3,
    0, 0, 0, -x3, -y3, -1, x3 * v3, y3 * v3, v3,
    -x4, -y4, -1, 0, 0, 0, x4 * u4, y4 * u4, u4,
    0, 0, 0, -x4, -y4, -1, x4 * v4, y4 * v4, v4,
    0, 0, 0, 0, 0, 0, 0, 0, 1,
  );
  const h = new Float64Array(9);
  h[8] = 1;

  const p = new Int32Array(9);
  if (!gaussMakeTriangular(P, p, 9)) return null;
  gaussSolveTriangular(P, p, h, 9);
  return Float32Array.from(h);
}

/** Where the homography sends p. */
export function applyHomography(p: Point, h: Homography): Point {
  const px = f(p.x);
  const py = f(p.y);
  const s = f(f(f(px * h[6]) + f(py * h[7])) + h[8]);
  const x = f(f(f(f(px * h[0]) + f(py * h[1])) + h[2]) / s);
  const y = f(f(f(f(px * h[3]) + f(py * h[4])) + h[5]) / s);
  return { x, y };
}

/**
 * The factor by which the mapping scales areas around p: the absolute value
 * of its Jacobian determinant there.
 */
export function applyHomographyScaling(p: Point, h: Homography): number {
  const px = f(p.x);
  const py = f(p.y);
  const x = f(f(f(px * h[0]) + f(py * h[1])) + h[2]);
  const y = f(f(f(px * h[3]) + f(py * h[4])) + h[5]);
  const s = f(f(f(px * h[6]) + f(py * h[7])) + h[8]);

  // The Jacobian's entries without the division by s squared, which is done
  // once on the whole determinant.
  const J00 = f(f(h[0] * s) - f(h[6] * x));
  const J01 = f(f(h[1] * s) - f(h[7] * x));
  const J10 = f(f(h[3] * s) - f(h[6] * y));
  const J11 = f(f(h[4] * s) - f(h[7] * y));
  const s2 = f(s * s);
  return f(Math.abs(f(f(J00 * J11) - f(J01 * J10))) / f(s2 * s2));
}
