// CIEDE2000 colour difference, and the accuracy readout built from it. Ports
// of darktable's `_delta_E_2000` and the loop in `_update_delta_E_label`
// (src/iop/colorchecker.c).
//
// Everything runs in float, so each operation is rounded with Math.fround. The
// libm calls (sinf, cosf, atan2f, expf) are the double-precision functions
// rounded to float, which is what a correctly rounded float libm returns.

import type { Vec3 } from "./model";

const f = Math.fround;

const M_PI_F = f(Math.PI);
const DT_2PI_F = f(6.28318530717958647693);

const deg2radf = (deg: number): number => f(f(deg * M_PI_F) / 180);
const rad2degf = (rad: number): number => f(f(rad / M_PI_F) * 180);
const sqf = (x: number): number => f(x * x);
const sqrtf = (x: number): number => f(Math.sqrt(x));
const cosf = (x: number): number => f(Math.cos(x));
const sinf = (x: number): number => f(Math.sin(x));

/** hypotf: the square root of the two squares, which are exact in double. */
const hypotf = (x: number, y: number): number => f(Math.sqrt(x * x + y * y));

// The float literals of the C (0.17f and so on), which are not the doubles of the same digits.
const F_017 = f(0.17);
const F_024 = f(0.24);
const F_032 = f(0.32);
const F_020 = f(0.2);
const F_0015 = f(0.015);
const F_0045 = f(0.045);

const C_AVG_FLOOR = f(1e-6);
const POW_25_7 = f(6103515625);

/**
 * The CIEDE2000 difference between a reference colour and a measured one,
 * both CIE Lab. Upstream's quirks are kept: the C_avg floor that stops a
 * perfectly neutral pair turning into 0/0, and `2 pi - h` (not `2 pi + h`)
 * for a negative hue angle.
 */
export function deltaE2000(ref: Vec3, test: Vec3): number {
  const [Lr, ar, br] = ref.map(f);
  const [Lt, at, bt] = test.map(f);

  const DL = f(Lr - Lt);
  const L_avg = f(f(Lr + Lt) / 2);
  const C_ref = hypotf(ar, br);
  const C_test = hypotf(at, bt);
  const C_avg = f(f(C_ref + C_test) / 2);
  // MAX(a, b) is `a > b ? a : b`, so a NaN C_avg falls to the floor too.
  const C_avg_safe = C_avg > C_AVG_FLOOR ? C_avg : C_AVG_FLOOR;
  let C_avg_7 = f(C_avg * C_avg);
  C_avg_7 = f(C_avg_7 * C_avg_7);
  C_avg_7 = f(C_avg_7 * C_avg_7);
  C_avg_7 = f(C_avg_7 / C_avg_safe);
  const C_avg_7_ratio_sqrt = sqrtf(f(C_avg_7 / f(C_avg_7 + POW_25_7)));
  const scale = f(1 + f(0.5 * f(1 - C_avg_7_ratio_sqrt)));
  const a_ref_prime = f(ar * scale);
  const a_test_prime = f(at * scale);
  const C_ref_prime = hypotf(a_ref_prime, br);
  const C_test_prime = hypotf(a_test_prime, bt);
  const DC_prime = f(C_ref_prime - C_test_prime);
  const C_avg_prime = f(f(C_ref_prime + C_test_prime) / 2);
  let h_ref_prime = f(Math.atan2(br, a_ref_prime));
  let h_test_prime = f(Math.atan2(bt, a_test_prime));

  if (C_ref_prime === 0) h_ref_prime = 0;
  if (C_test_prime === 0) h_test_prime = 0;
  if (h_ref_prime < 0) h_ref_prime = f(DT_2PI_F - h_ref_prime);
  if (h_test_prime < 0) h_test_prime = f(DT_2PI_F - h_test_prime);
  h_ref_prime = rad2degf(h_ref_prime);
  h_test_prime = rad2degf(h_test_prime);

  let Dh_prime = f(h_test_prime - h_ref_prime);
  let Dh_prime_abs = Math.abs(Dh_prime);
  if (C_test_prime === 0 || C_ref_prime === 0) Dh_prime = 0;
  else if (Dh_prime_abs <= 180) {
    // within half a turn: the difference stands
  } else if (Dh_prime_abs > 180 && h_test_prime <= h_ref_prime) Dh_prime = f(Dh_prime + 360);
  else if (Dh_prime_abs > 180 && h_test_prime > h_ref_prime) Dh_prime = f(Dh_prime - 360);

  Dh_prime_abs = Math.abs(Dh_prime);

  const DH_prime = f(f(2 * sqrtf(f(C_test_prime * C_ref_prime))) * sinf(f(deg2radf(Dh_prime) / 2)));

  let H_avg_prime = f(h_ref_prime + h_test_prime);
  if (C_test_prime === 0 || C_ref_prime === 0) {
    // a neutral colour has no hue to average
  } else if (Dh_prime_abs <= 180) H_avg_prime = f(H_avg_prime / 2);
  else if (Dh_prime_abs > 180 && H_avg_prime < 360) H_avg_prime = f(f(H_avg_prime + 360) / 2);
  else if (Dh_prime_abs > 180 && H_avg_prime >= 360) H_avg_prime = f(f(H_avg_prime - 360) / 2);

  const T = f(
    f(
      f(f(1 - f(F_017 * cosf(deg2radf(f(H_avg_prime - 30))))) + f(F_024 * cosf(f(2 * deg2radf(H_avg_prime))))) +
        f(F_032 * cosf(f(f(3 * deg2radf(H_avg_prime)) + deg2radf(6)))),
    ) - f(F_020 * cosf(f(f(4 * deg2radf(H_avg_prime)) - deg2radf(63)))),
  );

  const S_L = f(1 + f(f(F_0015 * sqf(f(L_avg - 50))) / sqrtf(f(20 + sqf(f(L_avg - 50))))));
  const S_C = f(1 + f(F_0045 * C_avg_prime));
  const S_H = f(1 + f(f(F_0015 * C_avg_prime) * T));
  const R_T = f(
    f(-2 * C_avg_7_ratio_sqrt) * sinf(f(deg2radf(60) * f(Math.exp(-sqf(f(f(H_avg_prime - 275) / 25)))))),
  );

  const dl = sqf(f(DL / S_L));
  const dc = sqf(f(DC_prime / S_C));
  const dh = sqf(f(DH_prime / S_H));
  return sqrtf(f(f(f(dl + dc) + dh) + f(f(R_T * f(DC_prime / S_C)) * f(DH_prime / S_H))));
}

export type AccuracyRating = "very good" | "good" | "passable" | "bad";

export interface AccuracySummary {
  /** Mean of the per-patch differences. */
  avg: number;
  max: number;
  /** Index of the patch with the largest difference (0 when none is above zero). */
  worst: number;
  rating: AccuracyRating;
}

const VERY_GOOD = f(1.2);
const GOOD = f(2.3);
const PASSABLE = f(3.4);

/** The readout under the chart tool: average, maximum and worst patch of the input differences, and the verdict on the average. */
export function accuracySummary(deltas: ArrayLike<number>): AccuracySummary {
  let avg = 0;
  let max = 0;
  let worst = 0;
  for (let k = 0; k < deltas.length; k++) {
    avg = f(avg + deltas[k]);
    if (deltas[k] > max) {
      max = f(deltas[k]);
      worst = k;
    }
  }
  avg = f(avg / f(deltas.length));

  const rating: AccuracyRating =
    avg <= VERY_GOOD ? "very good" : avg <= GOOD ? "good" : avg <= PASSABLE ? "passable" : "bad";
  return { avg, max, worst, rating };
}
