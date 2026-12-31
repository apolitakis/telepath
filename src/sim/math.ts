/**
 * The only trigonometry the simulation may use. Math.sin and friends can differ in the last digit
 * between browsers, which would break replays, so these are built from exactly specified operations.
 * tests/sim-purity.test.ts enforces it.
 */
const TAU = Math.PI * 2;

export function sin(x: number): number {
  // Reduce to -PI..PI, fold to -PI/2..PI/2, then a Taylor polynomial (error under 4e-6).
  let a = x - TAU * Math.floor(x / TAU + 0.5);
  if (a > Math.PI / 2) a = Math.PI - a;
  else if (a < -Math.PI / 2) a = -Math.PI - a;
  const s = a * a;
  return a * (1 + s * (-1 / 6 + s * (1 / 120 + s * (-1 / 5040 + s / 362880))));
}

export function cos(x: number): number {
  return sin(x + Math.PI / 2);
}

export function length(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}

export function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

/** The natural logarithm of anything above 0, the same in every browser. */
export function ln(x: number): number {
  let halvings = 0;
  for (; x > 1.5; x /= 2) halvings++;
  for (; x < 0.75; x *= 2) halvings--;
  const t = (x - 1) / (x + 1);
  const s = t * t;
  return 2 * t * (1 + s * (1 / 3 + s * (1 / 5 + s * (1 / 7 + s * (1 / 9 + s / 11))))) + halvings * 0.6931471805599453;
}

export function length3(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}
