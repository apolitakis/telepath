/**
 * Doing what somebody else thought of. Suggest puts one such wish into a mind, or a few in a row, and Choir gives the
 * same one to everybody who sings. The word for it follows from what the eyes rest on: a person, a door, a place, you.
 */
import type { InputFrame } from './input.ts';
import { cos, length, length3, sin } from './math.ts';
import { believe, NOBODY, PLAYER, recall, remember, ruling, sideOf } from './mind.ts';
import { away, faceTo, fight, glance, openDoors, say, sound, stop, walk, type Person } from './people.ts';
import { ground } from './powers.ts';
import { eyesOf, tell, type World } from './world.ts';

export type Act = 'talk' | 'hit' | 'open' | 'shut' | 'fetch' | 'go' | 'watch' | 'follow' | 'leave' | 'rest';
export interface Wish {
  do: 'wish';
  act: Act;
  /** The person it is about, the player, or NOBODY. */
  who: number;
  /** The place, or the middle of the door. */
  x: number; y: number; z: number;
  door: number;
  /** Ticks it lasts from when it starts, and ticks so far. */
  long: number;
  t: number;
  /** Ticks at the goal. */
  there: number;
  /** Where the idea came from. When they're done they look there. A choir knows whose idea it is. */
  from: { x: number; y: number; z: number } | null;
}
/** What a hand would ask for, before anybody is asked. */
export interface Ask {
  act: Act;
  who: number;
  x: number; y: number; z: number;
  door: number;
}

const LONG: Record<Act, number> = { talk: 720, hit: 540, open: 720, shut: 720, fetch: 3600, go: 900, watch: 420, follow: 1200, leave: 1200, rest: 780 };
/** How long a new idea holds even while they look right at you. */
const GRIP = 200;

export function newWish(ask: Ask, from: Wish['from']): Wish {
  return { do: 'wish', ...ask, long: LONG[ask.act], t: 0, there: 0, from };
}

/** What the eyes rest on, as something to ask of `subject`. `rough` picks the other verb for the same thing. */
export function askFor(w: World, input: InputFrame, person: Person | null, subject: number, rough: boolean): Ask {
  const none = { who: NOBODY, door: -1 };
  if (person) return { act: person.id === subject ? 'rest' : rough ? 'hit' : 'talk', door: -1, who: person.id, x: person.x, y: person.y, z: person.z };
  const [ex, ey, ez] = eyesOf(w);
  const flat = cos(input.pitch);
  const [dx, dy, dz] = [-sin(input.yaw) * flat, sin(input.pitch), -cos(input.yaw) * flat];
  const straight = (x: number, y: number, z: number): number => {
    const [ox, oy, oz] = [x - ex, y - ey, z - ez];
    return (ox * dx + oy * dy + oz * dz) / Math.max(0.1, length3(ox, oy, oz));
  };
  const { prize } = w;
  if (prize && prize.by < 0 && !prize.won && length3(prize.x - ex, prize.y - ey, prize.z - ez) < 24 && straight(prize.x, prize.y, prize.z) > 0.992) {
    return { ...none, act: 'fetch', x: prize.x, y: prize.y, z: prize.z };
  }
  // Your own feet, or the sky: that's you.
  if (input.pitch < -0.95 || (input.pitch > 0.5 && !w.space.ray(ex, ey, ez, dx, dy, dz, 26))) {
    return { ...none, act: rough ? 'leave' : 'follow', who: PLAYER, x: w.player.x, y: w.player.y, z: w.player.z };
  }
  const seen = w.space.ray(ex, ey, ez, dx, dy, dz, 26)?.t ?? 26;
  let door = -1;
  let best = 0;
  w.space.doors.forEach(({ def }, i) => {
    const [x, y, z] = [(def.x0 + def.x1) / 2, (def.y0 + def.y1) / 2, (def.z0 + def.z1) / 2];
    const far = length3(x - ex, y - ey, z - ez);
    // As wide as the door looks from here.
    const s = straight(x, y, z);
    if (far > 24 || far > seen + 1.6 || s < 1 - 0.32 / (1 + far * far * 0.5) || s < best) return;
    best = s;
    door = i;
  });
  if (door >= 0) {
    const { def } = w.space.doors[door];
    return { act: rough ? 'shut' : 'open', who: NOBODY, door, x: (def.x0 + def.x1) / 2, y: def.y0, z: (def.z0 + def.z1) / 2 };
  }
  return { ...none, act: rough ? 'watch' : 'go', ...ground(w, input) };
}

/** Why a mind won't have it, or null. */
export function wont(p: Person, act: Act): 'fear' | 'anger' | 'grief' | null {
  const rules = ruling(p.mind);
  if (rules === 'fear' && (act === 'hit' || act === 'talk' || act === 'fetch')) return 'fear';
  if (rules === 'anger' && (act === 'rest' || act === 'talk')) return 'anger';
  if (rules === 'grief' && act === 'hit') return 'grief';
  return null;
}

/** It gets into the mind, or waits behind the one that is there. */
export function giveWish(p: Person, wish: Wish): void {
  const { mind } = p;
  if (mind.wants.do === 'wish' && wish.from && mind.wants.from) {
    if (mind.plans.length < 3) mind.plans.push(wish);
    return;
  }
  mind.plans = [];
  start(p, wish);
}

function start(p: Person, wish: Wish): void {
  p.mind.wants = wish;
  p.mind.next = null;
  Object.assign(p, { way: null, cover: null, call: 0, wait: 0 });
  p.gun.phase = 'down';
}

const inChoir = (w: World, p: Person): boolean => w.powers.choir.includes(p.id);

/** Whether the wish still holds. Called instead of deciding, for as long as it does. */
export function holdsWish(w: World, p: Person): boolean {
  const { mind } = p;
  const wish = mind.wants;
  if (wish.do !== 'wish') return false;
  const sings = inChoir(w, p);
  if (!wish.from && !sings) return false;
  wish.t++;
  // Their own eyes tell them something better to do, once the idea has lost its grip.
  const caught = !sings && wish.t > GRIP && sideOf(mind, PLAYER) === 'foe' && (mind.sees.get(PLAYER) ?? 0) >= 1 && wish.act !== 'hit';
  const other = wish.who > 0 ? w.people[wish.who - 1] : null;
  if (wish.t < wish.long && !caught && !(other?.down) && !(wish.from && recall(mind, 'hurt', w.tick, 30) && wish.act !== 'hit')) return true;
  done(w, p, wish, caught);
  return mind.wants.do === 'wish';
}

function done(w: World, p: Person, wish: Wish, caught = false): void {
  const { mind } = p;
  p.way = null;
  p.gun.phase = 'down';
  if (!wish.from) {
    // Singers come back to whoever leads them.
    start(p, newWish({ act: 'follow', who: PLAYER, x: p.x, y: p.y, z: p.z, door: -1 }, null));
    return;
  }
  const next = mind.plans.shift();
  if (next && !caught) return start(p, next);
  mind.plans = [];
  mind.wants = { do: 'post' };
  if (caught) return;
  // Whose idea was that? They look where it came from, and those who hunt you go and see.
  const { x, y, z } = wish.from;
  mind.wary = Math.min(1, mind.wary + 0.22);
  say(w, p, 'idea');
  tell(w, 'wonder', 1, p.x, p.y + 1.6, p.z, p.id);
  if (sideOf(mind, PLAYER) === 'foe') believe(mind, PLAYER, x, y, z, 0.55, w.tick);
  mind.wants = { do: 'look', x, y: y + 1.4, z, until: w.tick + 150 };
}

/** One tick of doing it. Returns how low to stand. */
export function doWish(w: World, p: Person, wish: Wish): number {
  const { mind } = p;
  const finish = (): number => {
    done(w, p, wish);
    return 0;
  };
  switch (wish.act) {
    case 'hit': {
      const o = w.people[wish.who - 1];
      if ((w.tick + p.id) % 12 === 0 || !mind.where.has(o.id)) believe(mind, o.id, o.x, o.y, o.z, 1, w.tick);
      return fight(w, p, o.id);
    }
    case 'talk': {
      const o = w.people[wish.who - 1];
      if (!walk(w, p, o, p.kind.stroll * 1.4, 1.35)) return 0;
      faceTo(p, o.x, o.z, 7);
      if (wish.there++ === 0) {
        say(w, p, 'know');
        // Whoever is spoken to turns around, whatever they were doing.
        if (!o.shut && !o.ridden && o.mind.wants.do !== 'fight' && !inChoir(w, o)) {
          o.mind.wants = { do: 'meet', who: p.id, until: w.tick + 330 };
          o.gun.phase = 'down';
          o.way = null;
        }
      }
      if (wish.there % 130 === 90) say(w, wish.there % 260 === 90 ? o : p, 'talk');
      return wish.there > 330 ? finish() : 0;
    }
    case 'open':
    case 'shut': {
      const door = w.space.doors[wish.door];
      const there = length(wish.x - p.x, wish.z - p.z) < 1.35 && Math.abs(wish.y - p.y) < 1.2;
      if (!there && !walk(w, p, wish, p.kind.stroll * 1.5, 1.2)) return 0;
      stop(p);
      faceTo(p, wish.x, wish.z, 7);
      if (wish.there++ < 16) return 0;
      if (wish.act === 'open') {
        if (door.locked && !p.kind.gun && !(inChoir(w, p) && w.powers.choir.length >= 3)) return finish();
        Object.assign(door, { wide: true, shutAt: 0, locked: false });
      } else Object.assign(door, { wide: false, shutAt: 0, locked: true });
      tell(w, 'door', 1, wish.x, wish.y + 1, wish.z, p.id);
      return finish();
    }
    case 'fetch': {
      const { prize } = w;
      if (!prize || prize.won || (prize.by >= 0 && prize.by !== p.id)) return finish();
      if (prize.by < 0) {
        if (walk(w, p, prize, p.kind.stroll * 1.5, 1.1) && wish.there++ > 12) {
          prize.by = p.id;
          if (!prize.woken) {
            prize.woken = true;
            if (ruling(mind) !== 'calm') {
              tell(w, 'cry', 1, prize.x, prize.y, prize.z);
              sound(w, 'cry', prize.x, p.y, prize.z, p.id, 40);
            }
          }
          tell(w, 'prize', 1, prize.x, prize.y, prize.z, p.id);
        }
        return 0;
      }
      if (walk(w, p, w.player, p.kind.hurry * 0.8, 1.7)) {
        prize.by = PLAYER;
        tell(w, 'prize', 1, w.player.x, w.player.y + 1, w.player.z, PLAYER);
        return finish();
      }
      return 0;
    }
    case 'go':
      if (walk(w, p, wish, p.kind.stroll * 1.7, 0.7)) {
        glance(w, p, 0.5);
        if (wish.from && ++wish.there > 260) return finish();
      }
      return 0;
    case 'watch':
      stop(p);
      faceTo(p, wish.x, wish.z, 6);
      return 0;
    case 'follow': {
      // A few steps behind, each at a place of their own.
      const at = w.powers.choir.indexOf(p.id);
      const turn = at < 0 ? 0 : ((at % 2 ? 1 : -1) * Math.ceil((at + 1) / 2)) * 0.55;
      const far = 2.1 + (at < 0 ? 0 : at * 0.28);
      const { player } = w;
      const to = { x: player.x + sin(player.yaw + turn) * far, y: player.y, z: player.z + cos(player.yaw + turn) * far };
      const late = length(to.x - p.x, to.z - p.z);
      if (late > 1.4) walk(w, p, to, late > 5 ? p.kind.hurry : p.kind.stroll * 1.8, 0.9);
      else {
        stop(p);
        faceTo(p, player.x - sin(player.yaw) * 6, player.z - cos(player.yaw) * 6, 5);
      }
      if (at >= 0) wish.t = 0;
      return player.low > 0.5 ? 1 : 0;
    }
    case 'leave':
      if (wish.there === 0) {
        Object.assign(wish, away(w, p, w.player));
        wish.there = 1;
      }
      if (walk(w, p, wish, p.kind.stroll * 1.7, 0.8)) glance(w, p, 0.6);
      return 0;
    case 'rest':
      stop(p);
      if (wish.t === 40) remember(mind, 'blank', w.tick, PLAYER, p.x, p.y, p.z);
      // Eyes shut.
      p.blind = Math.max(p.blind, 3);
      mind.sees.clear();
      p.look *= 0.94;
      openDoors(w, p);
      return 1;
  }
}
