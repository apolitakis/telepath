/** What `--bench` looks at, and how it shows what it found. */

/** The settings a new player gets, and every one that costs time at its highest. */
const LEVELS = [
  { name: 'as it comes', set: { edges: 1, water: 1, smoke: 1, sparks: 1, things: 1, towers: 1, glow: 1 } },
  { name: 'everything up', set: { edges: 2, water: 2, smoke: 2, sparks: 2, things: 2, towers: 2, glow: 1 } },
];
/** The first is so small that the card has next to nothing to paint. What is left is what the processor and the driver need, which no picture can beat. */
const SIZES = [[480, 270], [1920, 1080], [2560, 1440], [3840, 2160]];
const ALWAYS = 'manual&mute&lesson=none&set=detail:2,fps:0';

/** Places are x, y, z, yaw and pitch as in the address, taken from tools/scenes.ts. */
export const LOADS = [
  {
    map: 'crossing', query: `map=crossing&at=10,0,9.6,42,10&${ALWAYS}`, levels: LEVELS, sizes: SIZES,
    places: [
      { name: 'street corner', at: [10, 0, 9.6, 42, 10] },
      { name: 'down the south street', at: [-10, 0, 44, -14, 6] },
      { name: 'on the skywalk', at: [10, 5.4, 8, 48, -4] },
      { name: 'arcade', at: [14, 5.4, -12, -45, -2] },
      { name: 'on the roof, 103 m up', at: [15, 102.8, -36, 115, -12] },
      { name: 'a street in the square mile', at: [0, 0, -180, 178, 3] },
      { name: 'over the square mile', at: [-130, 140, -250, 160, -20] },
    ],
    /** A flight from the street up past the towers and back down, in ten seconds. */
    flight: [[10, 2, 30, 20, 10], [0, 20, 10, 60, 5], [-20, 60, -5, 140, -10], [0, 115, 0, 220, -35], [20, 60, 20, 300, -20], [10, 3, 20, 380, 5]],
  },
  {
    map: 'plaza', query: `at=6,0,20,18,-2&${ALWAYS}`, levels: LEVELS, sizes: SIZES,
    places: [
      { name: 'plaza', at: [6, 0, 20, 18, -2] },
      { name: 'market', at: [-11.5, 0, 17, -35, 2] },
      { name: 'noodle bar', at: [-16.6, 0, 0.6, 90, 6] },
    ],
    flight: [],
  },
];

/** One small picture at the lowest settings, which even a computer without a graphics card gets through. */
export const SHORT = {
  map: 'plaza', query: 'at=6,0,20,18,-2&manual&mute&lesson=none&set=detail:0,smoke:0,towers:0,water:0,fps:0', sizes: [[320, 200]],
  levels: [{ name: 'lowest', set: {} }], places: [LOADS[1].places[0]], flight: [LOADS[1].places[0].at, LOADS[1].places[1].at],
};

const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const ms = (v) => (v === null ? '' : v.toFixed(1));

/** The results as a plain page. */
export function page({ build, when, computer: c, loads, tests, problems }, title) {
  const rows = tests.map((t) => `<tr><td>${safe(t.map)}, ${safe(t.place)}<td>${safe(t.level)}<td>${t.size.join(' x ')}${t.size.join() === c.own?.join() ? ', this screen' : ''}<td><b>${Math.round(t.fps)}</b><td>${Math.round(t.low)}<td>${ms(t.script)}<td>${ms(t.card)}<td>${t.busy === null ? '' : `${Math.round(t.busy)}%`}<td>${t.watts === null ? '' : Math.round(t.watts)}<td>${t.calls}<td>${(t.triangles / 1e6).toFixed(1)}`);
  return `<!doctype html><meta charset="utf-8"><title>${safe(title)}, measured</title>
<style>body{background:#0b0d10;color:#dfe3e6;font:15px/1.5 "Segoe UI",sans-serif;margin:40px}table{border-collapse:collapse}td,th{padding:5px 18px 5px 0;border-bottom:1px solid #2a3036;text-align:left;font-variant-numeric:tabular-nums}th{color:#8d979f;font-weight:400}b{color:#fff}</style>
<h1>${safe(title)}, measured</h1>
<p>${safe(c.card)}, driver ${safe(c.driver ?? 'unknown')}. ${safe(c.processor)}, ${c.threads} threads, ${c.memory} GB. Screen ${safe(c.screen)}. Build ${safe(build)}, ${safe(when.slice(0, 16).replace('T', ' '))} UTC.
<p>${loads.map((l) => `${safe(l.map)} opened in ${l.seconds.toFixed(0)} s`).join(', ')}. Alt+F4 closes this.
<table><tr><th>Place<th>Settings<th>Picture<th>Frames a second<th>Slowest 1%<th>Processor, ms<th>Card, ms<th>Card busy<th>Watts<th>Draws<th>Million triangles</tr>${rows.join('</tr>')}</tr></table>
${problems.filter((p) => !p.includes('warning X')).map((p) => `<p>${safe(p)}`).join('')}`;
}
