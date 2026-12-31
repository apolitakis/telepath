import { BufferAttribute, BufferGeometry } from 'three';

// The same curve as `rib` in art/props/brolly.py.
const TOP = 0.72, WIDE = 0.52, DEEP = 0.25, BOW = 1.12, RIBS = 8;

/** The film of an umbrella between its eight ribs: straight from rib to rib, a little slack, cut in at the rim. uv is (rib, way out from the pole). */
export function dome(across = 10, out = 22): BufferGeometry {
  const p: number[] = [], uv: number[] = [], index: number[] = [];
  const n = RIBS * across;
  for (let i = 0; i <= n; i++) {
    const rib = i / across, part = rib % 1, a = ((rib * 45 + 22.5) * Math.PI) / 180;
    const local = ((part - 0.5) * Math.PI) / 4, chord = Math.cos(Math.PI / 8) / Math.cos(local), slack = Math.sin(part * Math.PI);
    for (let k = 0; k <= out; k++) {
      const v = k / out, t = v * (1 - 0.045 * slack * v * v) * BOW;
      const r = ((WIDE * Math.sin(t)) / Math.sin(BOW)) * (1 + (chord - 1) * v), y = TOP - (DEEP * (1 - Math.cos(t))) / (1 - Math.cos(BOW)) - 0.012 * slack * Math.sin(v * Math.PI);
      p.push(r * Math.cos(a), y, -r * Math.sin(a));
      uv.push(rib, v);
      if (i < n && k < out) {
        const q = i * (out + 1) + k;
        index.push(q, q + 1, q + out + 2, q, q + out + 2, q + out + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
