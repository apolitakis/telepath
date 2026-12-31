import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';

const [at, share, error] = process.argv.slice(2);
await MeshoptSimplifier.ready;
const read = (e, T) => { const b = readFileSync(`${at}.${e}`); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const v = read('v', Float32Array), index = read('i', Uint32Array);
const n = v.length / 8, p = new Float32Array(n * 3), a = new Float32Array(n * 5);
for (let i = 0; i < n; i++) { p.set(v.subarray(i * 8, i * 8 + 3), i * 3); a.set(v.subarray(i * 8 + 3, i * 8 + 8), i * 5); }
const target = Math.floor((index.length * Number(share)) / 3) * 3;
const [out, off] = MeshoptSimplifier.simplifyWithAttributes(index, p, 3, a, 5, [0.3, 0.3, 0.3, 0.6, 0.6], null, target, Number(error), ['Prune']);
console.log(`${index.length / 3} to ${out.length / 3} triangles, off by ${off.toFixed(4)}`);
writeFileSync(`${at}.o`, out);
