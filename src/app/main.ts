import { Color, Vector3 } from 'three';
import '../ui/theme.css';
import { TIMES } from '../content/hours.ts';
import { INK } from '../content/inks.ts';
import { aboard, ACT, AREAS, ARMOR, BLOCK, BLOCK_AIR, carAt, carried, carsNear, cranesNear, roosts, speaker, polesNear, speakersNear, walkAt, DECK, DISTRICT, DISTRICT_DOORS, DISTRICT_POST, DISTRICT_PRIZE, DISTRICT_SITUATIONS, DISTRICT_STANDS, DISTRICT_START, DOORS, CITY_AIR, cityThrong, cityTiles, cityWalks, farBoxes, GUNS, HALVES, hintsOf, HOISTS, hoistsNear, KINDS, KITS, LESSONS, LIFT, MILE_AIR, mileComes, mileHulls, mileWalks, OFFERED, POST, PLAZA_HULLS, plazaComes, PRIZE, RESPONSE, RIDERS, STREETS, ROOF_AIR, ROOF_PEOPLE, ROOFTOP, scenesFor, SHAPE, SITUATIONS, STANDS, START, stepsFor, struck, SYSTEMS, TEACHERS, THING, TONE, trainAt, trainsNear } from '../content/index.ts';
import { MANHATTAN } from '../content/island/area.ts';
import { ISLAND_CARS } from '../content/island/drive.ts';
import { ISLAND_AIR, ISLAND_START } from '../content/island/index.ts';
import { ISLAND_SITUATIONS } from '../content/island/people.ts';
import { islandThrong, islandWalks } from '../content/island/walks.ts';
import { loadIsland } from '../render/island/file.ts';
import { FEELING } from '../content/feelings.ts';
import { COURSES, trialsIn } from '../content/trials.ts';
import { newAlarm, want } from '../sim/alarm.ts';
import { PLAIN_TOP } from '../sim/flight.ts';
import { armed, GUN_IDS, gunNear, newArm, take, type GunId } from '../sim/guns.ts';
import type { InputFrame } from '../sim/input.ts';
import { BUTTON, STILL } from '../sim/input.ts';
import { lucid, pace as paceOf } from '../sim/lucid.ts';
import { FEELINGS, PLAYER, sideOf } from '../sim/mind.ts';
import { newPerson, type Cast } from '../sim/people.ts';
import { DT, newPlayer } from '../sim/player.ts';
import { newPowers, wheel, type HalfId } from '../sim/powers.ts';
import { chime } from '../sim/chime.ts';
import { createWorld, doorAhead, eyesOf, postAhead, prizeAhead, shutTo, standAhead, step, type Place, type World } from '../sim/world.ts';
import { beginRace, blips, markerNear, medal, racing, type Trial } from '../sim/race.ts';
import { POSES, type Pose } from '../render/hands.ts';
import { View, type Eyes } from '../render/view.ts';
import { MANNERS } from '../render/sparks.ts';
import { h } from '../ui/dom.ts';
import { fit, ui } from '../ui/fit.ts';
import { Sound } from '../audio/index.ts';
import { mindAhead } from '../sim/spike.ts';
import { demoPanel } from '../ui/demo.ts';
import { Loading, painted } from '../ui/loading.ts';
import { Typing } from '../ui/typing.ts';
import { Pages, type Film, type Row } from '../ui/pages.ts';
import { ACTIONS, keycap, padcap, prompt, sentence, type PadButton } from '../ui/prompts.ts';
import { Keys } from '../ui/keys.ts';
import { Ring } from '../ui/ring.ts';
import { casts, lit, QUICK } from './casts.ts';
import { knows, type Known } from '../sim/known.ts';
import { Voices } from '../ui/voices.ts';
import { CityMap } from '../ui/citymap.ts';
import type { Found, Here, Pin, Sheet } from '../ui/chart.ts';
import { IslandChart } from '../ui/islandmap.ts';
import { arrival } from '../content/island/streets.ts';
import { Gauges } from '../ui/gauges.ts';
import { Minimap, type Dot } from '../ui/minimap.ts';
import { RaceBoard, targets, clock as timed } from '../ui/race.ts';
import { Wanted } from '../ui/wanted.ts';
import { Clip, noted, save, shelf } from './clip.ts';
import { Behind } from './behind.ts';
import { BLACK, broken, ENDS, Signal } from './signal.ts';
import { causeOf, HealthBar } from '../ui/health.ts';
import { lastSpot, opening, stay, tell } from './stay.ts';
import { steer } from './steer.ts';
import { Controls, type Tool } from './controls.ts';
import { Clock } from './clock.ts';
import { Demo } from './demo.ts';
import { finished, keep, Lesson } from './lesson.ts';
import { addNote, asText, clearNotes, readNotes, type Note } from './notes.ts';
import { readOptions } from './options.ts';
import { SQUAD, UPSTAIRS, WAKE } from '../content/opening.ts';
import { NAME } from '../content/name.ts';
import { Opening } from './opening.ts';
import { Pace } from './pace.ts';
import { TimeTrials } from './trials.ts';
import { Keepsakes } from './keepsakes.ts';
import { DRAWER, Story } from './story.ts';
import { EXTRA, extraTip, foundIn, KIND_COLOR, NEW, POWER, powerName, powerTip, STAT, statTip } from '../content/growing.ts';
import { keepsakes, rides, taughtIn } from '../content/keepsakes.ts';
import { EXTRAS, HALFWAY, POWER_IDS, POWERS, powerLevel, progress, STATS, tally, toNext, TOP, type PowerId, type Strength } from '../sim/growth.ts';
import { keepsakesNear, kindOf } from '../sim/keepsakes.ts';
import { Finds } from '../ui/finds.ts';
import { CallerView } from '../ui/caller.ts';
import { CALLS } from '../content/story.ts';
import { lasting } from '../audio/calls.ts';
import { CITIES, keepSettings, loadSettings, SETTINGS } from './settings.ts';

declare const __BUILD__: string;
/** Which page this was built for: `manhattan` has one map, `game` all but that one. Empty in the whole game. */
declare const PAGE_MAP: string;

const options = readOptions(location.search);
/** The page got a newer game while you played, and you go on from here. */
const back = location.search ? null : lastSpot(__BUILD__);
const settings = loadSettings(options.set);
const radians = Math.PI / 180;
const clock = new Clock(options.hour ?? TIMES[settings.time].at);
/** To the next time of day, or the one before. */
function pass(by: number): void {
  if (worn !== 'night') return say('Time of day changes only in the Night city theme', 2.4);
  settings.time = (clock.time + by + TIMES.length) % TIMES.length;
  clock.go(settings.time, by, !options.manual);
  keepSettings(settings);
  say(TIMES[settings.time].name, 1.4);
}
/** An address that names something from the full set turns it on. */
if (options.set.powers === undefined && (options.hands.length > 0 || ![options.system, options.lesson, options.demo].every((id) => ['', '0', '1', 'none', 'lucid', 'basics'].includes(id) || scenesFor(true).some((s) => s.id === id)))) settings.powers = 1;
if (back) Object.assign(options, { map: back.map, situation: back.situation, at: [...back.at.slice(0, 3), ...back.at.slice(3).map((a) => (a * 180) / Math.PI)], hands: back.hands, system: back.system, god: back.god });
/** Whether only the basic powers are on. */
const basic = (): boolean => settings.powers === 0;
const behind = new Behind();

/** Some things get a word the first time, and never again. */
const told = new Set<string>();
function first(what: string, text: string | HTMLElement, forSeconds = 2.4): void {
  // In a race only the race speaks, and in the opening only its own lines. The rest waits for its next chance.
  if (told.has(what) || demo.on || waking || (racing(world) && !what.startsWith('trial '))) return;
  told.add(what);
  say(text, forSeconds);
}
/** What the wheel is set to: in a line the first time, and then only by name. */
function sayThing(): void {
  const s = world.powers;
  const { name, line } = s.left === 'dream' ? SHAPE[s.shape] : s.right === 'wish' ? TONE[s.rough ? 1 : 0] : THING[s.thing];
  const key = `thing ${name}`;
  if (told.has(key)) say(name, 0.8);
  else first(key, line, 3.2);
}
/** Which way of being a telepath is on, and what the stands put into its hands. */
let system = Math.max(0, SYSTEMS.findIndex((s) => s.id === options.system));
/** Which situation is on. */
let waits = 0;

const CITY: Place = { boxes: BLOCK, doors: DOORS, start: START, sea: { x: 1.5, y: 0, z: 21.8, yaw: Math.PI }, stands: STANDS, post: POST, prize: PRIZE, air: BLOCK_AIR, hulls: PLAZA_HULLS, comes: plazaComes };
/** Where the powers are taught: the roof across the canal. */
const HIGH: Place = { boxes: ROOFTOP, doors: [], start: DECK, sea: { x: 5, y: DECK.y, z: 65.4, yaw: 0 }, stands: TEACHERS, post: LIFT, reach: [-13, 64.5, 28.5, 87.5, DECK.y + 5], air: ROOF_AIR };
/** Two streets, four corners, and a way between them on three levels. */
const CROSS: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: DISTRICT_START, sea: { x: 0, y: 5.4, z: -8.4, yaw: 0 }, stands: DISTRICT_STANDS, post: DISTRICT_POST, prize: DISTRICT_PRIZE, reach: [-68, -56, 68, 56, 12], upstairs: UPSTAIRS, air: CITY_AIR, tiles: cityTiles, get far() { return farBoxes(); }, get walks() { return mileWalks(); }, walksAt: cityWalks, throng: cityThrong, comes: mileComes, aboard, carried, struck, riding: RIDERS, hoists: HOISTS, streets: STREETS, roosts, strength: 'found', keepsakes: keepsakes(), rides, speaker };
/** The real Manhattan, one tile after another out of its own file. */
const ISLAND: Place = { boxes: MANHATTAN.boxes, doors: [], start: ISLAND_START, reach: [-570, -1130, -440, -900, 12], air: ISLAND_AIR, ...ISLAND_CARS, strength: 'full', get walks() { return islandWalks(ISLAND_START.x, ISLAND_START.z); }, walksAt: islandWalks, throng: islandThrong };
type Where = 'plaza' | 'roof' | 'crossing' | 'manhattan';
const PLACES: Record<Where, { name: string; place: Place; area: (typeof AREAS)[number] }> = {
  plaza: { name: 'Plaza', place: CITY, area: AREAS[0] }, roof: { name: 'Rooftop', place: HIGH, area: AREAS[0] }, crossing: { name: 'Crossing', place: CROSS, area: AREAS[1] }, manhattan: { name: 'Manhattan', place: ISLAND, area: MANHATTAN },
};

/** The game starts on the crossing, as Alex asked on 1 January. An address that names something from the plaza, which was first, still leads there. */
const older = options.map !== '' || options.at !== null || options.demo !== '' || [options.look, options.situation, options.lesson].some((id) => id !== '' && id !== 'none');
let where: Where = (options.map || PAGE_MAP) === 'manhattan' ? 'manhattan' : options.map === 'crossing' || options.race !== '' || !older || DISTRICT_SITUATIONS.some((s) => s.id === options.situation) ? 'crossing' : (options.at?.[2] ?? 0) > 45 ? 'roof' : 'plaza';
/** What the menu offers. Only whoever starts on the island can come back to it. */
const WHERE = (Object.keys(PLACES) as Where[]).filter((w) => (PAGE_MAP === 'manhattan' ? w === 'manhattan' : w !== 'manhattan' || where === 'manhattan'));
/** The way to the island and back. It takes a file of its own and other settings, so the game opens again there. */
const ferry = (): Row[] => (PAGE_MAP ? [] : where === 'manhattan'
  ? [{ label: 'Leave Manhattan', press: () => void (location.search = ''), tip: 'Takes you back to the Crossing.' }]
  : [{ label: 'Manhattan', press: () => void (location.search = '?map=manhattan'), tip: 'A sandbox in the real city, with every power at full strength.' }]);
/** Whether you are on the roof, where the powers are taught. */
const high = (): boolean => where === 'roof';
/** Who can be waiting here, and how many of them the post offers. */
const waiting = (): typeof SITUATIONS => (where === 'manhattan' ? ISLAND_SITUATIONS : where === 'crossing' ? DISTRICT_SITUATIONS : SITUATIONS);
const offeredHere = (): number => (where === 'manhattan' ? 1 : where === 'crossing' ? DISTRICT_SITUATIONS.length - 1 : OFFERED);
const afterThis = (): number => (waits + 1) % offeredHere();
waits = Math.max(0, waiting().findIndex((s) => s.id === options.situation));

let courses: Trial[] | null = null;
function fresh(old?: World): World {
  const start = options.at && { x: options.at[0], y: options.at[1], z: options.at[2], yaw: (options.at[3] ?? 0) * radians };
  const { plan } = lesson;
  const scene = demo.on ? demo.scene : null;
  const situation = scene ? { id: `demo-${scene.id}`, name: scene.name, people: scene.people, start: scene.start } : plan ? { id: `lesson-${plan.id}`, name: plan.name, people: plan.people, start: plan.start } : waking ? { ...DISTRICT_SITUATIONS[0], id: 'opening', name: 'Prologue', start: WAKE, people: [...DISTRICT_SITUATIONS[0].people, ...SQUAD] } : high() ? { id: 'roof', name: 'Rooftop', people: ROOF_PEOPLE } : waiting()[waits];
  const passers = 'passers' in situation ? Math.round((situation.passers ?? 0) * [0.4, 1, 1.8][settings.crowd]) : 0;
  const w = createWorld({ ...PLACES[where].place }, options.seed, { ...situation, passers, ...(start ? { start } : {}) }, KINDS, old);
  // Looked up in the city once, which takes a moment.
  if (where === 'crossing') Object.assign(w.place, { trials: demo.on ? [] : (courses ??= trialsIn(w.space)) });
  const [left, right] = options.hands as (HalfId | '')[];
  if (!old) [w.powers.left, w.powers.right] = SYSTEMS[system].hands;
  if (!old && left !== undefined) w.powers.left = left && left in HALVES ? left : null;
  if (!old && right !== undefined) w.powers.right = right && right in HALVES ? right : null;
  if (scene) Object.assign(w.powers, newPowers(), { left: scene.hands?.[0] ?? null, right: scene.hands?.[1] ?? null });
  if (plan?.hands) [w.powers.left, w.powers.right] = plan.hands;
  w.powers.basic = basic();
  if (!old) for (const id of collected()) w.growth.found.add(id);
  tally(w.growth);
  w.mercy = high() || demo.on;
  w.god = god && !demo.on;
  return w;
}

/** How far the city's neon thinks you are, 0 to 1, or null for the truth. */
let pretend = options.progress;
/** What you found before, or what the address says for trying things out. */
const store = new Keepsakes();
function collected(): readonly string[] {
  if (!options.found) return store.ids;
  const many = Number(options.found);
  if (Number.isNaN(many)) return options.found.split(',');
  return STATS.flatMap((s) => keepsakes().filter((k) => k.id.startsWith(s) && !/-r/.test(k.id)).slice(-many || Infinity).map((k) => k.id));
}
/** How strong the powers are right now. They only grow in the city. Where they are taught or shown they are what they were first built as. */
function strengthNow(): Strength {
  const own = world.place.strength ?? 'plain';
  if (own === 'full') return own;
  return lesson.plan || demo.on ? 'plain' : ([own, 'plain', 'full'] as const)[settings.growth];
}
function grow(): void {
  const { growth } = world, now = strengthNow();
  if (growth.strength === now) return;
  growth.strength = now;
  tally(growth);
  world.meeting.near.length = 0;
}
store.onMore = (ids) => {
  if (options.found) return;
  // Somebody started over on the other computer, or found more there.
  world.growth.found.clear();
  for (const id of ids) world.growth.found.add(id);
  tally(world.growth);
};
/** Somebody pressed a key whose power they don't have yet. In the opening the room says what there is. */
function locked(p?: Known): void {
  if (waking || !p) return;
  if (p === 'stop') return say('You can only stop bullets after Bullet Time reaches level 10', 2.6);
  const extra = EXTRAS.find((x) => x === p);
  if (extra) return say(`${EXTRA[extra].name} is locked. Find it in ${taughtIn(extra).en}`, 2.6);
  say(`${POWER[p as PowerId].name} is locked. Collect more Keepsakes to unlock it`, 2.6);
}
/** What was found in this tick, in words. */
function foundSome(): void {
  const { growth: g, meeting: { last } } = world;
  if (world.tick === 420 && !waking && g.strength === 'found' && g.found.size === 0) first('weak', 'Your powers start weak. Collect Keepsakes around the city to upgrade them', 4.6);
  for (const e of world.happened) {
    if (e.what === 'unready') locked(e.lacks);
    else if (e.what === 'kite') first('kite', 'This Keepsake flies away. Chase it, or catch it with Burst, Stream or Black Hole', 3.6);
    else if (e.what === 'hop') first('hop', 'This Keepsake moves away from you. Use Bullet Time to reach it', 3.6);
    if (e.what !== 'keepsake' || !last) continue;
    if (!options.found) store.add(last.id);
    const kind = kindOf(last.id);
    if (kind === 'extra') {
      const extra = EXTRAS.find((x) => last.moves.includes(x));
      if (extra) finds.learned('New ability', EXTRA[extra].name, sentence(EXTRA[extra].how, controls.device), KIND_COLOR.extra);
      continue;
    }
    finds.stat(g, kind, e.how > 0);
    const turned = POWER_IDS.find((p) => last.moves.includes(POWERS[p].step));
    const came = (['pour', 'orb'] as const).find((p) => !had.has(p) && knows(world, p));
    if (came) finds.learned('New power', POWER[came].name, sentence(NEW[came]!, controls.device), INK[YOUNG_INK[came]][0]);
    else if (turned) finds.learned(`${POWER[turned].name} upgraded`, POWER[turned].grown, sentence(POWER[turned].how, controls.device), KIND_COLOR[kind]);
    else if (g.found.size === 1) first('keepsake', 'Keepsakes make your powers stronger. See them under Powers in the pause menu', 4.4);
  }
}
/** To the next one that is still out there, for trying things out. */
function toKeepsake(): void {
  const { player: me, growth: { found } } = world;
  const next = keepsakes().filter((k) => !found.has(k.id) && !k.on).toSorted((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).find((k) => Math.hypot(k.x - me.x, k.y - me.y, k.z - me.z) > 5);
  if (!next) return;
  world.space.move(next.x, next.z);
  Object.assign(world.player, newPlayer(next.x, next.y - 0.9, next.z + 2.4, controls.yaw), { lift: me.lift });
  settle();
  view.enter(world.place, next.y, next.z);
}

/** Every gun, and health and focus without end. Stays through restarts and maps. */
// Manhattan is a place to have fun in, as Alex asked on 2 January: everything works from the start, and nothing runs out.
let god = options.god || where === 'manhattan';
function deify(): void {
  god = !god;
  world.god = god && !demo.on;
  // Whoever lies there gets up again.
  if (god && world.player.gone) {
    Object.assign(world.player, { gone: false, health: 100 });
    world.fallen = null;
    out = 0;
  }
  holster();
  say(god ? 'God Mode on' : 'God Mode off');
  if (god) under.textContent = 'All weapons. Unlimited ammo, health and focus';
}
/** How fast time runs: 1, slowly, or not at all. */
let speed = 1;
const lesson = new Lesson();
/** The opening, while it's on. */
let waking: Opening | null = null;
const demo = new Demo();
const panel = demoPanel(demo);
if (where === 'manhattan') await loadIsland();
let world = fresh();
const loading = new Loading();
/** What the loading screen shows. The roof is on the plaza's map. */
const cover = (): string => (where === 'crossing' || where === 'manhattan' ? 'crossing' : 'plaza');
loading.open(cover(), PLACES[where].name);
if (!options.manual) await painted();
const view = new View(world, settings, PLACES[where].area);
view.coming = (step, much) => loading.at(step, much);
view.still = options.manual;
view.holding = (step) => (options.manual ? Promise.resolve() : loading.hold(step));
view.enter(world.place, world.player.y, world.player.z);
const controls = new Controls(window, settings);
const pages = new Pages(settings);
const fits = (): void => fit(settings.size, controls.device);
fits();
controls.pads.force = settings.vibration / 2;
addEventListener('resize', fits);
const voices = new Voices();
const wanted = new Wanted();
const trials = new TimeTrials();
const board = new RaceBoard();
const finds = new Finds();
const caller = new CallerView();
const sound = new Sound(settings);
sound.walls = (x, y, z, dx, dy, dz, far) => world.space.ray(x, y, z, dx, dy, dz, far, false)?.t ?? null;
if (!options.mute) sound.load();
/** What you heard before. Somebody called by the address counts for nothing. */
const heardCalls = options.call ? { ids: [] as string[], add(id: string) { this.ids.push(id); }, startOver() { this.ids.length = 0; } } : new Keepsakes('telepath.story', 'play/story');
const story = new Story(heardCalls, lasting);
if (settings.calls > 0) caller.load();
controls.yaw = world.player.yaw;
controls.pitch = (options.at?.[4] ?? 0) * radians;

const dot = h('div.dot');
const focus = focusArc();
const offer = h('div.offer', { hidden: true });
const word = h('div.word', { hidden: true });
const hint = h('div.hints', { hidden: true });
/** The keys of the powers, small in a corner and large on the page of controls. */
const keyboard = new Keys(false), blueprint = new Keys(true);
const ring = new Ring();
const perf = h('div.perf');
const dark = h('div.dark');
const lost = h('div.lost');
const health = new HealthBar();
const signal = new Signal();
const playing = h('div.playing', null, h('small', null, 'Now playing'), h('b'));
if (options.perf) settings.fps = 2;
const { map, minimap, charts } = maps();
const gauges = new Gauges();
minimap.root.append(gauges.root);
document.body.append(view.canvas, minimap.root, health.root, voices.root, wanted.calls, wanted.root, board.mark, board.root, dot, focus.root, offer, hint, keyboard.root, ring.root, finds.root, lesson.root, panel.root, word, caller.root, playing, map.root, dark, lost, pages.root, perf);
pages.first = [
  { label: 'Tutorial', press: () => { learn = true; pages.onGo(); }, tip: 'Learn movement and each power step by step.' },
  { label: 'Power Showcase', press: () => { watch(0); pages.onGo(); }, tip: 'Watch an automatic demo of every power.' },
  ...ferry(),
];


// --- The opening: see src/app/opening.ts for what happens when ---

/** Your eyelids, what to press, and the name of the game. */
const lids = h('div.lids', { hidden: true });
const ask = h('div.lesson.ask', { hidden: true });
const reveal = h('div.reveal', { hidden: true }, h('b', null, NAME));
document.body.insertBefore(lids, offer);
document.body.insertBefore(ask, offer);
document.body.insertBefore(reveal, offer);
let asked = '';
/** From the black on, wherever you are. */
function prologue(): void {
  quit();
  waking = new Opening();
  if (where !== 'crossing') go('crossing');
  else restart();
  word.style.opacity = '0';
}
/** The flat is as it was, and you lie in it. */
function wake(): void {
  const now = (waking = new Opening());
  now.onCue = (id) => story.cue(id);
  now.onEvent = (what) => {
    if (what === 'breach') view.flat.breach(view.casts);
    else if (what === 'loose') {
      view.flat.loose(world, view.casts);
      sound.play('shard');
    }
    else if (what === 'title') name();
    else if (what === 'over') {
      keep('opening');
      waking = null;
    }
  };
  now.begin(world, DISTRICT_SITUATIONS[0].people.length);
  view.flat.hang();
  view.enter(world.place, world.player.y, world.player.z);
  sound.play('ringing');
}
function name(): void {
  reveal.hidden = false;
  reveal.classList.remove('on');
  void reveal.offsetWidth;
  reveal.classList.add('on');
}
function leaveFlat(): void {
  if (!waking) return;
  waking = null;
  world.dark.clear();
  world.mercy = high();
  reveal.hidden = true;
}
function skipOpening(): void {
  keep('opening');
  leaveFlat();
  restart();
  view.enter(world.place, world.player.y, world.player.z);
  dark.classList.remove('on');
  void dark.offsetWidth;
  dark.classList.add('on');
}
/** How open your eyes are, second by second: twice they fall shut again. */
const BLINKS = [[0, 0], [1.3, 0], [1.9, 0.34], [2.4, 0.04], [3.2, 0.7], [3.6, 0.42], [4.5, 1]] as const;
function asks(): void {
  const t = waking?.beat === 'dark' ? waking.t * DT : 99;
  const i = BLINKS.findIndex(([at]) => at > t);
  const open = i < 0 ? 1 : i === 0 ? 0 : BLINKS[i - 1][1] + (BLINKS[i][1] - BLINKS[i - 1][1]) * ((t - BLINKS[i - 1][0]) / (BLINKS[i][0] - BLINKS[i - 1][0])) ** 0.7;
  lids.hidden = open >= 1;
  if (!lids.hidden) lids.style.setProperty('--open', open.toFixed(3));
  const words = pages.open ? null : waking?.words ?? null;
  const now = words ? `${words.say} ${controls.device}` : '';
  if (now === asked) return;
  asked = now;
  ask.hidden = !words;
  if (words) ask.replaceChildren(h('p.top', null, h('b', null, 'Prologue'), h('span.skip', null, prompt('teach', controls.device), 'Skip')), h('p.do', null, ...sentence(words.say, controls.device)), ...(words.why ? [h('p.why', null, ...sentence(words.why, controls.device))] : []));
}
/** On your side on the floor, and up from there: first onto a knee, and your head comes straight last. */
function lie(at: Eyes, risen: number, floor: number): void {
  const k = risen * risen * (3 - 2 * risen), breath = Math.sin(real * 1.7) * (1 - k);
  at.y = floor + 0.24 + (at.y - floor - 0.24) * k - Math.sin(k * Math.PI) * 0.1 + breath * 0.008;
  at.roll += 1.12 * (1 - k) ** 1.6 + breath * 0.01;
  at.pitch += 0.1 * (1 - k) - 0.22 * Math.sin(k * Math.PI);
  at.yaw += 0.16 * Math.sin(k * Math.PI);
  at.bare = risen < 0.55;
}

/** The eyes at the last tick and the one before, to draw between. */
const eyes = {
  // `y` is where your feet are and `tall` how far the eyes are above them. In somebody else's head `y` is all of it.
  from: { x: 0, y: 0, z: 0, tall: 0, dip: 0, strode: 0 }, to: { x: 0, y: 0, z: 0, tall: 0, dip: 0, strode: 0 },
  dip: 0, dipSpeed: 0, bob: 0, nod: 0, lean: 0, tall: 0, low: 0, seen: 0, fly: { x: 0, y: 0, z: 0, left: 0 },
};
/** How long the way behind other eyes takes, in seconds. */
const FLY = 0.24;
function placeEyes(): void {
  const [x, y, z] = eyesOf(world);
  const p = world.player;
  const tall = world.powers.ride ? 0 : y - p.y;
  // On the way over an edge the knees come up under you.
  const tuck = p.climb && tall > 1 ? Math.min(0.62, (p.climb.to.y - p.climb.from.y) * 0.4) : 0;
  eyes.from = eyes.to;
  eyes.to = { x, y: y - tall, z, tall: tall - tuck, dip: eyes.dip, strode: p.strode };
}
/** Is there, without a way from where it was. */
function settle(): void {
  placeEyes();
  eyes.dip = eyes.dipSpeed = eyes.to.dip = 0;
  eyes.from = eyes.to;
  eyes.tall = eyes.to.tall;
  eyes.low = world.player.low;
  behind.reset();
}
settle();

let showMinds = options.minds;
/** Somebody with a gun has seen you for what you are. */
let known = false;
/** Q is held. */
let listening = false;
/** Ticks since the player was knocked out. */
let out = 0;
let late = 0;
/** The world's time, and your own. They only part while time crawls. */
let seconds = 0;
let real = 0;
let notes: Note[] = readNotes();

function say(text: string | HTMLElement, forSeconds = 1.6): void {
  // The demonstration does its own talking.
  if (demo.on) return;
  word.replaceChildren(text, under);
  under.textContent = '';
  word.hidden = false;
  word.style.opacity = '1';
  clearTimeout(quiet);
  quiet = window.setTimeout(() => (word.style.opacity = '0'), forSeconds * 1000);
}
let quiet = 0;

/** The gun you look at between the shelves, by name, and what it's good for. */
let looked: GunId | null = null;
function browse(): void {
  const pick = world.arm.shelves?.pick ?? null;
  // It stays until you have chosen, and a moment longer.
  const now = pick ?? looked;
  if (now && pick !== looked) {
    say(GUNS[now].name, pick ? 60 : 1);
    under.textContent = GUNS[now].line;
  }
  looked = pick;
}

/** One setting takes the guns out. */
function holster(): void {
  const { arm } = world;
  const on = (settings.guns > 0 || god) && !lesson.plan && !demo.on;
  if (on === (arm.kinds !== null)) return;
  Object.assign(arm, newArm(on ? { ...arm, kinds: GUNS, armor: ARMOR } : undefined));
}
/** Nobody calls the police where powers are taught or shown. */
function police(): void {
  const { alarm } = world;
  // And nobody chases you through a race.
  CROSS.streets = settings.roads > 0 ? STREETS : undefined;
  const on = settings.police > 0 && !lesson.plan && !demo.on && !high() && !racing(world) && !waking;
  if (on === (alarm.response !== null)) return;
  if (on) {
    alarm.response = { ...RESPONSE, towers: where === 'crossing' ? mileHulls() : PLACES[where].area.towers };
    if (options.wanted > 0) want(world, options.wanted);
    options.wanted = 0;
    return;
  }
  for (const p of world.people) if (p.police) Object.assign(p, { gone: true, down: true, y: -60, aboard: 0, report: 0, says: null, limp: null, rise: null, borne: null });
  Object.assign(world.alarm, newAlarm(options.seed));
}
/** Whether anybody can reach you: in the city, while nothing else is going on. Tools that make pictures have to ask for it. */
const callable = (): boolean => settings.calls > 0 && where === 'crossing' && !demo.on && !lesson.plan && !racing(world) && (!options.manual || options.call !== '');
story.onLine = (speech) => {
  const { x, z } = world.player;
  caller.say(speech, settings.subtitles > 0);
  sound.say(speech, world.place.speaker ? polesNear(x, z) : []);
  if (speech.id === 'drawer.1.1') yours();
};
story.onQuiet = () => {
  caller.quiet();
  sound.hangUp();
};
/** Your own color comes out of the drawer. */
function yours(): void {
  const at = new Vector3(DRAWER.x, DRAWER.y, DRAWER.z + 0.5), color = new Color(0xff2fd0);
  view.sparks.burst(at, 260, color, MANNERS.plain, DRAWER.y - 1.75, { speed: 1.6, way: new Vector3(0, 0.3, 1), round: 0.5 });
  view.sparks.ring(at, 90, color, MANNERS.plain, DRAWER.y - 1.75, 5);
}
/** A frame of it, in your own time. Behind a menu they wait. */
function calls(dt: number, running: boolean): void {
  const may = running && callable();
  story.update(dt, may);
  // Without a recording the face moves as if there were one.
  const loud = sound.speaking || (story.speaking ? Math.max(0, Math.sin(real * 11) * Math.sin(real * 3.7)) * 0.7 : 0);
  caller.update(dt, loud, 1, pages.open === null);
}
/** What is on its way, in words, and only the first time each. */
function dispatched(): void {
  const { alarm } = world;
  for (const e of world.happened) {
    if (e.what === 'report') first('report', 'Someone is calling the police. Stop the call', 3.4);
    else if (e.what === 'cutoff') first('cutoff', 'Call interrupted. They will try again', 2.8);
    else if (e.what === 'nothing') say('The caller is calm. Police are standing down', 2.4);
    else if (e.what === 'hungup') first('hungup', 'The caller forgot why they called', 2.6);
    else if (e.what === 'silence') say('A squad went silent. Reinforcements are on their way', 2.8);
    else if (e.what === 'wanted') first(`wanted ${e.how}`, COMES[e.how - 1], 3);
    else if (e.what === 'cooler' && e.how === 0) say('You are no longer wanted', 2.4);
    else if (e.what === 'deploy' && alarm.level === 2 && world.people[e.who - 1].kind.flies) first('drone', 'A police drone has spotted you', 2.6);
  }
}
const COMES = ['Two guards are on their way', 'Armed police and a drone are on their way', 'Helmeted officers are on their way', 'A gunship is on its way', 'A tank is on its way'];
/** How often you have fired, until you know who could help. */
let fired = 0;

function tick(from: InputFrame): void {
  outfit();
  grow();
  holster();
  police();
  waking?.before(from);
  const steered = demo.on ? { input: perform(from), turn: 0 } : steer(world.player, waking?.steer(from) ?? from, DT);
  const { input } = steered;
  controls.yaw += steered.turn;
  const held = world.powers.memory?.who;
  listening = (input.buttons & BUTTON.listen) !== 0 && !world.player.gone && world.arm.deaf === 0;
  step(world, input);
  waking?.tick(world);
  trials.tick(world);
  signal.happen(world);
  view.happen(world);
  sound.happen(world.happened);
  lesson.tick(world, input, controls.device);
  view.works.mark = marked();
  rumble();
  browse();
  raced();
  foundSome();
  if (callable()) story.tick(world, tension() === 0, waking !== null);
  if (world.player.gone) {
    if (out === 0) word.style.opacity = '0';
    if (++out === ENDS) {
      pages.cause = causeOf(world.player);
      pause('over');
    }
    // Tools go on by themselves.
    if (options.manual && out > ENDS + 60) return play();
  }
  if (world.happened.some((e) => e.what === 'post')) {
    lesson.stop();
    if (high()) return go(below);
    waits = afterThis();
    restart();
    return say(waiting()[waits].name, 2.2);
  }
  if (high() && !lesson.plan && !demo.on && world.happened.some((e) => e.what === 'pick')) return teach(taughtBy(standAhead(world)?.kit));
  const { goal } = waiting()[waits];
  if (goal && !high() && world.tick === 70 && world.prize?.by === -1) say(goal, 5);
  if (!known && world.people.some((p) => p.kind.gun && !p.down && !p.ridden && p.mind.sees.has(PLAYER) && sideOf(p.mind, PLAYER) === 'foe')) known = true;
  const was = { x: eyes.to.x, y: eyes.to.y + eyes.to.tall, z: eyes.to.z };
  placeEyes();
  dispatched();
  for (const e of world.happened) {
    if (e.what === 'enter' || e.what === 'leave') {
      eyes.fly = { ...was, left: FLY };
      eyes.from = eyes.to;
      eyes.tall = eyes.to.tall;
      if (e.what === 'enter') first('enter', 'Use it again on empty space to return to your body', 3);
      else if (e.how === 1 && !world.player.gone) first('torn', 'Taking damage returns you to your body');
    } else if (e.what === 'prize') say(world.happened.some((o) => o.what === 'cry') ? 'Alarm raised. Carry the memory to the gold ring' : 'Memory taken. Carry it to the gold ring', 4);
    else if (e.what === 'win') say(`Completed in ${Math.floor(world.tick / 3600)}:${String(Math.floor(world.tick / 60) % 60).padStart(2, '0')}. ${known ? 'You were seen' : 'Undetected'}`, 7);
    else if (e.what === 'drop') say(world.prize?.by === -1 ? 'Memory dropped. Follow the light trail' : 'Memory dropped', 3);
    else if (e.what === 'pick') say(named(), 1.4);
    else if (e.what === 'take') say(FEELING[e.feeling!].carry, 2);
    else if (e.what === 'fizzle' && e.how > 0) say('Out of range', 0.7);
    else if (e.what === 'fizzle' && world.powers.right === 'give' && world.powers.carry && e.hand === 'right') say('No target', 1.4);
    else if (e.what === 'empty') say(EMPTY[world.powers[e.hand!] ?? 'give'] ?? 'Nothing to give. Take something first', 1.8);
    else if (e.what === 'wish') say(ACT[(world.people[e.who - 1].mind.plans.at(-1) ?? world.people[e.who - 1].mind.wants as { act: 'go' }).act] + (world.people[e.who - 1].mind.plans.length > 0 ? ' (queued)' : ''), 1.2);
    else if (e.what === 'wont') say(`Refused: too ${{ fear: 'scared', anger: 'angry', grief: 'sad', calm: 'calm', longing: 'distracted' }[e.feeling!]}`, 1.6);
    else if (e.what === 'wonder') first('wonder', 'Targets look for the source afterward. Move away', 3.4);
    else if (e.what === 'shatter') first('shatter', 'Illusion broken. You take damage, and they grow wary', 3.4);
    else if (e.what === 'join') say(`Choir: ${e.how}`, 1.2);
    else if (e.what === 'given' && e.feeling) say(`Emotions swapped. They now feel your ${FEELING[e.feeling].name.toLowerCase()}`, 2.4);
    else if (e.what === 'given') first('given legs', 'Linked. They walk to each other and share emotions');
    else if (e.what === 'throw') first('throw', 'Emotion given. It also spreads to anyone nearby');
    else if (e.what === 'lie' && world.powers.thing === 'memory' && world.powers.right === 'give') first(e.who === held ? 'laid' : 'handed', e.who === held ? 'They now remember you there and will investigate' : 'They now hold the memory and will investigate');
    else if (e.what === 'trade') first('trade', 'Minds swapped. Each controls the other’s body');
    else if (e.what === 'refuse') say(e.how < 1 ? 'Target is alert. Stun with Spike first' : world.people[e.who - 1].kind.flies ? 'Drones have no mind. Follow the line to its pilot' : world.people[e.who - 1].shut ? 'Blocked by helmet' : 'No effect a second time', 1.4);
    else if (e.what === 'hush' && e.who === PLAYER) say('Silenced. Powers are disabled for a short time', 2.6);
    else if (e.what === 'thing') sayThing();
    else if (e.what === 'leap' && lucid(world) && world.growth.moves.has('fly')) first('leap', 'Press Jump again in mid-air to Fly', 3);
    else if (e.what === 'crawl') first('crawl', 'Bullet Time drains Focus while active', 3);
    else if (e.what === 'stopped') first('stopped', h('span', null, ...sentence('Press {right} to return the bullets', controls.device)), 3);
    else if (e.what === 'bloom' && basic() && knows(world, 'pour')) first('bloom', h('span', null, ...sentence('Hold {pour} to Stream', controls.device)), 2.6);
    else if (e.what === 'orb' && e.how < 0.9) first('orb', 'Hold the button longer for a larger Black Hole', 2.8);
    else if (e.what === 'summon') first('summon', 'Meteors fall where you look for as long as you hold', 3);
    else if (e.what === 'gulp') first('gulp', 'Each bullet it swallows makes the blast stronger', 3);
    else if (e.what === 'brim' && e.how === 1) first('brim', 'Filled targets burst and color everyone nearby', 3);
    else if (e.what === 'snatch') first('snatch', 'Disarmed', 2.2);
    else if (e.what === 'close') first('close', 'Near miss. Focus restored', 3);
    else if (e.what === 'awe') first('awe', 'Witnesses are shaken. Repeated displays make them panic', 3.4);
    else if (e.what === 'spent') say('Out of Focus. Using powers now costs health', 1.8);
    else if (e.what === 'sink') say('Out of Focus. Press Jump to fly on at the cost of health', 2.6);
    else if (e.what === 'strain') first('strain', 'Out of Focus. Powers are weaker and drain your health', 3);
    else if (e.what === 'crash') first('crash', 'Flying into things at high speed damages you', 3);
    else if (e.what === 'draw') first('racks', h('span', null, ...sentence('Hold {gun} to switch weapons', controls.device)), 3.4);
    else if (e.what === 'fire' && ++fired === 2) first('draw', 'You are untrained. Expect your aim to drift', 3);
    else if (e.what === 'fire' && fired === 7 && !basic()) first('lend', 'Hold Listen on a guard while aiming to borrow their skill', 3.6);
    else if (e.what === 'ping') first('ping', 'Armor absorbs the first few hits', 2.4);
    else if (e.what === 'plate') first('plate', 'Armor plate broken. Aim for the yellow areas', 3);
    else if (e.what === 'rob') first('rob', 'Weapon taken. It has no spare magazine', 2.8);
    else if (e.what === 'toss') first('toss', 'Out of ammo. Weapon thrown', 2.4);
    else if (e.what === 'keys') first('keys', 'Keys acquired');
    else if (e.what === 'cover') first('cover', 'The crowd masks your power use');
    else if (e.what === 'ring') first('ring', 'A Listener heard your power use', 2.4);
    else if (e.what === 'knot') first('knot', 'Linked. They move when you move');
    else if (e.what === 'forget') first(world.powers.memory ? 'borrowed' : 'forget', world.powers.memory ? 'Listen is disabled while you hold a memory' : 'Listen is disabled for 5 seconds');
    else if (e.what === 'echo') first('echo', 'Powers are disabled until the Echo ends');
    else if (e.what === 'twitch') first('twitch', 'Your right hand is numb briefly');
    else if (e.what === 'draft') first(world.powers.draft?.half ?? '', world.powers.draft?.half === 'trade' ? 'Keep holding and look at the second target' : 'Keep holding and drag to where they should believe you are');
    else if (e.what === 'aim' && Math.hypot(world.people[e.who - 1].gun.x - world.player.x, world.people[e.who - 1].gun.z - world.player.z) < 2) first('aim', 'A black line means a gun is aimed at you', 3);
    else if (['jab', 'soak', 'lie'].includes(e.what) && e.who !== PLAYER && world.people[e.who - 1]?.kind.choir) first('choir', 'The Chorus shares one mind across three bodies', 3);
    else if (e.what === 'tie' && e.how < 1) say('Select a second target', 1.4);
    else if (e.what === 'tie') first('tie', 'Linked. They share emotions and damage');
  }
  if (chime(world) > 2.2) first('chime', 'Evening chime. Guards barely look, and Focus recharges', 4);
  if (world.arm.from > 0 && world.arm.steady > 0.6) first('steady', 'Aim steadied with borrowed skill. Firing ends it', 3.4);
  if (listening && !basic() && world.prize && world.prize.by < 0 && !world.prize.won) first('where', 'The vault is upstairs. Listen to minds to find a way in', 3.5);
  if (settings.known && word.style.opacity === '0' && world.people.some((p) => {
    const b = p.mind.where.get(PLAYER);
    return b && !p.down && !p.ridden && b.sure > 0.6 && sideOf(p.mind, PLAYER) === 'foe' && Math.hypot(b.x - world.player.x, b.z - world.player.z) > 3 && Math.hypot(b.x - world.player.x, b.z - world.player.z) < 14 && b.tick < world.tick - 20;
  })) first('ghost', 'The outline shows where they think you are', 3);
  const { left, right } = world.powers;
  if (((world.player.pressed & BUTTON.left && !left) || (world.player.pressed & BUTTON.right && !right)) && !world.powers.ride && !standAhead(world)) say(left || right ? 'No power in that hand' : 'No powers equipped. Pick one up at a stand', 1.4);
  if (eyes.fly.left > 0) eyes.fly.left -= DT;
  // Steps up a stair are smoothed over a few frames, and a landing bends the knees.
  const rise = eyes.to.y - eyes.from.y;
  if (world.player.grounded && !world.player.climb && !world.powers.ride && eyes.fly.left <= 0 && Math.abs(rise) > 0.08 && Math.abs(rise) < 0.4) eyes.dip -= rise;
  // From high up you go down on one knee before you stand again.
  for (const e of world.happened) if (e.what === 'crater' && e.who === PLAYER) eyes.dipSpeed -= Math.min(7, Math.max(0, e.how - 17) * 0.3);
  for (const e of world.happened) if (e.what === 'land' || e.what === 'slam') eyes.dipSpeed -= Math.min(e.what === 'slam' ? 4.2 : 2.4, e.how * 0.16);
  eyes.dipSpeed += (-eyes.dip * 190 - eyes.dipSpeed * 20) * DT;
  eyes.dip += eyes.dipSpeed * DT;
  eyes.to.dip = eyes.dip;
}

/** How much air rushes past your ears: 0 not at all, 1 at full speed, and a little more once upgrades make you faster still. Falling counts too. */
function windy(): number {
  const p = world.player;
  if (p.grounded || p.climb) return 0;
  const speed = Math.hypot(p.vx, p.vy, p.vz);
  return Math.max(p.flying ? 0.1 : 0, Math.min(1, (speed - (p.flying ? 2 : 9)) / (p.running ? 24 : 30))) + (p.flying ? Math.max(0, Math.min(0.25, (speed - PLAIN_TOP) / 150)) : 0);
}

/** A run starts where the marker is, and looks at the first gate. */
trials.onBegin = (trial) => {
  const { track, splits } = trials.shown(trial, world, MILE_AIR);
  view.trials.reset();
  view.trials.guide = { line: track, splits, ghost: trials.rival?.track ?? track };
  Object.assign(controls, { yaw: trial.start.yaw, pitch: 0 });
  world.arm.out = false;
  settle();
  hurried = 10;
};
/** What the game says and ticks in a race. */
let hurried = 0;
function raced(): void {
  const { run } = world.race;
  if (!run) return;
  for (const e of world.happened) {
    if (e.what === 'gate' && run.at === 1) first('trial gates', 'Each gate restores Focus. Boost between them', 3.4);
    else if (e.what === 'gate' && run.at === 4) first('trial again', 'Hold Interact to restart the trial', 3);
  }
  const left = Math.ceil(run.trial.limit - run.clock);
  if (run.phase === 'go' && left <= 10 && left < hurried + 1 && left > 0) {
    if (left !== hurried) sound.play('hurry');
    hurried = left - 1;
  }
}
/** From wherever you are to a marker, and off. */
function race(trial: Trial): void {
  quit();
  if (where !== 'crossing') go('crossing');
  else if (world.player.gone || world.powers.ride || world.alarm.level > 0) restart();
  beginRace(world, trial);
  trials.tick(world);
}

/** How much of a black hole there is to hear: the one in your hand, and those out there by how far off they are. */
function pulls(): readonly [number, number] {
  const { held, out, sky } = world.powers.orb, me = world.player;
  if (held) return [0.35 + 0.45 * held.full, held.full];
  const near = Math.max(0, ...out.map((h) => 1 - Math.hypot(h.x - me.x, h.y - me.y, h.z - me.z) / 50), sky ? 0.6 : 0);
  return [near, 1];
}

/** What a hand on a controller feels. */
function rumble(): void {
  const { pads, device } = controls;
  if (device === 'keys' || demo.on) return;
  const now = performance.now();
  const kick = GUNS[world.arm.kind].kick;
  // What you hold pulls at the hand, the harder the more there is of it.
  const { held, sky } = world.powers.orb;
  if ((held || sky) && world.tick % 6 === 0) pads.rumble(0.1 + 0.3 * (held?.full ?? 0.6), 0.25, 110, now);
  for (const { what, how, who, x, y, z } of world.happened) {
    const near = Math.max(0, 1 - Math.hypot(x - world.player.x, y - world.player.y, z - world.player.z) / 40);
    if (what === 'cast') pads.rumble(0, 0.35, 40, now);
    else if (what === 'jab') pads.rumble(0.45, 0.5, 80, now);
    else if (what === 'crack') pads.rumble(1, 0.8, 190, now);
    else if (what === 'take' || what === 'throw' || what === 'knot' || what === 'enter') pads.rumble(0.35, 0.7, 110, now);
    else if (what === 'tie' || what === 'lie' || what === 'trade' || what === 'forget' || what === 'twitch') pads.rumble(0.1, 0.6, 70, now);
    else if (what === 'fire') pads.rumble(Math.min(1, 0.35 + kick * 4), 0.9, 60 + kick * 400, now);
    else if (what === 'rack' || what === 'choose') pads.rumble(0.15, 0.45, 50, now);
    else if (what === 'plate') pads.rumble(0.5, 0.4, 90, now);
    else if (what === 'slam' || what === 'kick' || what === 'push' || what === 'return' || what === 'burst') pads.rumble(1, 0.7, 170, now);
    else if (what === 'bloom') pads.rumble(1, 0.9, 200, now);
    else if (what === 'brim') pads.rumble(0.7, 0.8, 240, now);
    else if (what === 'arc') pads.rumble(0.5, 1, 90, now);
    else if (what === 'shard') pads.rumble(0.8, 0.9, 150, now);
    else if (what === 'keepsake') pads.rumble(how > 1 ? 1 : 0.2, how > 1 ? 1 : 0.6, how > 1 ? 420 : 90, now);
    else if (what === 'pour') pads.rumble(0.16, 0.5, 90, now);
    else if (what === 'leap' || what === 'recoil' || what === 'grip' || what === 'kickoff') pads.rumble(0.4, 0.5, 90, now);
    else if (what === 'stopped' || what === 'close') pads.rumble(0.1, 0.9, 50, now);
    else if (what === 'crash') pads.rumble(1, 1, 300, now);
    else if (what === 'strain') pads.rumble(0.15, 0.55, 130, now);
    else if (what === 'out') pads.rumble(1, 0.5, 700, now);
    else if (what === 'hurt') pads.rumble(0.9, 0.3, 160, now);
    else if (what === 'blast' || what === 'cannon' || (what === 'touchdown' && how > 1)) pads.rumble(1, 0.6, 260, now);
    else if (what === 'soar') pads.rumble(0.5, 0.35, 160, now);
    else if (what === 'dash' && world.player.flying) pads.rumble(0.25, 0.5, 120, now);
    else if (what === 'sink') pads.rumble(0.2, 0, 240, now);
    else if (what === 'orb') pads.rumble(0.6, 0.9, 130, now);
    else if (what === 'nova') pads.rumble(0.3 + 0.7 * near, 0.3 + 0.6 * near, 320, now);
    else if (what === 'meteorite') pads.rumble(near, 0.5 * near, 150, now);
    else if (what === 'crater' && who === PLAYER) pads.rumble(1, 0.8, 160 + Math.min(260, how * 5), now);
    else if (what === 'count') pads.rumble(0.15, 0.3, 60, now);
    else if (what === 'off' || what === 'finish') pads.rumble(0.7, 0.8, 220, now);
    else if (what === 'gate') pads.rumble(0.3, 0.6, 90, now);
    else if (what === 'land' && how > 6) pads.rumble(0.3, 0, 70, now);
  }
}

/** What the hands hold, by name. A whole kit goes by the kit's. */
function named(): string {
  const { left, right } = world.powers;
  const kit = KITS.find((k) => k.left === left && k.right === right);
  return kit?.name ?? [left, right].filter((x) => x !== null).map((x) => HALVES[x].name).join(' and ');
}

/** What a hand says when it has nothing to work with. */
const EMPTY: Partial<Record<HalfId, string>> = {
  wish: 'Select a target with your left hand first', send: 'Place an illusion first', conduct: 'No followers. Gather someone first', give: 'Nothing to give. Take something first',
};

/** After the setting changes: only the basic powers, or all of them. */
function outfit(): void {
  if (world.powers.basic === basic()) return;
  world.powers.basic = basic();
  const learning = lesson.plan?.id;
  if (demo.on) watch(0);
  else if (learning) teach(basic() && learning !== 'basics' ? 'lucid' : learning);
  else if (basic()) wield(0);
}

/** The next way of being a telepath, right where you stand. */
function wield(to: number): void {
  system = (to + SYSTEMS.length) % SYSTEMS.length;
  const { hands, name, line } = SYSTEMS[system];
  const s = world.powers;
  for (const p of world.people) {
    p.ridden = false;
    if (s.choir.includes(p.id)) p.mind.sides.set(PLAYER, p.kind.player);
  }
  Object.assign(s, newPowers(s), { left: hands[0], right: hands[1] });
  view.works.reset();
  if (lesson.plan) lesson.stop();
  demo.stop();
  world.mercy = high();
  world.god = god;
  say(name, 2.6);
  under.textContent = line;
}
/** A line under what is said, for names that need one. */
const under = h('small');

/** Each system has a stand of its own up there. The other stands teach how to mix. */
const taughtBy = (kit = 'lucid'): string => (SYSTEMS.some((s) => s.id === kit) ? kit : 'mix');
/** The song from before you went up, and where you were. */
let song0 = '';
let below: Where = where === 'roof' ? 'plaza' : where;
const CALM = 'sodium-rain';

/** To another place: the roof, the plaza, or the crossing. */
function go(to: Where): void {
  const moved = to !== where;
  if (moved) {
    if (high()) {
      if (sound.track.id === CALM) sound.choose(song0);
    } else below = where;
    if (to === 'crossing' || where === 'crossing') waits = 0;
    where = to;
    options.at = null;
    if (high() && !demo.on) {
      song0 = sound.track.id;
      sound.choose(CALM);
    }
    dark.classList.remove('on');
    void dark.offsetWidth;
    dark.classList.add('on');
  }
  restart();
  view.enter(world.place, world.player.y, world.player.z);
  if (moved) void dress();
  if (!high()) say(waiting()[waits].name, 2.2);
}

function teach(id: string): void {
  if (!lesson.start(id, basic())) return;
  leaveFlat();
  demo.stop();
  const own = SYSTEMS.findIndex((s) => s.id === id);
  if (own >= 0) system = own;
  go('roof');
  lesson.begin(world, controls.device);
}
demo.onChange = () => panel.draw(controls.device);
/** The demonstration, from this scene on. It goes round and round until somebody takes over. */
function watch(at: number): void {
  leaveFlat();
  lesson.stop();
  demo.scenes = scenesFor(basic());
  const { system: id, where: to } = demo.start(at);
  system = Math.max(0, SYSTEMS.findIndex((s) => s.id === id));
  [speed, last] = [1, ALL];
  word.style.opacity = '0';
  const moved = to !== where;
  go(to);
  if (moved) return;
  dark.classList.remove('on');
  void dark.offsetWidth;
  dark.classList.add('on');
}
/** What was held a tick ago, so that one press is one step. */
const ALL = -1;
let last = ALL;
/** The invisible player's turn. Yours are only the keys that move the demonstration on, or end it. */
function perform(from: InputFrame): InputFrame {
  const side = Math.sign(Math.trunc(from.moveX / 70));
  const held = from.buttons & (BUTTON.jump | BUTTON.use) | (side > 0 ? 1 << 30 : side < 0 ? 1 << 29 : 0);
  const pressed = held & ~last;
  last = held;
  if (pressed & BUTTON.use) {
    demo.stop();
    world.mercy = high();
    world.god = god;
    say('You have control', 2);
    nudge = performance.now() + 800;
    return { ...STILL, yaw: controls.yaw, pitch: controls.pitch };
  }
  if (pressed & (BUTTON.jump | 1 << 30)) watch(demo.at + 1);
  else if (pressed & 1 << 29) watch(demo.at - 1);
  const does = demo.next(world);
  if (does) return does;
  watch(demo.at + 1);
  return demo.next(world)!;
}
lesson.onStep = () => sound.play('pick');
lesson.onEnd = () => {
  // With the basic powers there is one lesson after the first steps, and it follows at once.
  if (basic() && !finished().includes('lucid')) return teach('lucid');
  // You stay where you are, and the stands come back.
  const { x, y, z } = world.player;
  const { yaw, pitch } = controls;
  restart();
  Object.assign(world.player, { x, y, z, yaw });
  Object.assign(controls, { yaw, pitch });
  settle();
  const left = untaught();
  say(left ? (left === TEACHERS[0] ? 'Tutorial complete. Choose a power' : 'Tutorial complete. Choose the next power') : basic() ? 'Tutorial complete' : 'All tutorials complete', 4);
  under.textContent = basic() ? 'Take the elevator down to the city' : 'Or take the elevator down to the city';
};
const untaught = (): (typeof TEACHERS)[number] | undefined => (basic() ? [] : TEACHERS).find((s) => !finished().includes(taughtBy(s.kit)));
const teachThis = (): void => {
  if (!lesson.plan) return high() ? go(below) : teach(SYSTEMS[system].id);
  // A skipped lesson stays skipped.
  const { id } = lesson.plan;
  keep(id);
  lesson.stop();
  if (basic() && id === 'basics' && !finished().includes('lucid')) return teach('lucid');
  restart();
  say('Tutorial skipped', 1.6);
  under.textContent = basic() ? 'Take the elevator down to the city' : 'Choose a power, or take the elevator down';
};
const point = new Vector3();
function marked(): Vector3 | null {
  const next = high() && !lesson.plan && !demo.on ? untaught() : undefined;
  const done = basic() && high() && !lesson.plan && !demo.on ? { ...LIFT, y: LIFT.y + 1.7 } : undefined;
  const at = waking?.mark(world) ?? lesson.mark(world) ?? done ?? (next && { x: next.x, y: next.y + 1.7, z: next.z });
  return at ? point.set(at.x, at.y, at.z) : null;
}

function restart(): void {
  const wasOut = world.player.gone;
  world = fresh(world);
  finds.reset();
  story.reset(wasOut);
  known = false;
  view.reset();
  view.flat.lie();
  voices.reset();
  controls.yaw = world.player.yaw;
  controls.pitch = 0;
  // The line comes back the way it went.
  if (out > 0) {
    signal.jolt(0.7);
    dark.classList.remove('on');
    void dark.offsetWidth;
    dark.classList.add('on');
  }
  out = 0;
  settle();
  if (waking) wake();
}

/** How tight things are, for the music: 0 nobody knows, 1 somebody wonders, 2 a search, 3 a fight, 4 it goes badly. */
function tension(): number {
  // A race is a fight against the clock, and the last ten seconds most of all.
  const { run } = world.race;
  if (run && racing(world)) return run.phase === 'go' && run.trial.limit - run.clock < 10 ? 3 : 2;
  let most = 0;
  for (const p of world.people) {
    if (p.down || p.gone || sideOf(p.mind, PLAYER) !== 'foe') continue;
    const does = p.mind.wants.do;
    most = Math.max(most, does === 'fight' ? 3 : does === 'search' ? 2 : does === 'look' || (p.mind.sees.get(PLAYER) ?? 0) > 0.25 ? 1 : 0);
  }
  return (most === 3 && world.player.health < 40) || world.alarm.level === 5 ? 4 : Math.max(most, world.alarm.level > 0 ? 1 : 0);
}

function look(part: number): Eyes {
  if (demo.on) Object.assign(controls, demo.eyes(part));
  const p = world.player;
  const { from, to } = eyes;
  const bob = [0, 0.4, 1][settings.bob];
  const pace = Math.min(1, Math.hypot(p.vx, p.vz) / 7) * (p.grounded ? 1 : 0);
  const passed = Math.max(0, Math.min(0.1, real - eyes.seen));
  eyes.seen = real;
  // A rifle held by trained hands is a long look ahead.
  const { arm } = world;
  const far = arm.kind === 'rifle' && arm.out && arm.up > 0.9 && arm.load === 0 && !arm.shelves && !world.powers.ride ? arm.steady : 0;
  controls.zoom += (far - controls.zoom) * (1 - Math.exp(-passed * 9));
  // Everything here moves with the frame, not with the tick, or a fast screen shows steps.
  const toward = (now: number, want: number, rate: number): number => now + (want - now) * (1 - Math.exp(-passed * rate));
  const between = (a: number, b: number): number => a + (b - a) * part;
  eyes.bob = toward(eyes.bob, pace, 9);
  eyes.tall = toward(eyes.tall, between(from.tall, to.tall), 18);
  eyes.low = toward(eyes.low, p.low, 14);
  // Along a wall the head leans away from it, a little.
  const lean = p.wall ? (p.wall.nx * Math.cos(controls.yaw) - p.wall.nz * Math.sin(controls.yaw)) * -0.13 : 0;
  eyes.lean = toward(eyes.lean, lean * [0, 0.55, 1][settings.bob], 8);
  const stride = (between(from.strode, to.strode) / 1.9) * Math.PI;
  const nod = p.climb ? Math.sin(Math.min(1, p.climb.t + (part * DT) / p.climb.time) * Math.PI) * 0.16 * bob : 0;
  eyes.nod = toward(eyes.nod, nod, 20);
  // On the way behind other eyes: slowly off, and fast at the end.
  const k = Math.max(0, eyes.fly.left - part * DT) / FLY;
  const back = k * k * (3 - 2 * k);
  const way = (a: number, b: number, far: number): number => between(a, b) * (1 - back) + far * back;
  const view: Eyes = {
    x: way(from.x, to.x, eyes.fly.x),
    y: way(from.y + eyes.tall, to.y + eyes.tall, eyes.fly.y) + between(from.dip, to.dip) + Math.abs(Math.sin(stride)) * 0.05 * bob * eyes.bob,
    z: way(from.z, to.z, eyes.fly.z), rush: Math.sin(k * Math.PI),
    yaw: controls.yaw, pitch: controls.pitch - eyes.nod, roll: Math.cos(stride) * 0.004 * bob * eyes.bob + eyes.lean, stride, low: eyes.low, wide: -27 * controls.zoom,
  };
  if (waking && waking.risen < 1) lie(view, waking.risen, p.y);
  const doll = world.fallen?.limp?.doll;
  if (p.gone && doll) return behind.fall(view, doll, world.space, part, passed);
  return behind.look(view, { x: between(from.x, to.x), y: between(from.y, to.y), z: between(from.z, to.z) }, p, world.space, settings.flight, settings.rush, passed);
}

/** Ends whatever was being taught or shown. */
function quit(): void {
  leaveFlat();
  lesson.stop();
  demo.stop();
}

/** Puts on the look and the map. The last one asked for wins. What takes long shows the loading screen, and nobody walks on in the meantime. */
let worn = '';
let wornAt = '';
let dressing = false;
async function dress(): Promise<void> {
  const want = (): string => (worn === '' && options.look) || (where === 'plaza' ? CITIES[settings.city] : 'night');
  if (dressing) return;
  dressing = true;
  while (worn !== want() || wornAt !== PLACES[where].area.id) {
    const id = want();
    const { area } = PLACES[where];
    const long = wornAt !== area.id || !view.has(id, area);
    if (map.chart.here !== mapOf()) charts(mapOf());
    if (long) {
      if (!loading.on) loading.open(cover(), PLACES[where].name);
      controls.release();
      if (!options.manual) await painted();
    }
    await view.wear(id, area);
    view.enter(world.place, world.player.y, world.player.z);
    show(1, false);
    await view.warm(long && !options.manual);
    if (long && !options.manual) {
      // The first picture holds up the page for longest, so it belongs to the loading too.
      await loading.hold('first');
      show(1);
      await view.drawn();
      await document.fonts.ready;
    }
    worn = id;
    wornAt = area.id;
    if (long) loading.close();
    controls.release();
    if (id === options.look) break;
  }
  dressing = false;
}

// --- Pages, the mouse and the notes ---

let writing: HTMLTextAreaElement | null = null;
/** The letters on the screen, for whoever writes with a controller. */
let typing: Typing | null = null;
function type(title: string, text: string, done: (text: string | null) => void): void {
  if (controls.device === 'keys') return;
  typing = new Typing(title, text, controls.device, (said) => {
    typing?.root.remove();
    typing = null;
    done(said);
  });
  document.body.append(typing.root);
}
/** Only the program for a computer can be closed from within. */
const program = location.protocol === 'game:';
if (program) pages.out = { label: 'Quit to Desktop', press: () => window.close() };

function play(): void {
  if (world.player.gone && out >= ENDS) restart();
  if (pages.base === 'title') begin();
  writing = null;
  map.show(false);
  pages.show(null);
  controls.active = true;
  controls.release();
  view.canvas.style.cursor = 'none';
  nudge = performance.now() + 2500;
}

/** What an address asks for, or the tutorial. */
function begin(): void {
  if (demo.on) return;
  if (options.prologue) {
    options.prologue = false;
    return prologue();
  }
  const asked = courses?.find((t) => t.id === options.race);
  if (asked) return race(asked);
  if (options.demo) return watch(Math.max(0, scenesFor(basic()).findIndex((s) => s.id === options.demo || s.system === options.demo)));
  const known = finished();
  if (learn && basic()) return teach(known.includes('basics') ? 'lucid' : 'basics');
  if (learn) return known.includes('basics') ? go('roof') : teach('basics');
  if (options.lesson === 'none' || options.situation || options.at || options.hands.length > 0) return;
  if (options.lesson) teach(options.lesson);
  else if (options.map) return;
  else if (!known.includes('opening')) prologue();
  else if (!known.includes('basics')) say(h('span', null, prompt('teach', controls.device), ' Start the tutorial'), 6);
}

/** The second choice on the title. */
let learn = false;

/** From the top, with whatever is on: the scene, the lesson, or the people who wait here. */
const startOver: Row = {
  label: 'Restart', tip: () => (racing(world) ? 'Restarts the time trial.' : 'Restarts the current encounter or tutorial.'), press: () => {
    if (racing(world)) race(world.race.run!.trial);
    else if (demo.on) watch(demo.at);
    else if (lesson.plan) teach(lesson.plan.id);
    else restart();
    pages.onGo();
  },
};
pages.again = startOver;

/** Powers, and everything for trying things out. */
const CROWD = ['guard', 'officer', 'bystander', 'listener', 'chorus'] as const;
let course = 0;
let rung = 0;
let adds = 0;
let moods = -1;
const PRETEND = [null, 0, 0.25, 0.5, 0.75, 1];
pages.tools = (): Row[] => {
  const cycle = (list: number, at: number, by: number): number => (at + by + list) % list;
  const done = (id: string): boolean => finished().includes(id);
  return [
    { head: 'Powers', label: SETTINGS.powers.label, value: () => SETTINGS.powers.levels[settings.powers], change: () => { settings.powers = 1 - settings.powers; pages.onSet(); pages.draw(); }, tip: SETTINGS.powers.tip },
    ...(basic() ? [] : [{ label: 'Power Set', value: () => SYSTEMS[system].name, change: (by: number) => wield(system + by), tip: () => `${SYSTEMS[system].line}. ${SYSTEMS[system].cost}.` }]),
    { label: SETTINGS.growth.label, tip: SETTINGS.growth.tip, value: () => SETTINGS.growth.levels[settings.growth], change: (by) => { settings.growth = cycle(3, settings.growth, by); pages.onSet(); } },
    { label: 'Nearest Keepsake', value: () => `${world.growth.found.size} / ${keepsakes().length}`, press: () => { quit(); if (where !== 'crossing') go('crossing'); toKeepsake(); pages.onGo(); }, tip: 'Takes you to the closest Keepsake you have not found.' },
    { label: 'Reset Keepsakes', press: () => { store.startOver(); world.growth.found.clear(); tally(world.growth); pages.draw('All Keepsakes are back in the city.'); }, tip: 'Clears every Keepsake you have found. This cannot be undone.' },
    { label: 'Story Call', value: () => CALLS[rung].id, change: (by) => void (rung = cycle(CALLS.length, rung, by)), press: () => { quit(); if (where !== 'crossing') go('crossing'); settings.calls = 1; story.ask(CALLS[rung].id); pages.onGo(); }, tip: () => CALLS[rung].takes[0][0][1] },
    { label: 'Reset Story', press: () => { heardCalls.startOver(); pages.draw('The story starts from the beginning.'); }, tip: 'Forgets every call you have heard. This cannot be undone.' },
    { label: 'City Neon', value: () => (pretend === null ? 'Auto' : `${Math.round(pretend * 100)}%`), change: (by) => void (pretend = PRETEND[cycle(PRETEND.length, Math.max(0, PRETEND.indexOf(pretend)), by)]), tip: 'How much of the neon is in color.' },
    { label: 'Tutorial', value: () => (done(SYSTEMS[system].id) ? 'Replay' : `${stepsFor(LESSONS.find((l) => l.id === SYSTEMS[system].id)!, basic()).length} Steps`), press: () => { teach(SYSTEMS[system].id); pages.onGo(); }, tip: 'Practice this power set step by step on the training rooftop.' },
    { label: 'Power Showcase', press: () => { watch(demo.on ? 0 : Math.max(0, scenesFor(basic()).findIndex((s) => s.system === SYSTEMS[system].id))); pages.onGo(); }, tip: 'Watch an automatic demo of every power.' },
    ...(basic() ? [] : [{ label: 'Flight', value: () => (world.powers.wings ? 'All Power Sets' : 'Lucid Only'), change: () => void (world.powers.wings = !world.powers.wings), tip: 'Which power sets can fly. Press Jump in mid-air to take off.' }]),
    { head: 'Scenario', label: 'Map', value: () => PLACES[where].name, change: (by) => { quit(); go(WHERE[cycle(WHERE.length, WHERE.indexOf(where), by)]); }, tip: 'Plaza, the training Rooftop, or the Crossing, a city of nine districts.' },
    { label: 'Prologue', press: () => { prologue(); pages.onGo(); }, tip: 'Play the opening again.' },
    ...ferry(),
    { label: 'Encounter', value: () => (high() ? 'Rooftop' : waiting()[waits].name), change: (by) => { quit(); if (high()) return go(below); waits = cycle(offeredHere(), waits, by); restart(); }, tip: 'Restarts with a different group of characters.' },
    startOver,
    { label: 'Time Trial', value: () => COURSES[course].name, change: (by) => void (course = cycle(COURSES.length, course, by)), press: () => { if (where !== 'crossing') { quit(); go('crossing'); } race(courses![course]); pages.onGo(); }, tip: () => `${COURSES[course].line}. Select to start.` },
    { label: 'Spawn Character', value: () => KINDS[CROWD[adds]].name, change: (by) => void (adds = cycle(CROWD.length, adds, by)), press: () => add(CROWD[adds]), tip: 'Select to spawn one in front of you.' },
    { label: 'Set All Emotions', value: () => (moods < 0 ? 'Default' : FEELING[FEELINGS[moods]].name), change: (by) => {
      moods = cycle(FEELINGS.length, moods < 0 && by < 0 ? 0 : moods, by);
      for (const p of world.people) Object.assign(p.mind, { feels: { what: FEELINGS[moods], much: 1, about: -1 }, wants: { do: 'post' } });
    } },
    { label: SETTINGS.city.label, tip: SETTINGS.city.tip, value: () => (SETTINGS.city.levels as readonly string[])[settings.city], change: (by) => { settings.city = cycle(CITIES.length, settings.city, by); pages.onSet(); } },
    { label: SETTINGS.time.label, tip: 'Also on the [ and ] keys during play.', value: () => TIMES[settings.time].name, change: (by) => pass(by) },
    { head: 'Debug', label: 'Time Scale', value: () => ['Frozen', 'Slow', 'Normal'][speeds.indexOf(speed)], change: (by) => { speed = speeds[cycle(3, speeds.indexOf(speed), by)]; world.still = speed === 0; }, tip: 'Affects everyone except you.' },
    { label: 'God Mode', value: () => (god ? 'On' : 'Off'), change: deify, tip: 'All weapons, with unlimited ammo, health and focus.' },
    { label: 'Mind Details', value: () => (showMinds ? 'Always' : basic() ? 'Off' : 'While Listening'), change: () => void (showMinds = !showMinds), tip: 'Shows what each character sees, believes, feels, wants and remembers.' },
    ...(settings.guns > 0 || god ? [{ label: 'Weapon', value: () => (world.arm.out ? GUNS[world.arm.kind].name : 'Holstered'), change: (by: number) => {
      // Around in a circle, and then none.
      holster();
      const { arm } = world;
      const at = arm.out ? GUN_IDS.indexOf(arm.kind) + by : by > 0 ? 0 : GUN_IDS.length - 1;
      arm.out = at >= 0 && at < GUN_IDS.length;
      take(arm, GUN_IDS[at] ?? 'pistol');
    }, tip: 'In play, hold {gun} to choose. Turn Firearms off under Settings, Gameplay.' }] : []),
    ...(settings.police > 0 ? [{ label: 'Wanted Level', value: () => (world.alarm.level > 0 ? RESPONSE.threats[world.alarm.level - 1].name : 'None'), change: (by: number) => { police(); want(world, cycle(6, world.alarm.level, by)); }, tip: 'Sets how many police come after you.' }] : []),
    { label: 'Save Clip', press: () => void film(), tip: 'Saves the last 5 seconds of play as a GIF.' },
    { label: 'Add Feedback Note', press: () => { pages.show(null); write(); }, tip: 'Saves your words with the place you are in.' },
  ];
};
const speeds = [0, 0.35, 1];

/** The bar of a power has the color that it has in the street. */
const YOUNG_INK = { leap: 'leap', slow: 'slow', strike: 'strike', burst: 'burst', pour: 'stream', orb: 'orb' } as const;
const GROWN_INK = { ...YOUNG_INK, leap: 'flight', slow: 'stop' } as const;

/** How far the powers have grown. */
pages.growth = { tabs: ['Upgrades', 'Abilities', 'Keepsakes'], rows: (tab) => {
  const { growth: g } = world;
  if (tab === 0) return [
    ...STATS.map((s, i): Row => ({ ...(i === 0 ? { head: 'Stats' } : {}), label: STAT[s].name, color: KIND_COLOR[s], fill: () => { const { has, of } = toNext(g.points[s]); return g.strength === 'found' ? has / of : 1; }, value: () => (g.level[s] >= TOP ? 'Max' : `Level ${g.level[s]}`), tip: () => statTip(g, s) })),
    ...POWER_IDS.map((p, i): Row => ({ ...(i === 0 ? { head: 'Powers' } : {}), label: powerName(g, p), color: INK[g.moves.has(POWERS[p].step) ? GROWN_INK[p] : YOUNG_INK[p]][0], fill: () => powerLevel(g.level, p) / TOP, notch: HALFWAY / TOP, value: () => (powerLevel(g.level, p) >= TOP ? 'Max' : `Level ${Math.floor(powerLevel(g.level, p))}`), tip: () => powerTip(g, p) })),
  ];
  if (tab === 1) return EXTRAS.map((e): Row => ({ label: EXTRA[e].name, value: () => (g.moves.has(e) ? 'Learned' : 'Not Found'), faint: !g.moves.has(e), tip: () => extraTip(g, e) }));
  return foundIn(g.found).map(({ name, has, of }): Row => ({ label: name, fill: () => has / of, value: () => `${has} / ${of}` }));
} };

/** Somebody new, three steps ahead. */
function add(kind: string): void {
  const { x, y, z } = world.player;
  const [dx, dz] = [-Math.sin(controls.yaw), -Math.cos(controls.yaw)];
  const far = Math.min(4, (world.space.ray(x, y + 1, z, dx, 0, dz, 5)?.t ?? 5) - 0.6);
  const p = newPerson(world.people.length + 1, KINDS[kind], { kind, at: [x + dx * far, y, z + dz * far], yaw: (controls.yaw / radians) });
  for (const o of world.people) if (o.mind.trained === p.mind.trained) {
    o.mind.sides.set(p.id, 'friend');
    p.mind.sides.set(o.id, 'friend');
  }
  world.people.push(p);
}

/** Browsers catch the mouse only after a click, and refuse for a second after Esc. */
/** One try at a time. Two at once make the browser drop the mouse again. */
let asking: Promise<boolean> | null = null;
function catchMouse(): Promise<boolean> {
  return (asking ??= tryMouse().finally(() => (asking = null)));
}
async function tryMouse(): Promise<boolean> {
  if (document.pointerLockElement) return true;
  for (const how of [{ unadjustedMovement: true }, undefined]) {
    try {
      await view.canvas.requestPointerLock(how);
      return true;
    } catch {
      // The first way asks for raw movement, which not every system has.
    }
  }
  return false;
}

/** How often the browser kept the mouse since the game went on, and when to ask again. */
let refused = 0;
let again = 0;
/** When to say that a click helps. */
let nudge = Infinity;
/**
 * Esc gives no right to the mouse, and nothing does for a second after it. So the game goes on at once, the mouse
 * turns the view uncaught, and it is caught as soon as the browser allows, mostly with the next key or click.
 */
function chase(now: number): void {
  if (!controls.active || demo.on || controls.device !== 'keys' || document.pointerLockElement || options.manual) return;
  if (now > nudge) {
    nudge = Infinity;
    say('Click to capture the mouse', 2.5);
  }
  if (now < again || refused > 20) return;
  if (!(navigator.userActivation?.isActive ?? refused < 3)) return;
  again = now + 250;
  void catchMouse().then((ok) => {
    if (!ok) refused++;
    // Caught too late, when a page is open again, it has to be let go.
    else if (pages.open && document.pointerLockElement) document.exitPointerLock();
  });
}
window.addEventListener('mousedown', () => (refused = again = 0));
pages.onGo = () => {
  if (!options.mute) sound.wake();
  if (controls.device !== 'keys' || demo.on) return play();
  refused = 0;
  void Promise.race([catchMouse(), new Promise((go) => setTimeout(go, 400))]).then(play);
};
pages.onSet = () => {
  keepSettings(settings);
  controls.pads.force = settings.vibration / 2;
  fits();
  if (settings.time !== clock.time) clock.go(settings.time, 0, !options.manual);
  void dress();
};
pages.extra = () => [...(waking ? [{ label: 'Skip Prologue', press: () => { skipOpening(); pages.onGo(); }, tip: 'Takes you straight to the city.' }] : []), ...(racing(world) ? [{ label: 'Quit Time Trial', press: () => { world.race.run = null; pages.onGo(); }, tip: 'Ends the trial and leaves you where you are.' }] : []), ...(notes.length === 0 ? [] : [
  { label: 'Copy Feedback Notes', value: () => String(notes.length), press: () => void copied(asText(notes)).then((ok) => pages.draw(ok ? 'Copied. Paste them into the chat.' : 'Your browser blocked copying. Save a clip with a note instead.')) },
  { label: 'Delete Feedback Notes', press: () => { clearNotes(); notes = []; pages.draw(); } },
])];
async function copied(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // The old way, which some frames still allow.
    const box = h('textarea', { value: text, style: 'position:fixed;opacity:0' }) as HTMLTextAreaElement;
    document.body.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  }
}
const MADE = { xbox: 'Xbox', playstation: 'PlayStation', switch: 'Switch' } as const;
const PLUG = {
  ready: ['', ''],
  none: ['Not Detected', 'Connect a controller, then press any of its buttons.'],
  unknown: ['Unsupported', 'If it has a mode switch, set it to X (XInput).'],
  blocked: ['Blocked', 'Your browser keeps controllers from this page. The Windows version supports them.'],
} as const;
pages.plugged = {
  label: 'Controller', tip: () => PLUG[controls.pads.state][1],
  value: () => (controls.pads.state === 'ready' ? MADE[controls.pads.device] : PLUG[controls.pads.state][0]),
};

/** When the last page opened. */
let opened = 0;
function pause(page: 'pause' | 'lab' | 'clip' | 'map' | 'over' = 'pause', message = ''): void {
  if (pages.open) return;
  opened = performance.now();
  controls.active = false;
  controls.release();
  shutRing();
  view.canvas.style.cursor = '';
  if (document.pointerLockElement) document.exitPointerLock();
  pages.show(page, message);
  if (page === 'map') openMap();
}

let caught = false;
document.addEventListener('pointerlockchange', () => {
  const had = caught;
  caught = document.pointerLockElement !== null;
  if (had && !caught && controls.device === 'keys' && !writing) pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !options.manual) pause();
});

function write(): void {
  controls.active = false;
  controls.release();
  const keep = (text: string): void => {
    notes = addNote(world, text, `look ${worn}`, __BUILD__);
    say('Note saved. Copy notes from the pause menu');
  };
  if (controls.device !== 'keys') {
    return type('Your note', '', (text) => {
      if (text) keep(text);
      pages.onGo();
    });
  }
  const box = h('textarea', { maxLength: 600, 'aria-label': 'Your note' }) as HTMLTextAreaElement;
  const panel = h('div.note', null, box, h('p', null, h('kbd', null, 'Enter'), 'Save', h('kbd', null, 'Esc'), 'Cancel'));
  writing = box;
  const done = (saves: boolean): void => {
    if (!writing) return;
    writing = null;
    panel.remove();
    if (saves && box.value.trim()) keep(box.value.trim());
    pages.onGo();
  };
  box.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      done(true);
    } else if (e.key === 'Escape') done(false);
  });
  document.body.append(panel);
  // The key that opened it would otherwise be typed.
  setTimeout(() => box.focus());
}

// --- The map ---

type MapOf = Here | 'manhattan';
function mapOf(): MapOf {
  return where === 'crossing' || where === 'manhattan' ? where : 'plaza';
}
/** The island's map is drawn from its own data, and the others from the plan of the city. */
function sheet(of: MapOf): Here | Sheet {
  return of === 'manhattan' ? new IslandChart() : of;
}

/** The large map and the small one in the corner, both of the place you are in. The plan is laid out by then, so this takes no time. */
function maps(): { map: CityMap; minimap: Minimap; charts: (here: MapOf) => void } {
  const large = new CityMap(sheet(mapOf()), mapKeys()), small = new Minimap(large.chart);
  large.onTravel = travel;
  return { map: large, minimap: small, charts: (to) => {
    large.change(sheet(to));
    small.chart = large.chart;
  } };
}
/** Which buttons work the map, for its foot. */
function mapKeys(): HTMLElement {
  const { device } = controls;
  const one = (words: string, ...caps: HTMLElement[]): HTMLElement => h('span', null, ...caps, words);
  if (device === 'keys') return h('p.nav', null, one('Drag to move'), one('Scroll to zoom'), one('Close', keycap('M')));
  const cap = (b: PadButton): HTMLElement => padcap(b, device);
  return h('p.nav', null, one('Zoom', cap('lt'), cap('rt')), ...(where === 'manhattan' ? [] : [one('Filter', cap('up'), cap('down'))]), one('Select / Travel', cap('south')), one('Waypoint', cap('west')), one('Close', cap('east')));
}
const hue = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;
function openMap(): void {
  const { x, z } = world.player;
  map.you = { x, z, yaw: controls.yaw };
  map.pins = (world.place.trials ?? []).map((t): Pin => {
    const best = trials.best(t)?.time;
    return { ...t.start, color: hue(t.color), name: t.name, line: t.line, best: best === undefined ? `Gold ${timed(t.gold, 0)}` : `Best ${timed(best)}` };
  });
  map.show(true);
}
function closeMap(): void {
  map.show(false);
  play();
}
/** A controller on the map: sticks move it, triggers zoom, and the cross goes through the kinds of shops. */
function steerMap(dt: number): void {
  const { pads } = controls;
  const { pressed, holding } = pads;
  const [x, y] = [pads.move.x + pads.aim.x, pads.move.y + pads.aim.y];
  map.steer(x, -y, (holding.includes('rt') ? 1 : 0) - (holding.includes('lt') ? 1 : 0), dt);
  if (pressed.includes('down') || pressed.includes('up')) map.turn(pressed.includes('down') ? 1 : -1);
  if (pressed.includes('south')) map.press();
  else if (pressed.includes('west')) map.flag();
  else if (['east', 'view', 'menu'].some((b) => pressed.includes(b as PadButton))) closeMap();
}
/** To a place on the map: the nearest free spot on the ground, or the roof. */
function travel(to: Found, roof: boolean): void {
  const { space } = world;
  const { h: tall, r } = world.player;
  const [mx, mz] = roof && to.house ? [(to.house.x0 + to.house.x1) / 2, (to.house.z0 + to.house.z1) / 2] : [to.x, to.z];
  const tower = roof ? to.house?.tower : null;
  const { x: wasX, z: wasZ } = world.player;
  // On the island every place is reached by way of the sidewalk next to it.
  const walk = where === 'manhattan' ? arrival(mx, mz) : null;
  // What stands there has to be known before one can stand on it.
  space.move(walk?.x ?? mx, walk?.z ?? mz);
  const curb = walk ?? (to.what === 'Street' && !to.pin && where === 'crossing' ? beside(mx, mz) : null);
  const [cx, cz] = tower ? [tower.x, tower.z] : roof && to.top ? to.top : curb ? [curb.x, curb.z] : [mx, mz];
  for (let far = 0; far < 30; far += 0.8) for (let i = 0; i < Math.max(1, far * 6); i++) {
    const a = (i / Math.max(1, far * 6)) * Math.PI * 2;
    const [x, z] = [cx + Math.sin(a) * far, cz + Math.cos(a) * far];
    const y = space.floor(x, roof ? 1000 : (to.pin?.y ?? 0) + 1.2, z, r);
    if (!Number.isFinite(y) || (walk && y < -1) || (to.pin && Math.abs(y - to.pin.y) > 1) || (roof && y < (to.roof ?? 0) - 12) || !space.fits(x, y + 0.02, z, r, tall)) continue;
    demo.stop();
    leaveFlat();
    if (lesson.plan) lesson.stop();
    // A little to the side, so that the street is in view too.
    if (!roof && !walk && to.facing !== undefined) controls.yaw = (to.facing + 28) * radians;
    if (to.pin) controls.yaw = to.pin.yaw;
    if (curb) controls.yaw = curb.yaw;
    controls.pitch = 0;
    Object.assign(world.player, newPlayer(x, y + 0.02, z, controls.yaw), { health: world.player.health, lift: world.player.lift });
    settle();
    view.enter(world.place, y, z);
    dark.classList.remove('on');
    void dark.offsetWidth;
    dark.classList.add('on');
    closeMap();
    // A marker says its own name.
    const greet = (): void => { if (!to.pin) say(h('span', null, to.name.en, to.name.ja && h('small', null, to.name.ja)), 2.6); };
    if ((where === 'crossing' || walk) && !options.manual && Math.hypot(x - wasX, z - wasZ) > 150) void journey(x, y, z, to.district.en || to.name.en).then(greet);
    else greet();
    return;
  }
  space.move(wasX, wasZ);
  say('No free spot there');
}
/** The sidewalk next to a place on the street, looking down its longer side. Nobody wants to arrive between the cars. */
function beside(x: number, z: number): { x: number; z: number; yaw: number } | null {
  const { spots, links } = cityWalks(x, z);
  let best: { x: number; z: number; yaw: number } | null = null, near = 16;
  for (const [i, j] of links) {
    const [a, b] = [spots[i], spots[j]];
    const [dx, dz] = [b.x - a.x, b.z - a.z], long = Math.hypot(dx, dz);
    if (long < 2) continue;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (long * long)));
    const at = { x: a.x + dx * t, z: a.z + dz * t }, d = Math.hypot(at.x - x, at.z - z);
    // Crossings lie lower, at the height of the road.
    if (d >= near || world.space.floor(at.x, 1.2, at.z, world.player.r) < -0.05) continue;
    const way = t > 0.5 ? -1 : 1;
    [best, near] = [{ ...at, yaw: Math.atan2(-dx * way, -dz * way) }, d];
  }
  return best;
}
/** Far off, the houses have to be built first. Around here they stand already, and then nothing shows. */
async function journey(x: number, y: number, z: number, name: string): Promise<void> {
  await view.arrive(x, y, z, async (much) => {
    if (!loading.on) loading.open(cover(), name, ['city', 'first']);
    loading.at('city', much);
    await painted();
  });
  if (!loading.on) return;
  await loading.hold('first');
  show(1);
  await view.drawn();
  controls.release();
  loading.close();
}
const FOES = '#ff3b3b';
/** The small map, and who is after you on it. */
function corner(): void {
  lights();
  minimap.root.hidden = pages.open !== null || starting || settings.minimap === 0 || demo.on || (waking !== null && waking.beat !== 'landed');
  const p = world.player;
  const passed = Math.min(0.1, Math.max(0, seconds - sketched));
  gauges.update(p, controls.yaw, controls.pitch, behind.bank, !minimap.root.hidden, ui, passed);
  if (minimap.root.hidden) return;
  const dots: Dot[] = world.alarm.vehicles.filter((v) => v.phase !== 'wreck').map((v) => ({ x: v.x, z: v.z, color: FOES }));
  for (const o of world.people) if (!o.down && !o.gone && o.mind.sees.has(PLAYER) && sideOf(o.mind, PLAYER) === 'foe') dots.push({ x: o.x, z: o.z, color: FOES });
  if (settings.finds > 0 && !racing(world)) for (const k of keepsakesNear(world, [0, 130, 400][settings.finds])) dots.push({ x: k.x, z: k.z, color: hue(KIND_COLOR[k.kind]), as: k.rare || k.kind === 'extra' ? 'rare' : 'keepsake', up: k.y - 1 - p.y });
  for (const b of blips(world).toReversed()) dots.push({ x: b.x, z: b.z, color: b.kind === 'gate' ? '#ffd21a' : hue(b.color), as: b.kind });
  if (map.mark && Math.hypot(map.mark.x - p.x, map.mark.z - p.z) < 6) map.mark = null;
  minimap.draw(p.x, p.z, controls.yaw, p.y, settings.minimap === 1, map.mark, dots, ui, 1 / 60);
}
pages.map = { label: 'Map', opens: true, press: () => { pages.show(null); pause('map'); } };

// --- The keys of the powers, and the wheel that sets the middle mouse button ---

const QUICK_KEY = 'telepath.quick';
/** How fast the world goes on behind the wheel. */
const WAITS = 0.1;
/** How long the keys stay on the screen after one lit up, in seconds. */
const LINGERS = 7;
let chosen: string | null = null;
try {
  chosen = localStorage.getItem(QUICK_KEY);
} catch {
  // No storage in this frame, so it starts with Burst every time.
}
/** What the middle mouse button casts: what was chosen, or the strongest that there is. */
function quickId(): Known {
  const own = QUICK.find((c) => c.id === chosen);
  return own && knows(world, own.id) ? own.id : knows(world, 'orb') ? 'orb' : 'burst';
}
/** Whether the hands hold the powers that have keys. The other sets have two hands and a wheel. */
const keyed = (): boolean => world.powers.left === 'hold' || world.powers.right === 'push' || world.powers.left === 'pour' || world.powers.right === 'burst';
function openRing(): void {
  if (demo.on || world.player.gone || ring.open) return;
  controls.ring = { x: 0, y: 0 };
  if (keyed()) ring.show(QUICK.map((c) => lit(world, c)), QUICK.findIndex((c) => c.id === quickId()), controls.device);
  else ring.show(SYSTEMS.map((s) => ({ name: s.name, known: true })), system, controls.device);
}
function shutRing(): number {
  controls.ring = null;
  return ring.open ? ring.close() : -1;
}
function steerRing(): void {
  if (!ring.open || !controls.ring) return;
  if (ring.point(controls.ring.x, controls.ring.y)) sound.play('thing');
  if (controls.holds(ACTIONS.ring[0])) return;
  const to = shutRing();
  if (to < 0) return;
  sound.play('pick');
  if (!keyed()) return void (to !== system && wield(to));
  chosen = QUICK[to].id;
  try {
    localStorage.setItem(QUICK_KEY, chosen);
  } catch {
    // As above.
  }
}

/** What was there at the last look, and in which world: only what is new in the same one lights up. */
let had: ReadonlySet<string> = new Set();
let hadIn: unknown = null;
const glow = { keys: new Set<string>(), until: -1 };
function lights(): void {
  const all = casts(world), now = new Set<string>(all.filter((p) => p.known).map((p) => p.id));
  const same = hadIn === world.people && world.growth.strength === hadAt;
  const more = same ? [...now].filter((id) => !had.has(id)) : [];
  if (!same) glow.until = -1;
  if (real > glow.until) glow.keys.clear();
  if (more.length > 0) {
    for (const id of more) glow.keys.add(id);
    glow.until = real + LINGERS;
    if (waking) sound.play('keepsake', { how: 1 });
  }
  [had, hadIn, hadAt] = [now, world.people, world.growth.strength];
  const on = controls.device === 'keys' && keyed() && !pages.open && !starting && !demo.on && (settings.keys === 2 || (settings.keys === 1 && real < glow.until));
  // Gone at once behind a page or the wheel, and softly otherwise.
  keyboard.root.hidden = pages.open !== null || ring.open;
  keyboard.root.classList.toggle('on', on);
  if (on) keyboard.draw(all, all.find((p) => p.id === quickId()), glow.keys);
}
let hadAt: Strength | null = null;
pages.picture = () => {
  if (!keyed()) return null;
  const all = casts(world);
  blueprint.draw(all, all.find((p) => p.id === quickId()));
  return blueprint.root;
};

// --- The last five seconds, as a file ---

const clip = new Clip();
const HANDS: [number, string][] = [[BUTTON.listen, 'Listen'], [BUTTON.spike, 'Spike'], [BUTTON.left, 'Left'], [BUTTON.right, 'Right'], [BUTTON.burst, 'Burst'], [BUTTON.pour, 'Stream'], [BUTTON.orb, 'Black Hole'], [BUTTON.stop, 'Stop'], [BUTTON.lift, 'Lift'], [BUTTON.slam, 'Slam'], [BUTTON.dash, 'Dash'], [BUTTON.jump, 'Jump']];
/** What stands below the picture: enough to find the spot again. */
const strip = (): string => {
  const { x, y, z, held } = world.player;
  return [`${times.length} fps`, SYSTEMS[system].name, demo.on ? `demo ${demo.scene.id}` : lesson.plan ? `lesson ${lesson.plan.id}` : waiting()[waits].id, [x, y, z, controls.yaw / radians].map((v) => v.toFixed(1)).join(' '), __BUILD__, ...HANDS.filter(([b]) => held & b).map(([, name]) => name.toUpperCase())].join('  ');
};
let filming = false;
async function film(): Promise<void> {
  if (filming) return;
  if (clip.seconds < 0.5) return say('Nothing recorded yet', 1.6);
  filming = true;
  const bar = h('i');
  pages.film = { picture: h('div.film', null, bar), main: { label: 'Resume', press: () => pages.onGo() }, rows: [], note: '' };
  pause('clip');
  pages.show('clip');
  const file = await clip.file((done) => (bar.style.width = `${done * 100}%`));
  filming = false;
  const url = URL.createObjectURL(file);
  const name = `telepath-${new Date().toISOString().slice(5, 19).replace(/[T:]/g, '-')}.gif`;
  const box = h('textarea', { maxLength: 600, 'aria-label': 'Your note', placeholder: 'Add a note (optional)' }) as HTMLTextAreaElement;
  const goOn: Row = { label: 'Resume', press: () => pages.onGo() };
  const onward: Row = { label: 'Next Power', press: () => { watch(demo.at + 1); pages.onGo(); } };
  /** The demonstration waits for the clip, and goes on by itself once that is dealt with. */
  const resume = (): void => {
    if (demo.on) setTimeout(() => pages.open === 'clip' && pages.film === page && pages.onGo(), 1600);
  };
  const words: Row = { label: 'Add Note', pad: true, press: () => type('Your note', box.value, (text) => { box.value = text ?? box.value; show(); }) };
  const page: Film = { picture: h('img.film', { src: url, alt: 'The last five seconds' }), words: box, main: { label: 'Save', press: () => void keepIt() }, rows: [words, ...(demo.on ? [goOn, onward] : [goOn])], note: `${(file.size / 1e6).toFixed(1)} MB. ${program ? 'Saves to the clips folder next to the game.' : 'Attach it in the chat.'}` };
  const show = (): void => {
    if (pages.open === 'clip' && pages.film === page) pages.draw();
  };
  const keepIt = async (): Promise<void> => {
    page.note = await save(await noted(file, box.value), name).then(() => { resume(); return program ? 'Saved in the clips folder next to the game.' : 'Saved. Attach it in the chat.'; }, () => 'Download blocked. Drag the image out instead.');
    show();
  };
  // While you type, no key does anything else.
  box.addEventListener('focus', () => (writing = box));
  box.addEventListener('blur', () => (writing = null));
  box.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      box.blur();
      page.main.press?.();
    } else if (e.key === 'Escape') {
      box.blur();
      if (!box.value) pages.onGo();
    }
  });
  const place = await Promise.race([shelf, new Promise<null>((go) => setTimeout(go, 1500, null))]);
  if (place) {
    const leave = async (): Promise<void> => {
      page.note = 'Uploading…';
      box.disabled = true;
      show();
      try {
        await place.upload(await noted(file, box.value));
        Object.assign(page, { note: box.value.trim() ? 'Uploaded with your note. Ask Claude to view it.' : 'Uploaded. Ask Claude to view it.', main: goOn, rows: [], words: box.value.trim() ? box : undefined });
        resume();
      } catch {
        page.note = 'Upload failed. Save it as a file instead.';
        box.disabled = false;
      }
      show();
    };
    Object.assign(page, { main: { label: 'Send to Claude', press: () => void leave() }, note: '' });
    page.rows.splice(1, 0, { label: 'Save as File', tip: `${(file.size / 1e6).toFixed(1)} MB, with your note embedded.`, press: () => void keepIt() });
  }
  if (pages.open !== 'clip') return;
  pages.film = page;
  pages.draw();
  if (controls.device === 'keys') box.focus();
}

// --- The song that plays ---

const SONG = 'telepath.song';
let heard = '';
/** Names the song when it changes, and remembers it for the next visit. */
function song(): void {
  if (pages.open === 'title') return;
  const { id, title, mood } = sound.track;
  if (id === heard) return;
  const first = heard === '';
  heard = id;
  playing.lastElementChild!.textContent = title;
  playing.title = mood;
  if (pages.open) pages.draw();
  if (!first) try {
    localStorage.setItem(SONG, id);
  } catch {
    // No storage in this frame. The first song it is.
  }
  playing.classList.remove('on');
  void playing.offsetWidth;
  if (settings.music > 0 && settings.volume > 0) playing.classList.add('on');
}
try {
  sound.choose(localStorage.getItem(SONG) ?? '');
} catch {
  // As above.
}
pages.song = { label: 'Music Track', value: () => sound.track.title, change: (by) => { sound.skip(by); heard ||= ' '; song(); }, tip: () => sound.track.mood };

function tool(what: Tool): void {
  if (what === 'pause') pause();
  else if (what === 'note') write();
  else if (what === 'lab') pause('lab');
  else if (what === 'system' && demo.on) watch(demo.after());
  else if (what === 'system' && basic()) say('Set Available Powers to All in Settings to switch power sets', 3);
  else if (what === 'system') wield(system + 1);
  else if (what === 'teach' && waking) skipOpening();
  else if (what === 'teach' && demo.on) teach(SYSTEMS[system].id);
  else if (what === 'teach') teachThis();
  else if (what === 'clip') void film();
  else if (what === 'skip') sound.skip(1);
  else if (what === 'map') pause('map');
  else if (what === 'earlier' || what === 'later') pass(what === 'later' ? 1 : -1);
  else if (what === 'freeze' && !demo.on) {
    world.still = !world.still;
    speed = world.still ? 0 : 1;
    say(world.still ? 'Time frozen' : 'Time resumed');
  } else if (what === 'god' && !demo.on) deify();
  else if (what === 'ring') openRing();
}
controls.onTool = tool;
controls.onDevice = () => {
  pages.device = controls.device;
  document.documentElement.classList.toggle('pad', controls.device !== 'keys');
  fits();
  map.legend(mapKeys());
  // Whoever takes the keyboard goes on writing there.
  if (typing && controls.device === 'keys') typing.press('menu');
  lesson.draw(controls.device);
  panel.draw(controls.device);
  hinted = '';
  if (pages.open) pages.draw();
};
window.addEventListener('keydown', (e) => {
  if (!pages.open || writing) return;
  // Whoever still holds on to a button when the last page comes hasn't read it yet.
  if (pages.open === 'over' && (e.repeat || performance.now() - opened < 700)) return e.preventDefault();
  if (pages.open === 'map') {
    if ((e.code === 'KeyM' || e.code === 'Escape') && !e.repeat && performance.now() - opened > 200) closeMap();
    return e.code === 'Tab' ? e.preventDefault() : undefined;
  }
  const way: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  const go = way[e.code];
  if (go) pages.move(...go);
  else if (e.code === 'Enter' || e.code === 'Space') pages.press();
  else if (e.code === 'KeyQ' || e.code === 'KeyE') pages.turn(e.code === 'KeyQ' ? -1 : 1);
  // The press that opened the page reaches this too, and must not close it again.
  else if (e.code === 'Backquote' && (pages.open === 'pause' || pages.open === 'lab') && !e.repeat && performance.now() - opened > 200) pages.onGo();
  // Esc goes back one level, and from the top level back into the game.
  // The press that lets go of the mouse opens a page, and some browsers report it only after that.
  else if (e.code === 'Escape' && pages.open !== 'title' && !e.repeat && performance.now() - opened > 200) {
    if (!pages.back()) pages.onGo();
  } else return;
  e.preventDefault();
});

// --- The loop ---

const times: number[] = [];
/** When the small counter last changed. Four times a second is as fast as anybody reads. */
let counted = 0;
const pace = new Pace();
let before = performance.now();

function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  // While a map loads, its pictures are made one by one, and a frame in between would only slow that down.
  if (loading.on) return;
  // The press that opens a page must not also close it.
  const wasOpen = pages.open !== null;
  controls.grounded = world.player.grounded;
  controls.shelves = world.arm.shelves;
  controls.god = world.god;
  controls.flying = world.player.flying;
  controls.basic = basic();
  controls.quick = (QUICK.find((c) => c.id === quickId()) ?? QUICK[1]).action;
  const { state } = controls.pads;
  controls.look(now, dt);
  if (controls.pads.lost && controls.active) pause('pause', 'Controller disconnected.');
  else if (state !== controls.pads.state && pages.open === 'settings') pages.draw();
  if (typing) {
    const { step: way, pressed } = controls.pads;
    if (way) typing.move(way[0], way[1]);
    for (const button of pressed) typing?.press(button);
    controls.release();
  } else if (wasOpen && pages.open === 'map') steerMap(dt);
  else if (wasOpen && pages.open) {
    const { step: way } = controls.pads;
    const pressed = pages.open === 'over' && now - opened < 700 ? [] : controls.pads.pressed;
    if (way) pages.move(way[0], way[1]);
    if (pressed.includes('south')) pages.press();
    else if (pages.open === 'title' && pressed.includes('menu')) pages.onGo();
    else if (pressed.includes('lb') || pressed.includes('rb')) pages.turn(pressed.includes('lb') ? -1 : 1);
    // The right button goes back one level. Menu and View close every page at once, except over the title.
    else if (pressed.includes('east') && pages.back()) opened = now;
    else if (pages.open !== 'title' && (pressed.includes('menu') || pressed.includes('view') || pressed.includes('east'))) {
      if (pages.base === 'title') pages.show('title');
      else play();
    }
    controls.release();
  }
  chase(now);
  const running = controls.active;
  if (running) {
    tell(__BUILD__);
    if (!demo.on && !lesson.plan && !waking) stay(__BUILD__, world, () => ({ map: where, situation: waiting()[waits].id, system: SYSTEMS[system].id, hands: [world.powers.left ?? '', world.powers.right ?? ''], pitch: controls.pitch }));
    const slow = paceOf(world);
    // Choosing a gun happens in your own time.
    steerRing();
    late += dt * (speed || 1) * (world.arm.shelves ? 1 : slow) * (ring.open ? WAITS : 1);
    seconds += dt * slow;
    real += dt;
    // A press doesn't wait for slow time.
    if (slow < 0.9 && controls.fresh) late = Math.max(late, DT);
    for (let i = 0; late >= DT && i < 6; i++, late -= DT) tick(controls.read());
    if (late > DT) late = 0;
    swing(world.sky + world.tick * DT + late);
  } else if (pages.open === 'title') {
    real = seconds += dt;
    world.sky += dt;
  }
  if (running && !dressing && pace.frame(dt)) view.scale = pace.scale;
  clock.update(dt, settings.cycle, running && !dressing);
  settings.time = clock.time;
  // Behind the page where a clip is made the picture waits, which makes it quicker.
  // The map covers everything, so nothing is drawn behind it.
  if (pages.open === 'map') map.draw(ui);
  else if (!filming) show(running ? late / DT : 1);
  // A stick gets heavier over a mind, which is most of what aim help should be.
  controls.drag = controls.device !== 'keys' && running && mindAhead(world, { ...STILL, yaw: controls.yaw, pitch: controls.pitch, help: 0.035 }) ? settings.help / 2 : 0;
  const [ex, ey, ez] = eyesOf(world);
  sound.update({
    dt, tension: tension(), ears: { x: ex, y: ey, z: ez, yaw: controls.yaw }, listening: listening && running && !basic(), slow: running ? (world.arm.shelves ? 0.85 : world.powers.slow) : 0, inside: world.powers.ride !== null,
    minds: world.people.filter((o) => !o.down && !o.ridden && !o.kind.flies).map((o) => ({ id: o.id, x: o.x, y: o.y + 1.6, z: o.z, feeling: o.mind.feels.what, strength: o.mind.feels.much })),
    broken: line(), wind: running ? windy() : 0, pour: running && (world.powers.flow?.t ?? 0) > 0 ? 1 : 0, hue: world.powers.hue, pull: running ? pulls() : [0, 0],
    engines: running ? world.alarm.vehicles.filter((v) => v.phase !== 'wreck' && !(v.kind === 'tank' && v.phase === 'come' && v.t < 100)).map((v) => ({ id: v.id, kind: v.kind, x: v.x, y: v.y + 1, z: v.z, hard: Math.min(1, Math.hypot(v.vx, v.vy, v.vz) / 14), siren: v.kind === 'patrol' && v.phase === 'come' })) : [],
    trains: running && where === 'crossing' ? trainsNear(world.sky + world.tick * DT, ex, ez, world.aboard) : [],
    hoists: running && world.place.hoists ? [...hoistsNear(world.sky + world.tick * DT, ex, world.player.y, ez), ...cranesNear(world.sky + world.tick * DT, ex, world.player.y, ez)] : [],
    tune: running && world.place.speaker ? { at: chime(world), poles: polesNear(ex, ez) } : null,
    cars: running && world.place.streets ? carsNear(world.street.time, ex, world.player.y, ez) : [],
    crossing: running && world.place.streets ? { time: world.street.time, ...walkAt(world.street.time), speakers: speakersNear(ex, ez) } : null,
    relics: running && !racing(world) ? keepsakesNear(world, 26) : [],
    wings: running ? world.people.filter((o) => o.kind.flies && !o.down).map((o) => ({ id: o.id, x: o.x, y: o.y, z: o.z, dive: Math.max(0, Math.min(1, (Math.hypot(o.vx, o.vy, o.vz) - 5) / 3)) })) : [],
  });
  calls(dt, running);
  if (running && !options.manual) clip.keep(now, view.canvas, strip);
  song();
  times.push(now);
  while (times[0] < now - 1000) times.shift();
  perf.hidden = settings.fps === 0;
  if (settings.fps === 1 && now > counted + 250) {
    counted = now;
    perf.textContent = `${times.length} fps`;
  } else if (settings.fps === 2) {
    const { render, memory } = view.renderer.info;
    const { nodes, lost } = sound.health();
    perf.textContent = `${times.length} fps\n${(performance.now() - now).toFixed(1)} ms script\n${render.calls} draws, ${Math.round(render.triangles / 1000)}k triangles\n${memory.geometries} meshes, ${memory.textures} textures\n${view.canvas.width} x ${view.canvas.height}\n${nodes} sound nodes, ${lost.toFixed(1)} s of sound lost`;
  }
}

/** In a train that goes around a corner you look where you looked in the car, and it isn't the car that turns around you. By the frame, since ticks would show. */
const car = { train: -1, car: 0, turn: 0 };
function swing(time: number): void {
  const on = world.aboard;
  if (!on) return void (car.train = -1);
  const { turn } = carAt(trainAt(on.train, time).s, on.car), by = turn - car.turn;
  if (car.train === on.train && car.car === on.car) controls.yaw += by - Math.round(by / (Math.PI * 2)) * Math.PI * 2;
  Object.assign(car, { train: on.train, car: on.car, turn });
}

/** What is within reach, in words. Drawn again only when it changes. */
let offered = '';
function offers(): void {
  const { powers } = world;
  const marker = pages.open ? null : markerNear(world);
  const near = pages.open || marker || racing(world) ? null : standAhead(world);
  // A stand whose both halves you hold has nothing to say.
  const stand = near && (powers.left !== near.left || powers.right !== near.right || (high() && !lesson.plan)) ? near : null;
  const other = !pages.open && !stand && !marker && world.race.run === null;
  const door = other ? doorAhead(world) : null;
  const post = other && postAhead(world);
  const prize = other && prizeAhead(world);
  const gun = other && !door && !post && !prize && gunNear(world) !== null;
  const now = [stand?.kit, where, lesson.plan?.id, stand && world.powers.left, stand && world.powers.right, door && (door.wide ? 'close' : shutTo(world, door) ? 'locked' : 'open'), post && waits, prize, gun, marker?.id, marker && world.alarm.level > 0, marker && trials.best(marker)?.time, controls.device].join();
  if (now === offered) return;
  offered = now;
  offer.hidden = !stand && !door && !post && !prize && !gun && !marker;
  offer.classList.toggle('stand', stand !== null || marker !== null);
  offer.classList.toggle('trial', marker !== null);
  const key = (action: 'use' | 'left' | 'right' | 'gun'): HTMLElement => prompt(action, controls.device);
  if (marker) {
    const best = trials.best(marker);
    offer.replaceChildren(h('h2', null, marker.name), h('p.wide', null, marker.line), targets(marker, best ? medal(marker, best.time) : 0), ...(best ? [h('p.wide', null, `Best ${timed(best.time)}`)] : []),
      world.alarm.level > 0 ? h('p.wide', null, 'Unavailable while wanted') : h('p.start', null, key('use'), 'Start Time Trial'));
  } else if (stand && high() && !lesson.plan) {
    const s = SYSTEMS.find((o) => o.id === taughtBy(stand.kit))!;
    offer.replaceChildren(h('h2', null, s.name), h('p.wide', null, s.line), h('p.learn', null, key('use'), h('b', null, finished().includes(s.id) ? 'Replay Tutorial' : 'Start Tutorial')));
  } else if (stand) {
    const half = (hand: 'left' | 'right'): HTMLElement => h('p', null, key(hand), h('b', null, HALVES[stand[hand]].name), h('span', null, HALVES[stand[hand]].line));
    offer.replaceChildren(...[h('h2', null, KITS.find((k) => k.id === stand.kit)!.name), powers.left === stand.left ? null : half('left'), powers.right === stand.right ? null : half('right'), stand.left === 'borrow' ? h('p', null, prompt('next', controls.device), h('b', null, 'Switch Mode'), h('span', null, 'Emotion, Memory, Legs or Self')) : null, h('p.both', null, key('use'), h('b', null, 'Equip Both'))].filter((e) => e !== null));
  } else if (post) offer.replaceChildren(key('use'), high() ? 'Take Elevator to City' : `Start Encounter: ${waiting()[afterThis()].name}`);
  else if (prize) offer.replaceChildren(key('use'), 'Take Memory');
  else if (gun) offer.replaceChildren(key('gun'), 'Pick Up Weapon');
  else if (door) offer.replaceChildren(key('use'), shutTo(world, door) ? 'Locked' : door.wide ? 'Close' : 'Open');
}

/** What each hand would do right now, beside the button that does it. */
let hinted = '';
function hints(): void {
  const on = settings.hints > 0 && !pages.open && !world.player.flying && !waking;
  hint.hidden = !on;
  if (!on) return;
  const now = hintsOf(world, { ...STILL, yaw: controls.yaw, pitch: controls.pitch, help: controls.help });
  const quick = basic() && controls.device === 'keys' ? lit(world, QUICK.find((c) => c.id === quickId())!) : null;
  const key = [now.left, now.right, now.wheel, quick?.name, controls.device].join('|');
  if (key === hinted) return;
  hinted = key;
  const half = (side: 'left' | 'right'): HTMLElement => h(`p.${side}`, null, prompt(quick && now[side].startsWith('Lift') ? 'lift' : side, controls.device), h('span', null, now[side]));
  const list = wheel(world.powers)?.list;
  hint.replaceChildren(half('left'), h('p.wheel', null, ...(now.wheel ? [prompt('next', controls.device), h('span', null, now.wheel), h('i', null, `${wheel(world.powers)!.at + 1} of ${list!.length}`)] : quick ? [prompt('quick', controls.device), h('span', null, quick.name)] : [])), half('right'));
  hint.classList.toggle('noleft', !now.left);
  hint.classList.toggle('noright', !now.right);
}

function show(part: number, paint = true): void {
  let at = look(part);
  // Behind the title the view drifts over the plaza.
  const title = pages.open === 'title' || starting;
  if (title && where === 'manhattan') at = { x: -500 + Math.sin(seconds * 0.05) * 9, y: 34, z: -1128, yaw: Math.PI + Math.sin(seconds * 0.07) * 0.14, pitch: 0.06, roll: 0, rush: 0 };
  else if (title && where !== 'crossing') at = { x: 8 + Math.sin(seconds * 0.05) * 5, y: 3.4, z: 20.5, yaw: 0.28 + Math.sin(seconds * 0.07) * 0.18, pitch: -0.02, roll: 0, rush: 0 };
  else if (title) at = { x: 3 + Math.sin(seconds * 0.05) * 4, y: 7.1, z: 8.5, yaw: 0.35 + Math.sin(seconds * 0.07) * 0.2, pitch: 0.02, roll: 0, rush: 0 };
  // One lesson at a time: the stands and the post are gone until it's over.
  const alone = demo.on || (lesson.plan !== null && lesson.plan.id !== 'mix');
  const none = alone || basic();
  if (view.stands.off !== alone || view.stands.bare !== basic() || (world.place.stands?.length === 0) !== none) {
    view.stands.off = alone;
    view.stands.bare = basic();
    Object.assign(world.place, { stands: none ? [] : PLACES[where].place.stands, post: alone ? undefined : PLACES[where].place.post });
  }
  for (const { root } of [lesson, panel]) root.classList.toggle('away', pages.open !== null);
  corner();
  const passed = Math.max(0, Math.min(0.1, real - shownAt));
  shownAt = real;
  const { gone } = world.player;
  // In the opening it shows up with the first hit, and the small map only once you have landed.
  const mapped = waking === null || waking.beat === 'landed';
  health.update(world, pages.open === null && !starting && !demo.on && (mapped || world.player.health < 100), settings.minimap > 0 && mapped, passed);
  view.broken = title ? 0 : signal.level(out, world.player.health, real, passed);
  // Without glitches the picture only fades.
  lost.style.opacity = gone && out > 0 && !title ? String(out >= BLACK ? 1 : settings.bend === 0 ? broken(out) : 0) : '0';
  document.documentElement.classList.toggle('gone', gone);
  view.hours.hour = clock.hour;
  // Nobody is told, but the neon of the city gets its colors back as you get on.
  view.neon.awake = pretend ?? progress(world.growth);
  view.draw(world, at, seconds, part, listening, paint);
  if (pages.open === null) voices.update(world, (p) => view.crowd.headOf(p), view.camera, listening && !basic(), showMinds);
  if (pages.open === null) {
    // Right outside somebody's window you can't help hearing them, unless you are only passing. A power that opens your mind reaches further.
    const { vx, vy, vz } = world.player, passing = !listening && Math.hypot(vx, vy, vz) >= 5;
    voices.indoors(world, passing ? [] : view.neighbors(listening ? 24 : 12), view.camera, listening, (p) => view.crowd.headOf(p), passing);
  }
  voices.root.hidden = pages.open !== null;
  wanted.update(world, (p) => view.crowd.headOf(p), view.camera, Math.min(0.1, Math.max(0, seconds - sketched)), pages.open === null);
  sketched = seconds;
  board.update(world, trials, view.camera, controls.device, pages.open === null);
  dot.hidden = pages.open !== null || (waking !== null && waking.risen < 1);
  asks();
  const gun = armed(world) && !world.powers.ride && world.arm.up > 0.5;
  dot.classList.toggle('gun', gun);
  dot.classList.toggle('steady', gun && world.arm.steady > 0.7);
  // The dot is scaled with the rest of the interface, and so is any length given to it.
  const off = (angle: number): string => `${((Math.tan(angle) / Math.tan((view.camera.fov * Math.PI) / 360)) * innerHeight) / 2 / ui}px`;
  dot.style.translate = gun ? `${off(-world.arm.yaw)} ${off(-world.arm.pitch)}` : '';
  dot.classList.toggle('mind', !gun && mindAhead(world, { ...STILL, yaw: controls.yaw, pitch: controls.pitch, help: controls.help }) !== null);
  focus.show(world, real, pages.open === null);
  offers();
  hints();
}

/** Until the title shows, so that the first picture is the one behind it. */
let starting = !options.play && !options.manual;
/** When the drawing of you last moved on. */
let sketched = 0;

/** How much of the sound is lost: at the end of a life, and a little with every hard blow. */
const line = (): number => (pages.open === 'over' ? 1 : pages.open ? 0 : view.broken);
/** When the last frame was, in your own time. */
let shownAt = 0;

/** What is left of your focus: a thin arc around the dot, and nothing while there is plenty. */
function focusArc(): { root: HTMLElement; show(w: World, now: number, on: boolean): void } {
  const root = h('div.focus');
  root.innerHTML = '<svg viewBox="-20 -20 40 40"><circle r="16" pathLength="100"/><circle r="16" pathLength="100"/></svg>';
  const line = root.querySelectorAll('circle')[1];
  let was = 1;
  let busy = -9;
  return {
    root,
    show(w, now, on) {
      const { lift, health: left, strainedAt } = w.player;
      // Out of focus the ring shows what pays for it.
      const strains = w.tick - strainedAt < 40 && lift < 0.05;
      if (strains) busy = now;
      root.classList.toggle('strains', strains);
      if (lift < 0.995 && Math.abs(lift - was) > 1e-4) busy = now;
      root.classList.toggle('on', on && lucid(w) && now - busy < 0.7);
      root.classList.toggle('low', lift < 0.22);
      line.style.strokeDasharray = `${(strains ? left : lift * 100).toFixed(1)} 100`;
      was = lift;
    },
  };
}

// --- For tools and curious people ---

export interface Handle {
  world: World;
  step(n: number, input?: Partial<InputFrame>): void;
  draw(): void;
  view: View;
  controls: Controls;
  clock: Clock;
  pages: Pages;
  map: CityMap;
  poses: Record<string, Pose>;
  /** Somebody calls, and so many seconds of it pass while the world stands still. */
  call(id: string, seconds: number): void;
  /** What the police know, 0 to 5. */
  want(level: number): void;
  /** The opening from the black on, and straight past it. */
  prologue(): void;
  skip(): void;
  /** Starts a time trial. */
  race(trial: Trial): void;
  /** A world with only these people in it, for looking at. */
  stage(people: Cast[]): World;
  stats(): { tick: number; calls: number; triangles: number };
}
declare global {
  interface Window {
    telepath?: Handle;
  }
}

opening(__BUILD__);
await dress();
await document.fonts.ready;
opening(__BUILD__, Math.round(performance.now() / 1000));
if (options.play || options.manual) {
  begin();
  play();
}
else pages.show('title', back ? 'The game was updated. Play continues where you were.' : '');
if (back) options.at = null;
starting = false;
if (options.manual) controls.active = false;

if (options.call) story.ask(options.call);

window.telepath = {
  get world() {
    return world;
  },
  view,
  controls,
  clock,
  pages,
  map,
  poses: POSES,
  want: (level) => { police(); want(world, level); },
  prologue,
  skip: skipOpening,
  race,
  call(id, seconds) {
    if (id) story.ask(id);
    for (let t = 0; t < seconds; t += 1 / 30) calls(1 / 30, true);
  },
  stage: (people) => createWorld(world.place, 'stage', { id: 'stage', name: '', people }, KINDS, world),
  step(n, input = {}) {
    if (input.yaw !== undefined) controls.yaw = input.yaw;
    if (input.pitch !== undefined) controls.pitch = input.pitch;
    for (let i = 0; i < n; i++) {
      tick({ ...STILL, yaw: controls.yaw, pitch: controls.pitch, ...input });
      // Choosing a gun takes none of the world's time.
      const racks = world.arm.shelves !== null;
      seconds += DT * (racks ? paceOf(world) : 1);
      real += racks ? DT : DT / paceOf(world);
      if (i % 2 === 1) show(1, false);
      if (i % 2 === 1) calls(DT * 2, true);
    }
  },
  draw: () => (pages.open === 'map' ? map.draw(ui) : show(1)),
  stats: () => ({ tick: world.tick, calls: view.renderer.info.render.calls, triangles: view.renderer.info.render.triangles }),
};
if (options.manual) show(1);
else requestAnimationFrame(frame);
