/**
 * Flies the time trials by itself, without drawing, and says how long each took and where it got stuck.
 *   node tools/fly.ts [id...]            as strong as the powers were first built, which Gold is measured with
 *   LEVEL=15 node tools/fly.ts [id...]   with every stat at that level, 15 for Platinum
 */
import { DISTRICT, DISTRICT_DOORS } from '../src/content/district.ts';
import { farBoxes, MILE_AIR } from '../src/content/mile/index.ts';
import { trialsIn } from '../src/content/trials.ts';
import { newPilot, pilot } from '../src/sim/pilot.ts';
import { grownAt, levels } from '../src/sim/growth.ts';
import { Space } from '../src/sim/solid.ts';

const space = new Space(DISTRICT, DISTRICT_DOORS, farBoxes());
const ids = process.argv.slice(2);
const grown = grownAt(levels(Number(process.env.LEVEL ?? 10)));
const since = performance.now();
const list = trialsIn(space);
console.log(`Courses laid out in ${(performance.now() - since).toFixed(0)} ms`);
for (const t of list) {
  if (ids.length && !ids.includes(t.id)) continue;
  const q = newPilot({ ...t, limit: 400 });
  const from = performance.now();
  let least = 1;
  let boosts = 0, ticks = 0, slow = 0;
  while (!q.over) {
    pilot(space, MILE_AIR, q, 1, grown);
    least = Math.min(least, q.p.lift);
    ticks++;
    if (process.env.SAY && ticks % 30 === 0) console.log(run0(q));
    if (q.p.running) boosts++;
    if (Math.hypot(q.p.vx, q.p.vy, q.p.vz) < 6) slow++;
    if (q.run.phase === 'go' && q.run.clock - q.run.since > 25) break;
  }
  const { run, p } = q;
  const s = run.splits;
  console.log(`${run.phase === 'done' ? 'ok  ' : 'FAIL'} ${t.id.padEnd(8)} ${run.clock.toFixed(1)} s, platinum ${t.platinum}, gold ${t.gold}, lift down to ${least.toFixed(2)}, boosted ${((boosts / ticks) * 100).toFixed(0)}%, slow ${((slow / ticks) * 100).toFixed(0)}%, ${(performance.now() - from).toFixed(0)} ms. Start ${[t.start.x, t.start.y, t.start.z].map((v) => v.toFixed(1)).join(' ')}`);
  console.log('     ', s.map((v, i) => (v - (s[i - 1] ?? 0)).toFixed(1)).join(' '));
  if (run.phase !== 'done') console.log(`      stuck before gate ${run.at}`, JSON.stringify(t.gates[run.at]), 'at', [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.lift].map((v) => v.toFixed(1)).join(' '));
}

/** Where somebody is, for SAY=1. */
function run0({ run, p }: ReturnType<typeof newPilot>): string {
  return `      ${run.clock.toFixed(1)} s  gate ${run.at}  ${[p.x, p.y, p.z].map((v) => v.toFixed(0)).join(' ')}  ${Math.hypot(p.vx, p.vy, p.vz).toFixed(0)} m/s  lift ${p.lift.toFixed(2)}${p.flying ? '' : ' on foot'}`;
}
