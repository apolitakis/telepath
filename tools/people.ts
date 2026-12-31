/** Somebody in every state they can be in, on one sheet: node tools/people.ts [kind]. Goes to out/people.
 * In order: stand, walk, ready, aim, fear, cower, anger. Then calm, grief, longing, daze, crack, cover, run. */
import { mkdirSync } from 'node:fs';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

const STATES: Record<string, string> = {
  stand: '', walk: 'p.vx = 0; p.vz = 1.5; p.strode = 1.2;', ready: 'p.mind.wants = { do: "search", x: 0, y: 0, z: 0, left: 1 };', aim: 'p.gun.phase = "aim"; p.gun.t = 20;',
  fear: 'p.mind.feels = { what: "fear", much: 1, about: -1 };', cower: 'p.mind.feels = { what: "fear", much: 1, about: -1 }; p.low = 1;',
  anger: 'p.mind.feels = { what: "anger", much: 1, about: -1 };', calm: 'p.mind.feels = { what: "calm", much: 1, about: -1 };',
  grief: 'p.mind.feels = { what: "grief", much: 1, about: -1 }; p.low = 1;', longing: 'p.mind.feels = { what: "longing", much: 1, about: -1 };',
  daze: 'p.daze = p.dazed = 20;', crack: 'p.daze = p.dazed = 60;', cover: 'p.mind.wants = { do: "fight", who: 0 }; p.low = 1;', run: 'p.vx = 0; p.vz = 4.2; p.strode = 0.3;',
};
mkdirSync('out/people', { recursive: true });
const kind = process.argv[2] ?? 'guard';
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: 1500, height: 520 } });
const problems = watchForProblems(page);
await openGame(page, server.url, 'at=2,0,10.4,0,-6&set=fov:75');
const all = Object.entries(STATES);
for (const [name, yaw] of [['front', 155], ['side', 70]] as const) {
  for (const [row, states] of [all.slice(0, 7), all.slice(7)].entries()) {
    await page.evaluate(([kind, states, yaw]) => {
      const t = window.telepath!;
      t.view.hands.root.visible = false;
      const w = t.stage(states.map((_, i) => ({ kind, at: [-1.6 + i * 1.15, 0, 15.6], yaw })));
      // eslint-disable-next-line no-new-func
      states.forEach(([, code], i) => new Function('p', code)(w.people[i]));
      for (let i = 0; i < 30; i++) t.view.crowd.update(w, 1, 1000 + i * 0.06);
      t.view.draw(w, { x: 1.85, y: 1.5, z: 20.1, yaw: 0, pitch: -0.1, roll: 0 }, 1001.8);
    }, [kind, states, yaw] as const);
    await page.screenshot({ path: `out/people/${kind}-${name}-${row}.png` });
  }
}
for (const p of new Set(problems)) console.error(p);
await Promise.all([browser.close(), server.close()]);
