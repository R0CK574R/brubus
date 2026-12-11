import { Color, SRGBColorSpace } from "three";

export type RGB = [number, number, number];

/** "#rrggbb" as sRGB floats in 0..1. */
export function srgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const _c = new Color();
/** Write an sRGB colour into a vertex-colour array, converted to three's linear working space. */
export function putLinear(out: Float32Array, i: number, c: RGB): void {
  _c.setRGB(c[0], c[1], c[2], SRGBColorSpace);
  out[i * 3] = _c.r; out[i * 3 + 1] = _c.g; out[i * 3 + 2] = _c.b;
}
