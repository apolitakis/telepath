import { describe, expect, it } from 'vitest';
import { CITY_AIR, CITY_DOORS, CITY_LIFTS, DISTRICT, DISTRICT_START, farBoxes } from '../src/content/index.ts';
import { DISTRICT_ENTRANCES } from '../src/content/district-ways.ts';
import { along, doorsOf, filling, panesOf, type Entrance } from '../src/content/entrances.ts';
import { tileAt } from '../src/content/city/streets.ts';
import { tile } from '../src/content/city/tile.ts';
import { DEEP, LOT_ENTRANCES, LOTS, OUTER } from '../src/content/mile/index.ts';
import { lotBoxes } from '../src/content/mile/lots.ts';
import { WAYS } from '../src/content/mile/ways-in.ts';
import { BUTTON, STILL } from '../src/sim/input.ts';
import { facing } from '../src/sim/lifts.ts';
import { Space } from '../src/sim/solid.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

/** Those outside of the square mile come with their tile, and here all at once. One elevator stands in an alley between other houses. */
const far = [...farBoxes(), ...[...OUTER, ...DEEP].flatMap(lotBoxes), ...tile(...tileAt(2118, 3084))!.plan.solids];
const CITY: Place = { boxes: DISTRICT, doors: CITY_DOORS, lifts: CITY_LIFTS, start: DISTRICT_START, air: CITY_AIR, far, reach: [-68, -56, 68, 56, 12] };
const [R, H] = [0.35, 1.75];
const ALL = [...DISTRICT_ENTRANCES, ...LOT_ENTRANCES].filter((e) => !e.fixed);

/** Puts the player somewhere, looking at a place. */
function stand(w: World, x: number, y: number, z: number, tx: number, tz: number): void {
  Object.assign(w.player, { x, y, z, vx: 0, vy: 0, vz: 0, grounded: true, flying: false, yaw: Math.atan2(x - tx, z - tz), pitch: 0 });
}
const look = (w: World, buttons = 0, more = {}): Parameters<typeof step>[1] => ({ ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, buttons, ...more });

describe('doors', () => {
  it('stand at every landmark that has a front, and each has elevators', () => {
    for (const { id } of [...LOTS, ...OUTER]) {
      // These are climbed by stairs or a path.
      if (!['bath', 'fort', 'foundry', 'furnace', 'gates'].includes(id)) expect(WAYS[id].lifts.length, `an elevator in ${id}`).toBeGreaterThan(0);
      // These are open to the street.
      if (!['carp', 'fort', 'foundry', 'furnace', 'gates', 'hung', 'loop', 'raindrop', 'well', 'wheel'].includes(id)) expect(WAYS[id].doors.filter((d) => !d.fixed).length, `a door in ${id}`).toBeGreaterThan(0);
    }
    expect(new Set(CITY_DOORS.map((d) => d.id)).size).toBe(CITY_DOORS.length);
  });

  it('keep a body out while they are shut and let it through, both ways, once they are open', () => {
    const space = new Space(DISTRICT, CITY_DOORS, far);
    for (const e of ALL) {
      const door = space.doors.find((d) => d.def.id === e.id)!, { many, leaf } = filling(e);
      // Through the middle, or through one leaf where a post stands before the other.
      const ways = many === 2 && leaf > 1.02 ? [leaf / 2, -leaf / 2] : [0];
      const through = (from: number, a: number): number | null => {
        let y = e.y;
        for (let out = from; Math.abs(out) <= 1.06; out -= Math.sign(from) * 0.1) {
          const [x, z] = along(e, a, out);
          y = space.floor(x, y + 0.32, z, R);
          if (!space.fits(x, y + 0.01, z, R, H)) return out;
        }
        return null;
      };
      const stuck = (from: number): number | null => { const all = ways.map((a) => through(from, a)); return all.includes(null) ? null : Math.min(...all.map((v) => Math.abs(v!))); };
      for (const from of [1.05, -1.05]) {
        space.move(e.x, e.z);
        Object.assign(door, { swing: 0, wide: false });
        expect(stuck(from) ?? 9, `${e.id} shut, from ${from}`).toBeLessThan(0.55);
        Object.assign(door, { swing: 1, wide: true });
        expect(stuck(from), `${e.id} open, from ${from}`).toBeNull();
      }
      // One sees through the glass and not through the frame around it.
      const [[x0, z0], [x1, z1]] = [along(e, 0.3, 0.8), along(e, 0.3, -0.8)];
      Object.assign(door, { swing: 0, wide: false });
      expect(space.clear(x0, e.y + 1.2, z0, x1, e.y + 1.2, z1), `${e.id} can be seen through`).toBe(true);
    }
  });

  it('fill their hole: leaves in the middle, glass for the rest, and nothing twice', () => {
    for (const [wide, high, leaves] of [[1.6, 2.4, 2], [2.13, 3.3, 1], [2.8, 2.8, 2], [5, 3.1, 2]] as const) {
      const e: Entrance = { id: 'x', x: 0, y: 0, z: 0, turn: 0, wide, high, leaves, metal: 0, light: 0 };
      const all = [...doorsOf([e]), ...panesOf([e])], area = all.reduce((n, b) => n + (b.x1 - b.x0) * (b.y1 - b.y0), 0);
      expect(area / (wide * high), `${wide} by ${high}`).toBeGreaterThan(0.85);
      expect(area / (wide * high), `${wide} by ${high}`).toBeLessThanOrEqual(1);
    }
  });

  it('open with Use from either side, swing away, shut by themselves, and fly open before somebody fast', () => {
    const w = createWorld(CITY, 'doors'), e = DISTRICT_ENTRANCES.find((d) => d.id === 'registry-front')!;
    const door = w.space.doors.find((d) => d.def.id === e.id)!;
    for (const side of [1, -1] as const) {
      const [x, z] = along(e, 0.5, side * 1.4);
      stand(w, x, e.y, z, x, e.z);
      step(w, look(w));
      step(w, look(w, BUTTON.use));
      expect(door.wide, `from side ${side}`).toBe(true);
      expect(door.way, `from side ${side}`).toBe(side);
      for (let i = 0; i < 500; i++) step(w, look(w));
      expect(door.wide).toBe(false);
      expect(door.swing).toBe(0);
    }
    const [x, z] = along(e, 0, 6);
    stand(w, x, e.y + 0.6, z, e.x, e.z);
    Object.assign(w.player, { flying: true, grounded: false, vz: -22 });
    for (let i = 0; i < 30 && !door.wide; i++) { Object.assign(w.player, { vz: -22, flying: true }); step(w, look(w)); }
    expect(door.wide).toBe(true);
    expect(w.happened.some((h) => h.what === 'burst')).toBe(true);
  });
});

describe('elevators', () => {
  const w = createWorld(CITY, 'lifts');
  it.each(CITY_LIFTS.map((l) => [l.id, l] as const))('%s: every door takes you to the next floor, where there is room to stand', (_, lift) => {
    lift.stops.forEach(({ name, fronts }, i) => fronts.forEach((f) => {
      const [nx, nz] = facing(f.turn), what = `${lift.id}, ${name}, ${f.x.toFixed(1)} ${f.z.toFixed(1)}`;
      w.space.move(f.x, f.z);
      const out = [1.15, 0.9, 0.7].find((o) => { const [x, z] = [f.x + nx * o, f.z + nz * o], y = w.space.floor(x, f.y + 0.4, z, R); return Math.abs(y - f.y) < 0.2 && w.space.fits(x, y + 0.01, z, R, H); });
      expect(out, `room before ${what}`).toBeDefined();
      stand(w, f.x + nx * out!, w.space.floor(f.x + nx * out!, f.y + 0.4, f.z + nz * out!, R), f.z + nz * out!, f.x, f.z);
      step(w, look(w));
      expect(w.lift?.front, what).toBe(f);
      step(w, look(w, BUTTON.use));
      const next = lift.stops[(i + 1) % lift.stops.length];
      expect(Math.abs(w.player.y - next.fronts[0].y), `${what} leads to ${next.name}`).toBeLessThan(0.3);
      expect(w.space.fits(w.player.x, w.player.y + 0.01, w.player.z, w.player.r, w.player.h)).toBe(true);
      // And stays there, with the doors behind.
      for (let k = 0; k < 40; k++) step(w, look(w));
      expect(Math.abs(w.player.y - next.fronts[0].y), `${next.name} of ${lift.id} holds`).toBeLessThan(0.3);
      expect(w.lift, 'nothing opens in your back').toBeNull();
    }));
  });
  it('take a flyer along too, and leave alone whoever only looks from afar', () => {
    const { fronts: [f] } = CITY_LIFTS[0].stops[0], [nx, nz] = facing(f.turn);
    stand(w, f.x + nx * 1.6, f.y + 0.5, f.z + nz * 1.6, f.x, f.z);
    Object.assign(w.player, { flying: true, grounded: false });
    step(w, look(w));
    step(w, look(w, BUTTON.use));
    expect(w.player.flying).toBe(false);
    stand(w, f.x + nx * 4, f.y, f.z + nz * 4, f.x, f.z);
    step(w, look(w));
    expect(w.lift).toBeNull();
  });
});

it('the whole crossing can still be walked to with its doors shut', () => {
  const world = createWorld(CITY, 'ways');
  for (const [x, y, z] of [[-20, 0, -13], [-15, 5.4, -14], [16, 0, -17], [20, 5.4, -21], [22, 0, 36], [40, 5.4, 34]]) expect(world.paths.find(DISTRICT_START, { x, y, z }), `${x} ${y} ${z}`).not.toBeNull();
});
