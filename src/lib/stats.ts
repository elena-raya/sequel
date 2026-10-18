// Two-proportion test maths, written out so it can be checked against textbook values.

// Inverse of the standard normal CDF (Acklam's rational approximation, relative error about 1e-9).
export function normalQuantile(p: number): number {
  if (p <= 0 || p >= 1) throw new RangeError("p must be between 0 and 1");
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - low) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

export function normalPdf(x: number, mean = 0, sd = 1): number {
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

export type SampleSizeInput = {
  baseline: number; // control rate, for example 0.10
  delta: number; // smallest absolute lift worth detecting, for example 0.02
  alpha?: number; // two-sided
  power?: number;
};

// n per group = 2 (z(1-alpha/2) + z(power))^2 * pbar (1 - pbar) / delta^2, with pbar the mean of the two rates.
export function sampleSizePerGroup({ baseline, delta, alpha = 0.05, power = 0.8 }: SampleSizeInput): number {
  if (baseline <= 0 || baseline >= 1) throw new RangeError("baseline must be between 0 and 1");
  if (delta <= 0) throw new RangeError("delta must be positive");
  const treated = baseline + delta;
  if (treated >= 1) throw new RangeError("baseline plus delta must be below 1");
  const pbar = (baseline + treated) / 2;
  const z = normalQuantile(1 - alpha / 2) + normalQuantile(power);
  return Math.ceil((2 * z * z * pbar * (1 - pbar)) / (delta * delta));
}

export function runDays(perGroup: number, eligiblePerDay: number): number {
  if (eligiblePerDay <= 0) return Infinity;
  return Math.ceil((2 * perGroup) / eligiblePerDay);
}

// Wald 95% interval for the difference between two proportions.
export function diffInterval(x1: number, n1: number, x2: number, n2: number, z = 1.959964) {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const diff = p1 - p2;
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  return { diff, low: diff - z * se, high: diff + z * se };
}
