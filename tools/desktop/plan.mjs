/** What `--bench` looks at, and how it shows what it found. */

/**
 * The level of Graphics Quality the game starts with, and the highest one. `tests/quality.test.ts` holds both against `PRESETS`.
 * A level, a place or a flight that says `once` is measured on the computer's own screen only.
 */
export const LEVELS = [
  { name: 'High', hour: 0, set: { edges: 1, water: 1, smoke: 1, things: 1, towers: 1, rooms: 1, pictures: 2, sparks: 1, mirrors: 1, traffic: 1 } },
  { name: 'Ultra', hour: 0, set: { edges: 2, water: 2, smoke: 2, things: 2, towers: 2, rooms: 2, pictures: 3, sparks: 2, mirrors: 2, traffic: 2 } },
];
const NOON = { ...LEVELS[0], name: 'High, at noon', hour: 12.5, once: true };
/** The first is so small that the card has next to nothing to paint. What is left is what the processor and the driver need, which no picture can beat. */
const SIZES = [[480, 270], [2560, 1440], [3840, 2160]];
const ALWAYS = 'manual&mute&lesson=none&set=detail:2,fps:0';

/**
 * What each option costs: at a few places, on the computer's own screen and from High, one option at a time is set to something else.
 * `tests/quality.test.ts` looks that they exist. What has `hide` is no option: a whole part of the picture is left out, to see what it costs.
 */
export const SWAPS = [
  { name: 'Reflections: Static', set: { mirrors: 0 } },
  { name: 'Reflections: Full', set: { mirrors: 2 } },
  { name: 'Reflection Quality: Low', set: { water: 0 } },
  { name: 'Traffic Density: Low', set: { traffic: 0 } },
  { name: 'Traffic Density: High', set: { traffic: 2 } },
  { name: 'Street Traffic: Off', set: { roads: 0 } },
  { name: 'Character Detail: Low', set: { bodies: 0 } },
  { name: 'Prop Draw Distance: Low', set: { things: 0 } },
  { name: 'Building Detail: Low', set: { towers: 0 } },
  { name: 'Building Interiors: Low', set: { rooms: 0 } },
  { name: 'Landmark Detail: Low', set: { landmarks: 0 } },
  { name: 'Volumetric Lighting: Low', set: { air: 0 } },
  { name: 'MSAA: 2x', set: { msaa: 1 } },
  { name: 'MSAA: Off', set: { msaa: 0 } },
  { name: 'without the lights of cars', hide: 'lights', set: {} },
  { name: 'without cars', hide: 'cars', set: {} },
  { name: 'without people', hide: 'people', set: {} },
];

/** Places are x, y, z, yaw and pitch as in the address, taken from tools/scenes.ts. */
export const LOADS = [
  {
    map: 'crossing', query: `map=crossing&at=10,0,9.6,42,10&${ALWAYS}`, levels: [...LEVELS, NOON], sizes: SIZES,
    places: [
      { name: 'street corner', at: [10, 0, 9.6, 42, 10] },
      { name: 'down the south street', at: [-10, 0, 44, -14, 6] },
      { name: 'arcade', at: [14, 5.4, -12, -45, -2] },
      { name: 'on the roof, 103 m up', at: [15, 102.8, -36, 115, -12] },
      { name: 'a street in the square mile', at: [0, 0, -180, 178, 3] },
      { name: 'over the square mile', at: [-130, 140, -250, 160, -20] },
      { name: 'a street in Kagura', at: [580.4, 0, -1740, 0, 10] },
      { name: 'over the city, 260 m up', at: [300, 260, 1500, 20, -14] },
      // Where Alex played on 2 January 2027 at 42 to 73 frames a second.
      { name: 'the street under The Twist', at: [186.8, 0, 54.8, -255, 3], swaps: true },
      { name: 'the street south of The Twist', at: [190, 0, 121, -166, 3], swaps: true },
      { name: 'a quiet street far out', at: [-3000.7, 0, 1502.9, -345, 2], swaps: true },
      { name: 'over the roofs, 190 m up', at: [208.5, 191, -397, -231, 0], swaps: true },
    ],
    swaps: SWAPS,
    flights: [
      // From the street up past the towers and back down.
      { name: 'flying up and back', seconds: 10, path: [[10, 2, 30, 20, 10], [0, 20, 10, 60, 5], [-20, 60, -5, 140, -10], [0, 115, 0, 220, -35], [20, 60, 20, 300, -20], [10, 3, 20, 380, 5]] },
      // Three districts, as fast as somebody flies there. The city is built on the way, so here the slowest frames tell the most.
      { name: 'flying across the city', seconds: 36, once: true, path: [[100, 90, -600, 0, -8], [580, 70, -1740, 0, -8]] },
    ],
  },
  {
    map: 'plaza', query: `at=6,0,20,18,-2&${ALWAYS}`, levels: LEVELS, sizes: SIZES,
    places: [
      { name: 'plaza', at: [6, 0, 20, 18, -2] },
      { name: 'market', at: [-11.5, 0, 17, -35, 2] },
    ],
    flights: [],
  },
];

/** One small picture at the lowest settings, which even a computer without a graphics card gets through. */
export const SHORT = {
  map: 'plaza', query: 'at=6,0,20,18,-2&manual&mute&lesson=none&set=detail:0,smoke:0,towers:0,water:0,fps:0', sizes: [[320, 200]],
  levels: [{ name: 'lowest', set: {} }], places: [LOADS[1].places[0]], flights: [{ name: 'flying', seconds: 10, path: [LOADS[1].places[0].at, LOADS[1].places[1].at] }],
};

const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const ms = (v) => (v === null ? '' : v.toFixed(1));

/** What each option gains or costs, in milliseconds a frame, over all places where it was tried. The largest gain comes first. */
export function swapped(tests) {
  const all = new Map();
  for (const t of tests) if (t.swap) all.set(t.swap, [...(all.get(t.swap) ?? []), { place: t.place, gain: 1000 / t.plain - 1000 / t.fps, from: t.plain, to: t.fps }]);
  return [...all].map(([name, at]) => ({ name, at, gain: at.reduce((sum, { gain }) => sum + gain, 0) / at.length })).toSorted((a, b) => b.gain - a.gain);
}

/** The results as a plain page. */
export function page({ build, when, computer: c, loads, tests, problems }, title) {
  const swaps = swapped(tests);
  const rows = tests.filter((t) => !t.swap).map((t) => `<tr><td>${safe(t.map)}, ${safe(t.place)}<td>${safe(t.level)}<td>${t.size.join(' x ')}${t.size.join() === c.own?.join() ? ', this screen' : ''}<td><b>${Math.round(t.fps)}</b><td>${Math.round(t.low)}<td>${ms(t.script)}<td>${ms(t.card)}<td>${t.busy === null ? '' : `${Math.round(t.busy)}%`}<td>${t.watts === null ? '' : Math.round(t.watts)}<td>${t.calls}<td>${(t.triangles / 1e6).toFixed(1)}`);
  return `<!doctype html><meta charset="utf-8"><title>${safe(title)}, measured</title>
<style>body{background:#0b0d10;color:#dfe3e6;font:15px/1.5 "Segoe UI",sans-serif;margin:40px}table{border-collapse:collapse}td,th{padding:5px 18px 5px 0;border-bottom:1px solid #2a3036;text-align:left;font-variant-numeric:tabular-nums}th{color:#8d979f;font-weight:400}b{color:#fff}</style>
<h1>${safe(title)}, measured</h1>
<p>${safe(c.card)}, driver ${safe(c.driver ?? 'unknown')}. ${safe(c.processor)}, ${c.threads} threads, ${c.memory} GB. Screen ${safe(c.screen)}. Build ${safe(build)}, ${safe(when.slice(0, 16).replace('T', ' '))} UTC.
<p>${loads.map((l) => `${safe(l.map)} opened in ${l.seconds.toFixed(0)} s`).join(', ')}. Alt+F4 closes this.
<table><tr><th>Place<th>Settings<th>Picture<th>Frames a second<th>Slowest 1%<th>Processor, ms<th>Card, ms<th>Card busy<th>Watts<th>Draws<th>Million triangles</tr>${rows.join('</tr>')}</tr></table>
${swaps.length ? `<h2>What one option changes, from High</h2><table><tr><th>Option<th>Milliseconds a frame saved${swaps[0].at.map(({ place }) => `<th>${safe(place)}`).join('')}</tr>${swaps.map(({ name, gain, at }) => `<tr><td>${safe(name)}<td><b>${gain.toFixed(1)}</b>${at.map(({ from, to }) => `<td>${Math.round(from)} to ${Math.round(to)}`).join('')}</tr>`).join('')}</table>` : ''}
${problems.filter((p) => !p.includes('warning X')).map((p) => `<p>${safe(p)}`).join('')}`;
}
