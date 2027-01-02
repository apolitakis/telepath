import type { Happening } from '../sim/world.ts';

/**
 * The people who call you. Who they are, what they hide and where it goes: docs/STORY.md.
 * What they say is fiction and keeps its own voice. What to press is the business of prompts and tutorials, so nobody here names a button.
 */
export const CALLERS = {
  sunday: { name: 'Sunday', ja: '日曜' },
  dispatch: { name: 'Dispatch', ja: '指令' },
  hato: { name: 'Hato', ja: '鳩' },
  withheld: { name: 'Withheld', ja: '非通知' },
  calm: { name: 'Public Calm', ja: '公安局' },
} as const;
export type Caller = keyof typeof CALLERS;

/** What the callers know of you at one moment. Worked out by src/app/story.ts, once a tick. */
export interface Facts {
  /** Seconds played since the game or the map began. */
  time: number;
  /** Seconds since anybody was after you, and since anybody spoke. */
  safe: number;
  quiet: number;
  /** What happened in this tick, by name. */
  now(what: Happening['what']): Happening | undefined;
  /** 0 to 5, and the highest it was before it last came back to 0. */
  level: number;
  fled: number;
  /** Keepsakes, and whether powers grow with them here. */
  found: number;
  grows: boolean;
  /** A keepsake nobody has found is this close, in meters. */
  near: number;
  flies: boolean;
  /** Your step changes and abilities so far. */
  learned: number;
  /** Powers used in a row with people around, of whom nobody saw. */
  clean: number;
  health: number;
  /** Meters over the street. */
  high: number;
  /** Seconds the evening tune has played, or -1. */
  tune: number;
  vault: boolean;
  /** You were knocked out a moment ago, and are here again. */
  returned: boolean;
}

/** Who says it, what, and for whoever records it, how. */
export type Line = readonly [who: Caller, say: string, how: string];
export interface Call {
  id: string;
  when(f: Facts): boolean;
  /** Calls that have to be over first. */
  after?: readonly string[];
  /** Seconds until it may come again. Without it, once in a whole story. */
  again?: number;
  /** Can't wait: it cuts in on whoever is speaking, who begins the line again afterwards. */
  urgent?: boolean;
  /** Seconds it is worth saying after its moment has passed. */
  keep?: number;
  /** One of these, never the same twice in a row. */
  takes: readonly (readonly Line[])[];
}

/** In order of importance: of two that want to speak the upper one does, and an urgent one cuts in on what stands below it. */
export const CALLS: readonly Call[] = [
  // --- The story, each once ---
  {
    id: 'open', when: (f) => f.time > 3, keep: 600, takes: [[
      ['sunday', 'Don’t hang up. You don’t know me.', 'quiet and quick, as if somebody might put the phone down'],
      ['sunday', 'Something happened to you, and you can’t explain it. Good. Don’t try. Not out loud.', 'calm, dry, unhurried'],
      ['sunday', 'Find a spot where nobody’s looking. Then jump, the way you did before.', 'gently daring'],
    ]],
  },
  {
    id: 'leap', after: ['open'], when: (f) => f.now('leap') !== undefined || f.now('soar') !== undefined, keep: 20, takes: [[
      ['hato', 'Ha! Did you see that? Sunday, did you see that?', 'thrilled, out of breath'],
      ['sunday', 'I heard it. So did half the street. That’s Hato. Hato knows the roofs.', 'dry, fond'],
      ['hato', 'Hi! Hi. Twelve, right? You’re number twelve.', 'grinning, too fast'],
      ['sunday', 'Hato.', 'a warning, very short'],
    ]],
  },
  {
    // The moment you are knocked out. The picture breaks up around it, and it is cut off with everything else.
    id: 'lost', urgent: true, when: (f) => f.now('out') !== undefined, again: 20, keep: 1, takes: [
      [['sunday', 'Twelve? Twelve, stay on the line. Stay on the—', 'frightened, and cut off in the middle']],
      [['dispatch', 'I’m losing the signal. I’m losing it. Twelve?', 'fast, for once not calm']],
      [['hato', 'No, no, no. Don’t hang up. Don’t hang—', 'close to tears']],
    ],
  },
  {
    id: 'wanted-5', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 5, keep: 10, takes: [[
      ['calm', 'This is the Office of Public Calm. There is no danger. Please go indoors.', 'smiling, flawless, a recording'],
      ['calm', 'To the person in the street. You are tired. Lie down. Someone will come for you.', 'the same smile, slower'],
      ['dispatch', 'That’s a tank. Twenty years, and I never once sent a tank.', 'shaken, under his breath'],
    ]],
  },
  {
    id: 'wanted-3', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level >= 3, keep: 10, takes: [[
      ['dispatch', 'Hold on. This order didn’t come from the police.', 'slows down, worried for the first time'],
      ['sunday', 'No. That’s the Office of Public Calm.', 'cold'],
      ['sunday', 'They wear helmets, so you can’t get in. They’ve met your kind before.', 'level, grim'],
    ]],
  },
  {
    id: 'wanted-1', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 1, keep: 6, takes: [[
      ['dispatch', 'They call me Dispatch. I used to send these people. Now I just listen.', 'tired, matter of fact'],
      ['dispatch', 'Two guards. All they have is a sketch. Stay out of sight and it fades.', 'exact, as if reading it off'],
    ]],
  },
  {
    id: 'report', urgent: true, when: (f) => f.now('report') !== undefined, keep: 2, takes: [[
      ['dispatch', 'Somebody just picked up a phone. They saw what you did.', 'low, fast, exact'],
      ['dispatch', 'Until that call goes through, nobody’s coming. Your move.', 'flat'],
    ]],
  },
  {
    id: 'fled', after: ['open'], when: (f) => f.now('cooler') !== undefined && f.level === 0, keep: 15, takes: [[
      ['sunday', 'There. They’ve stopped looking. Breathe.', 'relieved, warm'],
      ['sunday', 'It’s people who give you away. No witness, no call. Remember that, and you’ll get old.', 'teaching, kind'],
    ]],
  },
  {
    id: 'back', after: ['lost'], when: (f) => f.returned && f.safe > 2, keep: 60, takes: [[
      ['dispatch', 'There you are. You dropped off. For a moment there was no line at all. Not dead. Not there.', 'shaken, checking his instruments'],
      ['sunday', 'It happens. You’re back, that’s what counts.', 'too smooth'],
      ['hato', 'It happened to Nine a lot.', 'quiet, not thinking'],
      ['sunday', 'Hato. Off the line.', 'sharp'],
    ]],
  },
  {
    id: 'thread', after: ['open'], when: (f) => f.grows && f.found === 0 && f.near < 30 && f.safe > 5 && f.quiet > 6, keep: 6, takes: [[
      ['hato', 'Wait, stop. See that thread of light? Somebody hid something there.', 'hushed, excited'],
      ['hato', 'Everyone here sells their memories. That one, somebody kept. Go on, pick it up.', 'coaxing'],
    ]],
  },
  {
    id: 'first', after: ['open'], when: (f) => f.grows && f.found >= 1 && f.now('keepsake') !== undefined, keep: 40, takes: [[
      ['sunday', 'That was somebody’s whole afternoon. Carry it well.', 'soft'],
      ['sunday', 'They make you stronger. There are hundreds more, and nobody’s looking for them but you.', 'practical'],
    ]],
  },
  {
    id: 'ten', after: ['first', 'leap'], when: (f) => f.grows && f.found > 10 && f.safe > 8, keep: 120, takes: [[
      ['hato', 'That’s more than ten! The last one stopped at nine.', 'cheerful, without thinking'],
      ['dispatch', 'Kid.', 'one word, get off the line'],
      ['hato', 'What? They did.', 'small, caught out'],
    ]],
  },
  {
    id: 'withheld-1', after: ['open', 'leap'], when: (f) => f.safe > 20 && f.quiet > 25 && (f.found >= 12 || f.learned > 0 || f.fled >= 2), keep: 300, takes: [[
      ['withheld', 'Don’t answer. They can’t hear me.', 'almost a whisper, very close, kind'],
      ['withheld', 'They told you they found you, didn’t they. Ask them who called first.', 'gentle, patient'],
    ]],
  },
  {
    id: 'missed', after: ['withheld-1'], when: (f) => f.quiet > 7, keep: 300, takes: [[
      ['sunday', 'You went quiet on us just now. Everything all right?', 'light, listening a little too closely'],
      ['dispatch', 'Nothing on my end. Line was dead for nine seconds.', 'puzzled, flat'],
    ]],
  },
  {
    id: 'fly', after: ['leap'], when: (f) => f.grows && f.flies && f.now('soar') !== undefined, keep: 20, takes: [[
      ['hato', 'You’re off the ground. You’re off the ground! Nobody ever got off the ground!', 'whisper that turns into a shout'],
      ['sunday', 'Then let’s hope nobody looks up.', 'dry, but moved'],
    ]],
  },
  {
    id: 'chime', after: ['open'], when: (f) => f.tune > 1.5 && f.tune < 4, keep: 4, takes: [[
      ['sunday', 'Hear that tune? Those are Public Calm’s speakers. Everyone stops and thinks of home.', 'low, disliking it'],
      ['sunday', 'And it takes a little of home with it. While it plays, nobody’s watching you.', 'bitter, then useful'],
    ]],
  },
  {
    id: 'vault', after: ['missed', 'ten', 'fled'], when: (f) => f.safe > 20 && f.quiet > 20 && f.found >= 20, keep: 600, takes: [[
      ['sunday', 'There’s a place at the crossing called the Registry. It’s where the city keeps what people sell.', 'careful, having decided to say it'],
      ['sunday', 'We looked you up. There’s a memory in the vault with your name on it.', 'quiet'],
      ['hato', 'So you sold one! Everybody did. What was it?', 'curious, friendly'],
      ['sunday', 'I think it’s how all this started. Go and get it back.', 'very quiet'],
    ]],
  },
  {
    id: 'inside', after: ['vault'], when: (f) => f.vault && f.now('prize') !== undefined, keep: 8, takes: [[
      ['withheld', 'There you are. I kept your place.', 'a whisper, smiling'],
    ]],
  },
  {
    id: 'home', after: ['vault'], when: (f) => f.vault && f.now('win') !== undefined, keep: 120, takes: [[
      ['sunday', 'You have it. Good. Don’t open it on the street.', 'relief, held back'],
      ['withheld', 'You called them. Three weeks ago. You asked them to make you forget.', 'kind, slow, each sentence on its own'],
      ['withheld', 'You sold me, so they’d never find out what you know.', 'the kindest line of all'],
      ['dispatch', 'Dead air again. Sunday, who else is on this line?', 'slow, suspicious'],
      ['sunday', 'Nobody.', 'too quick'],
    ]],
  },

  // --- What happens every day ---
  {
    id: 'report-more', after: ['report'], urgent: true, when: (f) => f.now('report') !== undefined, again: 40, keep: 1.5, takes: [
      [['dispatch', 'Phone. Somebody’s telling on you.', 'quick']],
      [['dispatch', 'Another caller. You have about three seconds.', 'quick, exact']],
      [['dispatch', 'They’re dialing. Scared people exaggerate, so hurry.', 'quick, dry']],
      [['hato', 'Phone, phone, phone! Behind you, or, I don’t know, somewhere!', 'panicking']],
    ],
  },
  {
    id: 'cutoff', after: ['report'], when: (f) => f.now('cutoff') !== undefined, again: 60, keep: 3, takes: [
      [['dispatch', 'Line went dead. They’ll try again. They always do.', 'satisfied, flat']],
      [['dispatch', 'Call dropped. I didn’t hear a thing.', 'almost amused']],
    ],
  },
  {
    id: 'forgot', after: ['report'], when: (f) => f.now('hungup') !== undefined, again: 120, keep: 4, takes: [
      [['dispatch', 'Huh. Caller forgot why they rang. Don’t tell me how you do that.', 'baffled']],
    ],
  },
  {
    id: 'wanted-2', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 2, again: 120, keep: 5, takes: [
      [['dispatch', 'They’ve drawn in your face now. Armed squad, and a drone. Get a roof over your head.', 'fast, exact']],
      [['dispatch', 'Second call went through. Armed this time. Move.', 'clipped']],
    ],
  },
  {
    id: 'wanted-1-more', after: ['wanted-1'], urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 1, again: 90, keep: 5, takes: [
      [['dispatch', 'Call went through. Two on foot, heading for where you were. So don’t be there.', 'dry']],
      [['dispatch', 'You’re on the air. Two guards. They want to go home as much as you do.', 'weary']],
    ],
  },
  {
    id: 'wanted-3-more', after: ['wanted-3'], urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 3, again: 120, keep: 6, takes: [
      [['sunday', 'Helmets again. Public Calm. Don’t fight them where they want to fight.', 'firm']],
      [['dispatch', 'Public Calm has the channel. I can’t hear them anymore. Get small.', 'uneasy']],
    ],
  },
  {
    id: 'wanted-4', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 4, again: 150, keep: 6, takes: [
      [['dispatch', 'Gunship. Over a street full of people. Get indoors, or get under something.', 'angry at them, not at you']],
      [['hato', 'I can see it from here. It’s big. It’s really big. Get inside!', 'frightened']],
    ],
  },
  {
    id: 'wanted-5-more', after: ['wanted-5'], urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 5, again: 200, keep: 8, takes: [
      [['calm', 'Everything is being taken care of. So are you.', 'warm, empty']],
      [['calm', 'You have done nothing wrong. Please stand still.', 'warm, empty']],
    ],
  },
  {
    id: 'silence', when: (f) => f.now('silence') !== undefined, again: 120, keep: 6, takes: [
      [['dispatch', 'That squad stopped answering. That’s louder than any call. More are coming.', 'grim']],
    ],
  },
  {
    id: 'fled-more', after: ['fled'], when: (f) => f.now('cooler') !== undefined && f.level === 0, again: 60, keep: 12, takes: [
      [['dispatch', 'They’ve lost you. File’s closed.', 'content']],
      [['sunday', 'Gone. You’re getting good at this. I’m not sure I like that.', 'dry, half proud']],
      [['dispatch', 'You’re off the air. Stay off it a while.', 'easy']],
    ],
  },
  {
    id: 'back-more', after: ['back'], when: (f) => f.returned && f.safe > 2, again: 100, keep: 20, takes: [
      [['dispatch', 'And you’re back. Same street, same minute. I don’t like that clock.', 'low, to himself']],
      [['hato', 'You’re here! You’re here. Do you remember what just happened? No? Okay. Good.', 'relieved, then careful']],
      [['withheld', 'You do this every time. Get up.', 'a whisper, fond']],
    ],
  },
  {
    id: 'hurt', urgent: true, when: (f) => f.now('hurt') !== undefined && f.health < 35, again: 90, keep: 2, takes: [
      [['sunday', 'You’re bleeding. Get off the street. Now.', 'sharp']],
      [['hato', 'Go up! Up! They can’t shoot what they can’t see!', 'shouting']],
    ],
  },
  {
    id: 'clean', after: ['leap', 'report'], when: (f) => f.clean >= 4 && f.level === 0 && f.quiet > 40, again: 240, keep: 4, takes: [
      [['sunday', 'Not one head turned. That’s how you stay alive.', 'approving']],
      [['hato', 'Nobody saw! Nobody ever sees the good ones.', 'proud, a little sad']],
    ],
  },
  {
    id: 'chime-more', after: ['chime'], when: (f) => f.tune > 1.5 && f.tune < 4, again: 500, keep: 4, takes: [
      [['dispatch', 'There’s the tune. Every guard I ever knew goes soft for it. Go.', 'quiet, hurried']],
      [['hato', 'I put my fingers in my ears for this. La la la la.', 'singing over it']],
    ],
  },
  {
    id: 'kite', after: ['leap'], when: (f) => f.now('kite') !== undefined, keep: 4, takes: [[
      ['hato', 'It flies! Somebody made it fly! Oh, I love them. After it!', 'delighted'],
    ]],
  },

  // --- When nothing happens, each once ---
  {
    id: 'idle-name', after: ['first'], when: (f) => f.safe > 60 && f.quiet > 75, keep: 20, takes: [[
      ['sunday', 'You’re wondering about the name. I kept my Sundays. All of them. They offered a lot of money.', 'remembering, amused'],
    ]],
  },
  {
    id: 'idle-pigeon', after: ['leap'], when: (f) => f.safe > 60 && f.quiet > 90, keep: 20, takes: [[
      ['hato', 'Question. When you land on pigeons, do they move, or do you? Asking for a friend. The friend is a pigeon.', 'completely serious'],
    ]],
  },
  {
    id: 'idle-eleven', after: ['ten', 'wanted-1'], when: (f) => f.safe > 60 && f.quiet > 90, keep: 20, takes: [[
      ['dispatch', 'I sent cars out for people like you. Eleven times. I still know the addresses.', 'a confession, flat, no pity asked for'],
    ]],
  },
  {
    id: 'idle-roof', after: ['leap'], when: (f) => f.high > 70 && f.safe > 30 && f.quiet > 60, keep: 10, takes: [[
      ['hato', 'You can see my place from up there. I’m not telling you which one. Wave anyway.', 'fond, cheeky'],
    ]],
  },
  {
    id: 'idle-sold', after: ['idle-name'], when: (f) => f.safe > 60 && f.quiet > 120, keep: 20, takes: [[
      ['sunday', 'I did sell one thing, once. I’d tell you what it was, but that’s how it works.', 'light, and then not'],
    ]],
  },
  {
    id: 'idle-hum', after: ['missed'], when: (f) => f.safe > 60 && f.quiet > 120, keep: 20, takes: [[
      ['withheld', 'You hum when you’re frightened. You always did. Same song.', 'intimate, a smile in it'],
    ]],
  },
  {
    id: 'idle-band', after: ['wanted-1'], when: (f) => f.safe > 60 && f.quiet > 150, keep: 20, takes: [[
      ['dispatch', 'Slow night on the band. Somebody reported a cat. I miss cats.', 'deadpan'],
    ]],
  },
];

/** The name of a recording: the call, which of its takes, and which line. */
export const lineId = (call: string, take: number, line: number): string => `${call}.${take + 1}.${line + 1}`;
/** Every line there is, for whoever records them. */
export const script = (): { id: string; who: Caller; say: string; how: string }[] =>
  CALLS.flatMap((c) => c.takes.flatMap((t, i) => t.map(([who, say, how], k) => ({ id: lineId(c.id, i, k), who, say, how }))));
