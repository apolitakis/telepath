/**
 * Plays from a written list of moves and takes pictures on the way. The same moves always give the same game, so to try
 * something else, change the end of the list and run it again.
 *
 *   node tools/play.ts "situation=pair" "turn 20, go f 60, shot, hold spike 40, shot, film 30"
 *
 * go <f b l r, or two of them> <ticks> [buttons...]   walk, with buttons held: sprint crouch listen spike left right jump dash use
 * turn <degrees> [buttons...], to the left when positive            look <degrees> [buttons...] up, absolute
 * aim <n> [buttons...]    turns to the head of person n (1, 2, ...)
 * press <button> [ticks after]                         hold <button...> <ticks>        wait <ticks>
 * until <event> [buttons...]                            goes on until the world tells of it: shot, stopped, slam, ... 15 seconds at most
 * feel <n> <fear anger calm grief or longing>           fills person n with it
 * raise <meters>         lifts you straight up, to fall from there
 * health <0 to 100>      what you have left, and 0 knocks you out        focus <0 to 100>
 * safe                   nobody can knock you out from here on
 * want <0 to 5>          tells the police that much about you
 * face <patrol gunship or tank>   looks at the nearest of them      meet <tank>   goes on until one is at work
 * at <x> <y> <z> <yaw>   puts you there
 * race <id>              starts a time trial, its count and all        fly <ticks>   a pilot flies on from there
 * pad                    shows the buttons of a controller
 * shot [name]                                          film <ticks>  a picture every 5 ticks while nothing is pressed
 * film <ticks> <button...>                             the same with buttons held
 * 60 ticks are a second. Pictures go to out/play, numbered, and out/play/sheet.jpg holds them all.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { BUTTON } from '../src/sim/input.ts';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

const [query = '', script = 'shot'] = process.argv.slice(2);
const out = process.env.OUT ?? 'out/play';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: Number(process.env.WIDE ?? 960), height: Number(process.env.HIGH ?? (Number(process.env.WIDE ?? 960) * 9) / 16) } });
page.setDefaultTimeout(240_000);
const problems = watchForProblems(page);
await openGame(page, server.url, query);

let pitch = 0;
const shots: string[] = [];
const bits = (names: string[]): number => names.reduce((sum, n) => {
  if (!(n in BUTTON)) throw new Error(`No button "${n}". There are: ${Object.keys(BUTTON).join(', ')}`);
  return sum | BUTTON[n as keyof typeof BUTTON];
}, 0);
const step = (ticks: number, input: object = {}): Promise<void> => page.evaluate(([n, i]) => window.telepath!.step(n, i), [ticks, { pitch, help: 0.07, ...input }] as const);
async function shoot(name = ''): Promise<void> {
  await page.evaluate(() => window.telepath!.draw());
  const path = `${out}/${String(shots.length).padStart(2, '0')}${name && `-${name}`}.png`;
  await page.screenshot({ path });
  shots.push(path);
}

for (const line of script.split(/[,\n;]/).map((l) => l.trim()).filter(Boolean)) {
  const [what, ...rest] = line.split(/\s+/);
  if (what === 'go') {
    const [way, ticks, ...buttons] = rest;
    const on = (c: string): number => (way.includes(c) ? 127 : 0);
    await step(Number(ticks), { moveX: on('r') - on('l'), moveY: on('f') - on('b'), buttons: bits(buttons) });
  } else if (what === 'turn') {
    // Over a few ticks, as a hand would.
    const by = (Number(rest[0]) * Math.PI) / 180;
    for (let i = 0; i < 6; i++) await step(1, { yaw: await page.evaluate((d) => window.telepath!.controls.yaw + d, by / 6), buttons: bits(rest.slice(1)) });
  } else if (what === 'look') {
    pitch = (Number(rest[0]) * Math.PI) / 180;
    await step(2, { buttons: bits(rest.slice(1)) });
  } else if (what === 'safe') await page.evaluate(() => void (window.telepath!.world.mercy = true));
  else if (what === 'focus') await page.evaluate((n) => void (window.telepath!.world.player.lift = n / 100), Number(rest[0]));
  else if (what === 'health') await page.evaluate((n) => {
    const { world: w } = window.telepath!;
    if (n > 0) Object.assign(w.player, { health: n, hurtAt: w.tick });
    else w.hurtPlayer(999, 0, Math.sin(w.player.yaw), Math.cos(w.player.yaw), 'shot');
  }, Number(rest[0]));
  else if (what === 'raise') await page.evaluate((by) => void Object.assign(window.telepath!.world.player, { y: window.telepath!.world.player.y + by, grounded: false, vy: 0 }), Number(rest[0]));
  else if (what === 'want') await page.evaluate((n) => window.telepath!.want(n), Number(rest[0]));
  else if (what === 'at') await page.evaluate(([x, y, z, yaw]) => {
    const { world: w, controls } = window.telepath!;
    Object.assign(w.player, { x, y, z, vx: 0, vy: 0, vz: 0, flying: false });
    controls.yaw = (yaw * Math.PI) / 180;
  }, rest.map(Number)).then(() => step(4));
  else if (what === 'pad') await page.evaluate(() => {
    const { controls } = window.telepath!;
    controls.device = 'xbox';
    controls.onDevice?.();
  });
  else if (what === 'race') await page.evaluate((id) => {
    const t = window.telepath!;
    t.race(t.world.place.trials!.find((c) => c.id === id)!);
  }, rest[0]);
  else if (what === 'fly') await page.evaluate(async ([n, url]) => {
    const { steer } = (await import(url as string)) as typeof import('../src/sim/pilot.ts');
    const t = window.telepath!;
    for (let i = 0; i < Number(n); i++) {
      const { run } = t.world.race;
      const { player: p } = t.world;
      t.step(1, run?.phase === 'go' ? steer(t.world.space, { run, p }) : {});
    }
  }, [rest[0], '/src/sim/pilot.ts']);
  else if (what === 'face') {
    const [yaw, up] = await page.evaluate((kind) => {
      const { world: w } = window.telepath!;
      const v = w.alarm.vehicles.find((o) => o.kind === kind);
      if (!v) return [w.player.yaw, 0];
      const [dx, dy, dz] = [v.x - w.player.x, v.y + 1 - w.player.y - 1.6, v.z - w.player.z];
      return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))];
    }, rest[0]);
    pitch = up;
    await step(2, { yaw });
  } else if (what === 'meet') {
    for (let i = 0; i < 200; i++) {
      if (await page.evaluate((kind) => window.telepath!.world.alarm.vehicles.some((v) => v.kind === kind && ['work', 'stay'].includes(v.phase)), rest[0])) break;
      await step(10);
    }
  } else if (what === 'aim') {
    // At the head of person 1, 2 and so on, as well as a good player would.
    for (let i = 0; i < 6; i++) {
      const to = await page.evaluate((n) => {
        const { world, view, controls } = window.telepath!;
        const h = view.crowd.headOf(world.people[n - 1]);
        const e = view.camera.position;
        const yaw = Math.atan2(-(h.x - e.x), -(h.z - e.z));
        const turn = yaw - controls.yaw;
        return { yaw: controls.yaw + turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2)), pitch: Math.atan2(h.y - 0.1 - e.y, Math.hypot(h.x - e.x, h.z - e.z)) };
      }, Number(rest[0]));
      const from = await page.evaluate(() => window.telepath!.controls.yaw);
      pitch += (to.pitch - pitch) / (6 - i);
      await step(1, { yaw: from + (to.yaw - from) / (6 - i), buttons: bits(rest.slice(1)) });
    }
  } else if (what === 'press') {
    await step(2, { buttons: bits([rest[0]]) });
    await step(Number(rest[1] ?? 1));
  } else if (what === 'hold') await step(Number(rest.at(-1)), { buttons: bits(rest.slice(0, -1)) });
  else if (what === 'until') {
    for (let i = 0; i < 900; i++) {
      await step(1, { buttons: bits(rest.slice(1)) });
      if (await page.evaluate((name) => window.telepath!.world.happened.some((e) => e.what === name), rest[0])) break;
    }
  } else if (what === 'feel') {
    await page.evaluate(([n, f]) => {
      const { mind } = window.telepath!.world.people[Number(n) - 1];
      mind.feels = { ...mind.feels, what: f as typeof mind.feels.what, much: 1 };
    }, rest);
  } else if (what === 'wait') await step(Number(rest[0]));
  else if (what === 'shot') await shoot(rest[0]);
  else if (what === 'film') for (let i = 0; i < Number(rest[0]); i += Number(process.env.EVERY ?? 5)) {
    await step(Number(process.env.EVERY ?? 5), { buttons: bits(rest.slice(1)) });
    await shoot();
  } else throw new Error(`Don't know "${what}"`);
}
if (shots.length > 0) execFileSync('montage', [...shots, '-tile', shots.length > 4 ? '3x' : '2x', '-geometry', '640x+2+2', '-quality', '86', `${out}/sheet.jpg`]);
const end = await page.evaluate(() => {
  const { player, tick, people } = window.telepath!.world;
  return `tick ${tick}, you at ${player.x.toFixed(1)}, ${player.y.toFixed(1)}, ${player.z.toFixed(1)}, health ${Math.round(player.health)}${player.gone ? ', knocked out' : ''}. ${people.filter((p) => !p.down).length} of ${people.length} people still up`;
});
console.log(`${shots.length} pictures in ${out}. ${end}`);
for (const p of new Set(problems)) console.error(p);
await Promise.all([browser.close(), server.close()]);
process.exit(problems.length ? 1 : 0);
