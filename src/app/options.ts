/** What the address bar can ask for. The table in CLAUDE.md lists them. */
export interface Options {
  /** A look by its id, instead of the one in the settings. */
  look: string;
  /** `crossing` for the large map. Its situations lead there too. `manhattan` for the real island. */
  map: string;
  /** Which situation waits. */
  situation: string;
  /** Which way of being a telepath to start with, by its id in src/content/systems.ts. */
  system: string;
  /** Start with this lesson, or `none` to skip the first ones. */
  lesson: string;
  /** Starts with the opening, whether or not you have been through it. */
  prologue: boolean;
  /** Plays every power by itself: a system or the name of a scene in src/content/demo.ts to begin with, or 1. */
  demo: string;
  /** What the police know from the start, 0 to 5. */
  wanted: number;
  /** Starts this time trial at once, by its id in src/content/trials.ts. */
  race: string;
  /** Puts you on the roof with Mako: 1 from the start, 2 and 3 for the later worlds. */
  fight: number;
  /** What the hands start with, such as take,throw. */
  hands: string[];
  /** What time it is, 0 to 24, or null for the one from the settings. */
  hour: number | null;
  /** Start here instead: x, y, z, then yaw and pitch in degrees. */
  at: number[] | null;
  /** Time only moves through window.telepath.step(). Used by the screenshot tool. */
  manual: boolean;
  /** Skip the title. */
  play: boolean;
  perf: boolean;
  /** All five parts over every head from the start. */
  minds: boolean;
  /** Every gun, and health and focus without end. */
  god: boolean;
  mute: boolean;
  /** Keepsakes that are found from the start: so many of each kind, or a list of ids. Nothing is saved then. */
  found: string;
  /** Somebody calls at once: an id in src/content/story.ts. Nothing is saved then. */
  call: string;
  /** How far you are in the game as far as the city's neon knows, 0 to 1, or null for how far you really are. */
  progress: number | null;
  seed: string;
  set: Record<string, number>;
}

export function readOptions(query: string): Options {
  const q = new URLSearchParams(query);
  const take = (name: string): string | undefined => {
    const value = q.get(name) ?? undefined;
    q.delete(name);
    return value;
  };
  const flag = (name: string): boolean => (take(name) ?? '0') !== '0';
  const options: Options = {
    look: take('look') ?? '',
    map: take('map') ?? '',
    situation: take('situation') ?? '',
    system: take('system') ?? '',
    lesson: take('lesson') ?? '',
    demo: take('demo') ?? '',
    prologue: flag('prologue'),
    wanted: Number(take('wanted') ?? 0),
    hour: ((h) => (h === undefined ? null : Number(h)))(take('hour')),
    race: take('race') ?? '',
    fight: Math.min(3, Number(take('fight') ?? 0)),
    hands: take('hands')?.split(',') ?? [],
    at: take('at')?.split(',').map(Number) ?? null,
    manual: flag('manual'),
    play: flag('play'),
    perf: flag('perf'),
    minds: flag('minds'),
    god: flag('god'),
    mute: flag('mute'),
    found: take('found') ?? '',
    call: take('call') ?? '',
    progress: ((p) => (p === undefined ? null : Number(p)))(take('progress')),
    seed: take('seed') ?? 'first',
    set: Object.fromEntries((take('set')?.split(',') ?? []).map((pair) => pair.split(':')).map(([name, to]) => [name, Number(to)])),
  };
  for (const name of q.keys()) console.warn(`Unknown option ?${name}`);
  return options;
}
