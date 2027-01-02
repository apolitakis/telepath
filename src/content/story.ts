import type { Happening } from '../sim/world.ts';

/**
 * The people who call you. Who they are, what they hide and where it goes: docs/STORY.md.
 * What they say is fiction and keeps its own voice. What to press is the business of prompts and tutorials, so nobody here names a button.
 */
export const CALLERS = {
  mako: { name: 'Mako', ja: '真' },
  hale: { name: 'Hale', ja: '平穏庁' },
  hato: { name: 'Hato', ja: '鳩' },
  iris: { name: 'Iris', ja: '虹彩' },
  // Somebody the phone doesn't know.
  unknown: { name: 'Unknown', ja: '非通知' },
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
  /** The marker of a time trial is this close, in meters. */
  course: number;
  /** In The Vault: how far your drawer is, in meters, and whether you stand in the hall. */
  drawer: number;
  hall: boolean;
  /** An agent was knocked out in this tick. */
  beat: boolean;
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
  /** Said to your face, so nothing rings first. */
  quick?: boolean;
  /** Calls that it makes pointless. They count as heard. */
  ends?: readonly string[];
  /** Seconds it is worth saying after its moment has passed. */
  keep?: number;
  /** One of these, never the same twice in a row. */
  takes: readonly (readonly Line[])[];
}

/** Only the game itself can bring these: `story.cue(id)`. */
const CUED = (): boolean => false;

/** In order of importance: of two that want to speak the upper one does, and an urgent one cuts in on what stands below it. */
export const CALLS: readonly Call[] = [
  // --- The opening, in the apartment. Public Calm is at the door ---
  {
    id: 'hale-door', urgent: true, when: CUED, keep: 60, takes: [[
      ['hale', 'Good evening. My name is Hale. I’m with the Office of Public Calm.', 'through a loudspeaker and a door, unhurried'],
      ['hale', 'Your neighbors heard a bang and saw colors. You’re hurt. You’re not in trouble.', 'kind, and meaning it'],
      ['hale', 'Lie still. We’ll get the door.', 'as to a patient'],
    ]],
  },
  {
    id: 'hale-breach', after: ['hale-door'], urgent: true, when: CUED, keep: 20, takes: [[
      ['hale', 'Nobody runs and nobody shoots. That goes for my side first.', 'firm, to the guards'],
    ]],
  },
  {
    id: 'hale-sparks', after: ['hale-door'], urgent: true, when: CUED, keep: 20, takes: [[
      ['hale', 'Everybody back! They don’t know they’re doing it.', 'the only time Hale is loud'],
      ['hale', 'You felt that, didn’t you? I can tell you what it is. Just stay.', 'at once calm again'],
    ]],
  },
  {
    id: 'hale-edge', after: ['hale-door'], urgent: true, when: CUED, keep: 8, takes: [[
      ['hale', 'That’s a long way down. Please.', 'quiet, honestly afraid for you'],
    ]],
  },
  {
    id: 'hale-gone', ends: ['hale-door', 'hale-breach', 'hale-sparks', 'hale-edge'], urgent: true, when: CUED, keep: 20, takes: [[
      ['hale', 'Let them go. Somebody did this to that room, and it wasn’t us.', 'thinking aloud, not meant for you'],
    ]],
  },

  // --- The Vault ---
  {
    id: 'drawer', ends: ['tower'], urgent: true, when: (f) => f.drawer < 2.6, keep: 20, takes: [[
      ['unknown', 'You can’t tell them. You can’t just tell everyone.', 'Mako’s voice, from that night, begging'],
      ['hale', 'We swept that up from your floor. It’s yours. I never wanted to keep it.', 'over the speakers in the tower, sorry'],
    ]],
  },
  {
    id: 'hall', urgent: true, when: (f) => f.hall && f.level === 0, keep: 8, takes: [[
      ['hale', 'You came in by the front door. Thank you.', 'over the speakers in the hall, surprised and glad'],
      ['hale', 'There’s a bed down the corridor with your name on it. Nobody will make you take it.', 'an offer, and no more than that'],
    ]],
  },
  {
    id: 'dead-line', after: ['hello', 'drawer'], when: (f) => f.drawer > 60 && f.safe > 5, keep: 600, takes: [[
      ['mako', 'There you are. Your line went dead. I don’t like it when it goes dead.', 'worried, and not for you'],
      ['mako', 'Did you find anything in there? Anything you want to tell me?', 'much too light'],
    ]],
  },

  // --- The end of act one. src/app/duel.ts brings all of it but the first ---
  {
    id: 'meet', after: ['plan', 'dead-line'], when: (f) => f.safe > 20 && f.quiet > 45, keep: 600, takes: [[
      ['mako', 'I found them. The one who did this to you.', 'flat, no joke in it'],
      ['mako', 'Come to the roof where we used to sit. I’ll send you the way. Just you.', 'gentle'],
    ]],
  },
  {
    id: 'warning', after: ['meet'], urgent: true, when: CUED, keep: 60, takes: [[
      ['iris', 'Finally. Don’t hang up. I’m Iris. I run Afterglow, and I taught you.', 'older, out of breath, no time'],
      ['iris', 'We were told you were dead. Mako told us. Mako cried.', 'the anger is under it'],
      ['iris', 'Where are you? No. No, get off that roof!', 'too late'],
    ]],
  },
  {
    id: 'reveal', after: ['meet'], urgent: true, when: CUED, keep: 60, takes: [[
      ['mako', 'You really don’t remember. I kept hoping you would. It’d be easier.', 'tired, almost tender'],
      ['mako', 'Do you know what the sparks are? Other worlds. They leak in around us. You worked that out.', 'still proud of you'],
      ['mako', 'And anybody could learn it, you said. Anybody! You had it all written down. You were so happy.', 'breaking'],
      ['mako', 'So what would that make us? Nobody. I asked you to wait. I only wanted you to wait.', 'pleading with someone who isn’t there anymore'],
      ['mako', 'I’m sorry about the kitchen. I won’t miss this time.', 'quiet'],
    ]],
  },
  // Short, since somebody is trying to kill you. In the first world they are true, and in the third they aren't.
  { id: 'duel-strike', after: ['meet'], quick: true, urgent: true, again: 3, when: CUED, keep: 0.3, takes: [[['mako', 'Straight at you.', 'by habit, a teacher']], [['mako', 'Fist. Step aside.', 'by habit']]] },
  { id: 'duel-burst', after: ['meet'], quick: true, urgent: true, again: 3, when: CUED, keep: 0.3, takes: [[['mako', 'Burst. Back off.', 'by habit, a teacher']], [['mako', 'Too close!', 'by habit']]] },
  { id: 'duel-pour', after: ['meet'], quick: true, urgent: true, again: 3, when: CUED, keep: 0.3, takes: [[['mako', 'Stream. Keep moving.', 'by habit, a teacher']], [['mako', 'Don’t stop now. Run.', 'by habit']]] },
  { id: 'duel-slam', after: ['meet'], quick: true, urgent: true, again: 3, when: CUED, keep: 0.3, takes: [[['mako', 'Above you. Jump!', 'by habit, a teacher']], [['mako', 'Look up.', 'by habit']]] },
  { id: 'duel-2', after: ['meet'], quick: true, urgent: true, again: 1, when: CUED, keep: 3, takes: [[
    ['mako', 'I died just now. So I took the next world over, same as you do.', 'catching breath, almost proud'],
    ['mako', 'You made tea that night. You were still talking when I did it.', 'flat'],
  ]] },
  { id: 'duel-3', after: ['meet'], quick: true, urgent: true, again: 1, when: CUED, keep: 3, takes: [[
    ['mako', 'I keep telling you what’s coming. Did you notice? I can’t stop helping you.', 'laughing at it, badly'],
    ['mako', 'Well. I can now.', 'cold'],
  ]] },
  { id: 'duel-spent', after: ['meet'], quick: true, urgent: true, again: 25, when: CUED, keep: 1, takes: [[['mako', 'Wait. Just... give me a second.', 'out of breath, forgetting who you are to each other']], [['mako', 'You never used to last this long.', 'out of breath']], [['mako', 'I’m empty. Don’t. Please.', 'honest']]] },
  { id: 'duel-clash', after: ['meet'], quick: true, urgent: true, again: 30, when: CUED, keep: 1, takes: [[['mako', 'That one was mine! I showed you that!', 'outraged, delighted']], [['mako', 'You do remember.', 'hopeful for one second']]] },
  { id: 'duel-fell', after: ['meet'], quick: true, urgent: true, again: 12, when: CUED, keep: 1, takes: [[['mako', 'I saw you hit the street. And there you are.', 'shaken']], [['mako', 'That’s a hundred and sixty meters. How many of you are left?', 'bitter']]] },
  { id: 'duel-again', after: ['meet'], quick: true, urgent: true, again: 1, when: CUED, keep: 3, takes: [[['mako', 'You came back. You always come back.', 'tired']], [['mako', 'Stay down this time. I’m begging you.', 'meaning it']], [['mako', 'There’s one where I win. We’ll find it.', 'to themself']]] },
  {
    id: 'beaten', after: ['reveal'], quick: true, urgent: true, when: CUED, keep: 60, takes: [[
      ['mako', 'All right. All right! That was the last one I could reach.', 'hands up, hardly standing'],
      ['mako', 'When I told them you were dead, I cried. I wasn’t pretending.', 'needing you to know'],
      ['mako', 'So tell everyone. And when they can all do it, come and find me. Tell me you’re still special.', 'not as an insult'],
      ['mako', 'Don’t catch me.', 'gently, stepping back over the edge'],
    ]],
  },
  {
    id: 'after', after: ['reveal'], when: CUED, keep: 600, takes: [[
      ['iris', 'Are you in one piece? Then sit down. I mean it, sit.', 'rough, kind'],
      ['iris', 'There are things you knew that nobody else does. We’ll have to find them again. Together.', 'beginning over'],
    ]],
  },

  // --- Act one, each once ---
  {
    id: 'hello', when: (f) => f.time > 3, keep: 600, takes: [[
      ['mako', 'You picked up.', 'stunned, and hiding it a moment too late'],
      ['mako', 'It’s Mako. Say something. You don’t know who this is, do you?', 'testing'],
      ['mako', 'What about last night? Who was with you? Anything at all?', 'very careful'],
      ['mako', 'Nothing. Okay. That’s okay. I’m your oldest friend. I’ll get you through this.', 'relief, which sounds like love'],
    ]],
  },
  {
    id: 'hue', after: ['hello'], when: (f) => f.now('leap') !== undefined || f.now('soar') !== undefined || f.now('burst') !== undefined, keep: 20, takes: [[
      ['mako', 'There it is. Hue. Some people are born with it, and nobody knows why.', 'fond'],
      ['mako', 'You used to cross half the city in one jump. Don’t worry. It’ll come back.', 'the last words slower than the rest'],
    ]],
  },
  {
    // The moment you are knocked out. The picture breaks up around it, and it is cut off with everything else.
    id: 'lost', urgent: true, when: (f) => f.now('out') !== undefined, again: 20, keep: 1, takes: [
      [['mako', 'Hey. Hey! Are you still there?', 'hard to say whether it is fear or hope']],
      [['mako', 'You’re breaking up. I’m losing you.', 'quiet']],
      [['hato', 'No, no, no. Get up! Get up!', 'close to tears']],
    ],
  },
  {
    id: 'wanted-5', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 5, keep: 10, takes: [[
      ['hale', 'This is Hale. I asked for a doctor, and they sent a tank. I’m sorry. Please lie down.', 'ashamed of it'],
      ['mako', 'A tank? No. I never thought they’d send a tank.', 'caught off guard'],
    ]],
  },
  {
    id: 'wanted-3', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level >= 3, keep: 10, takes: [[
      ['mako', 'Helmets. That’s not the police anymore. That’s Public Calm.', 'low'],
      ['hale', 'Hale again. Those helmets are there so nobody gets hurt. That includes you.', 'through every speaker in the street'],
      ['mako', 'Don’t listen. Whoever goes with Hale stays with Hale.', 'quick'],
    ]],
  },
  {
    id: 'wanted-1', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 1, keep: 6, takes: [[
      ['mako', 'That’s two guards. They only know what somebody told them.', 'dry, sure of it'],
      ['mako', 'So get out of sight and let them forget. I’m listening to their radio.', 'busy'],
    ]],
  },
  {
    id: 'report', urgent: true, when: (f) => f.now('report') !== undefined, keep: 2, takes: [[
      ['mako', 'Somebody’s phoning. It’s the law here: see hue, cry out.', 'fast'],
      ['mako', 'Stop that call and nobody comes. You taught me that.', 'a small laugh'],
    ]],
  },
  {
    id: 'fled', after: ['hello'], when: (f) => f.now('cooler') !== undefined && f.level === 0, keep: 15, takes: [[
      ['mako', 'They’ve lost you. See? Stick with me.', 'warm'],
      ['mako', 'No witness, no call. That’s all there is to hiding.', 'teaching'],
    ]],
  },
  // --- Agents, from the third threat on ---
  {
    id: 'agent', after: ['hello'], urgent: true, when: (f) => f.now('arrives') !== undefined, keep: 12, takes: [[
      ['mako', 'No helmet. No gun. Get out of sight, now.', 'suddenly not playing anymore'],
      ['hale', 'A colleague of mine. They knocked on our door themselves. Ask them why.', 'cutting in on the line, gentle'],
    ]],
  },
  {
    id: 'agent-beaten', after: ['agent'], when: (f) => f.beat, keep: 25, takes: [[
      ['mako', 'You put one down. Nobody puts one down.', 'impressed, and not glad about it'],
      ['hale', 'They’ll wake up with us. They always do. So could you.', 'an offer, not a threat'],
    ]],
  },
  {
    id: 'agent-freed', after: ['agent'], when: (f) => f.now('freed') !== undefined, keep: 40, takes: [[
      ['hale', 'They took their glasses off and walked. In four years nobody has walked.', 'shaken, and honest about it'],
      ['mako', 'You gave them their color back. Don’t tell anyone you can do that. Promise me.', 'low and quick, afraid'],
    ]],
  },
  {
    id: 'hale-knock', after: ['fled', 'hue'], when: (f) => f.safe > 15 && f.quiet > 20, keep: 300, takes: [[
      ['hale', 'It’s Hale. I won’t keep you. Somebody blew a hole in your home last night.', 'on the phone now, close and polite'],
      ['hale', 'It wasn’t us. We knock.', 'plain'],
    ]],
  },
  {
    id: 'back', after: ['lost'], when: (f) => f.returned && f.safe > 2, keep: 60, takes: [[
      ['mako', 'You’re up. You’re... up. That’s good. That’s great.', 'not great at all'],
      ['hato', 'I saw you go down! And then I didn’t. Like somebody changed the channel.', 'shaken, whispering'],
    ]],
  },
  {
    id: 'hato', after: ['hello'], when: (f) => f.grows && f.found === 0 && f.near < 30 && f.safe > 5 && f.quiet > 6, keep: 6, takes: [[
      ['hato', 'Hey! You with the sparks! Don’t walk past that!', 'from a roof, delighted'],
      ['hato', 'See the thread of light? That’s a Keepsake. There’s hue in it. Go on, take it.', 'coaxing'],
      ['mako', 'Who is this? How did you get this number?', 'sharp'],
      ['hato', 'I’m Hato. I fix the antennas. I’ve got everybody’s number.', 'proud'],
    ]],
  },
  {
    id: 'first', after: ['hello'], when: (f) => f.grows && f.found >= 1 && f.now('keepsake') !== undefined, keep: 40, takes: [[
      ['hato', 'Feel that? You’re a bit stronger now. And there are more than a thousand of them!', 'thrilled'],
      ['hato', 'Nobody sells them. Nobody made them, either. They turn up, like they fell in from somewhere.', 'wondering, and not getting further'],
    ]],
  },
  {
    id: 'course', after: ['hello'], when: (f) => f.course < 22 && f.level === 0 && f.quiet > 8, keep: 6, takes: [[
      ['hato', 'Ooh, that marker’s one of mine! I race my pigeons from there.', 'eager'],
      ['hato', 'Beat my best bird and I’ll tell everyone. Well. I’ll tell the birds.', 'grinning'],
    ]],
  },
  {
    id: 'ten', after: ['first', 'hue'], when: (f) => f.grows && f.found > 10 && f.safe > 8, keep: 120, takes: [[
      ['mako', 'You’re getting it back faster than I’d like. Than I’d thought. Faster than I’d thought.', 'a slip, mended too quickly'],
    ]],
  },
  {
    id: 'fly', after: ['hue'], when: (f) => f.grows && f.flies && f.now('soar') !== undefined, keep: 20, takes: [[
      ['hato', 'You’re flying. You’re flying! No wings or anything!', 'whisper that turns into a shout'],
      ['mako', 'You couldn’t do that before.', 'flat, and then nothing'],
    ]],
  },
  {
    id: 'chime', after: ['hello'], when: (f) => f.tune > 1.5 && f.tune < 4, keep: 4, takes: [[
      ['mako', 'Hear that? Public Calm plays it every evening, and the whole street goes soft.', 'low, disliking it'],
      ['mako', 'The guards too. So use it.', 'practical'],
    ]],
  },
  {
    id: 'unknown', after: ['hale-knock', 'first'], when: (f) => f.safe > 20 && f.quiet > 25 && (f.found >= 12 || f.learned > 0 || f.fled >= 2), keep: 300, takes: [[
      ['unknown', 'Hello? Who’s using this line? The person it belongs to is—', 'an older voice, suspicious, and cut off'],
      ['mako', 'Who was that? What did they say?', 'too fast'],
      ['mako', 'If anybody calls and it isn’t me, hang up. Promise me.', 'soft again'],
    ]],
  },
  {
    id: 'plan', after: ['unknown', 'ten', 'fled'], when: (f) => f.safe > 20 && f.quiet > 20 && f.found >= 20, keep: 600, takes: [[
      ['mako', 'I’ve been asking around about last night. It was one of us. Somebody you trusted.', 'every word of it true'],
      ['mako', 'Get strong. When you’re ready, I’ll take you to them myself.', 'a promise'],
    ]],
  },
  {
    id: 'tower', after: ['unknown'], when: (f) => f.safe > 20 && f.quiet > 45 && f.found >= 12, keep: 300, takes: [[
      ['hato', 'Do you know the tower in the Old Battery? No windows. Not one! No pigeon will sit on it.', 'telling a ghost story'],
      ['hato', 'Public Calm carries little boxes in, and they glow. One went in the morning after your bang. Pink!', 'lower, and closer'],
      ['mako', 'Stay out of there. I mean it. There’s nothing in it for you.', 'too firm'],
    ]],
  },

  // --- What happens every day ---
  {
    id: 'report-more', after: ['report'], urgent: true, when: (f) => f.now('report') !== undefined, again: 40, keep: 1.5, takes: [
      [['mako', 'Phone. Somebody’s telling on you.', 'quick']],
      [['mako', 'Another caller. You have about three seconds.', 'quick, exact']],
      [['mako', 'They’re dialing. Scared people exaggerate, so hurry.', 'quick, dry']],
      [['hato', 'Phone, phone, phone! Behind you! Or, I don’t know, somewhere!', 'panicking']],
    ],
  },
  {
    id: 'cutoff', after: ['report'], when: (f) => f.now('cutoff') !== undefined, again: 60, keep: 3, takes: [
      [['mako', 'Line went dead. They’ll try again. They always do.', 'satisfied']],
      [['mako', 'Call dropped. I didn’t hear a thing.', 'amused']],
    ],
  },
  {
    id: 'forgot', after: ['report'], when: (f) => f.now('hungup') !== undefined, again: 120, keep: 4, takes: [
      [['mako', 'Huh. The caller forgot why they rang. You never showed me that one.', 'interested']],
    ],
  },
  {
    id: 'wanted-2', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 2, again: 120, keep: 5, takes: [
      [['mako', 'They know your face now. Armed squad, and a drone. Get a roof over your head.', 'fast, exact']],
      [['mako', 'Another call went through. Armed this time. Move.', 'clipped']],
    ],
  },
  {
    id: 'wanted-1-more', after: ['wanted-1'], urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 1, again: 90, keep: 5, takes: [
      [['mako', 'Two on foot, heading for where you were. So don’t be there.', 'dry']],
      [['mako', 'You’re on the radio again. Two guards. They’d rather be at home.', 'weary']],
    ],
  },
  {
    id: 'wanted-3-more', after: ['wanted-3'], urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 3, again: 120, keep: 6, takes: [
      [['mako', 'Helmets again. Don’t fight them where they want to fight.', 'firm']],
      [['hale', 'It’s Hale. I’ve told them not to hurt you. Please make that easy for them.', 'asking']],
    ],
  },
  {
    id: 'wanted-4', urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 4, again: 150, keep: 6, takes: [
      [['mako', 'Gunship. Over a street full of people. Get indoors, or under something.', 'angry at them, not at you']],
      [['hato', 'I can see it from here. It’s big. It’s really big. Get inside!', 'frightened']],
    ],
  },
  {
    id: 'wanted-5-more', after: ['wanted-5'], urgent: true, when: (f) => f.now('wanted') !== undefined && f.level === 5, again: 200, keep: 8, takes: [
      [['hale', 'I can stop this. All of it. You only have to sit down.', 'tired, sincere']],
      [['mako', 'The tank’s back. You do know how to hide, right? We talked about hiding.', 'nervous joke']],
    ],
  },
  {
    id: 'silence', when: (f) => f.now('silence') !== undefined, again: 120, keep: 6, takes: [
      [['mako', 'That squad stopped answering. That’s louder than any call. More are coming.', 'grim']],
    ],
  },
  {
    id: 'fled-more', after: ['fled'], when: (f) => f.now('cooler') !== undefined && f.level === 0, again: 60, keep: 12, takes: [
      [['mako', 'They’ve lost you. I’m impressed. Again.', 'a little less pleased each time']],
      [['mako', 'You’re off the radio. Stay off it a while.', 'easy']],
      [['hato', 'They walked right past you! I nearly fell off my roof.', 'laughing']],
    ],
  },
  {
    id: 'back-more', after: ['back'], when: (f) => f.returned && f.safe > 2, again: 100, keep: 20, takes: [
      [['mako', 'Again. How do you keep doing that?', 'it is a real question']],
      [['hato', 'There were two of you for a second. Don’t do that. It’s creepy.', 'whispering']],
      [['hale', 'My people wrote down that you died. Now the page is blank. I’d like to talk about that.', 'very quietly, on the phone']],
    ],
  },
  {
    id: 'hurt', urgent: true, when: (f) => f.now('hurt') !== undefined && f.health < 35, again: 90, keep: 2, takes: [
      [['mako', 'You’re bleeding. Get off the street.', 'sharp']],
      [['hato', 'Go up! Up! They can’t shoot what they can’t see!', 'shouting']],
    ],
  },
  {
    id: 'clean', after: ['hue', 'report'], when: (f) => f.clean >= 4 && f.level === 0 && f.quiet > 40, again: 240, keep: 4, takes: [
      [['mako', 'Not one head turned. That’s how you stay alive.', 'approving']],
      [['hato', 'Nobody saw! Except me. I see everything.', 'proud']],
    ],
  },
  {
    id: 'chime-more', after: ['chime'], when: (f) => f.tune > 1.5 && f.tune < 4, again: 500, keep: 4, takes: [
      [['mako', 'There’s the tune. Every guard in the city goes soft for it. Go.', 'quiet, hurried']],
      [['hato', 'I put my fingers in my ears for this. La la la la.', 'singing over it']],
    ],
  },
  {
    id: 'kite', after: ['first'], when: (f) => f.now('kite') !== undefined, keep: 4, takes: [[
      ['hato', 'That one flies! Oh, I love those. After it!', 'delighted'],
    ]],
  },

  // --- When nothing happens, each once ---
  {
    id: 'idle-noodles', after: ['hue'], when: (f) => f.safe > 60 && f.quiet > 75, keep: 20, takes: [[
      ['mako', 'There’s a noodle place under the tracks. You always paid. I’m telling you now because you can’t check.', 'teasing, and it is the truth'],
    ]],
  },
  {
    id: 'idle-afterglow', after: ['idle-noodles'], when: (f) => f.safe > 60 && f.quiet > 90, keep: 20, takes: [[
      ['mako', 'There are more of us. Afterglow. People who’d rather hide than be studied.', 'proud'],
      ['mako', 'I told them you need rest. So don’t expect any calls.', 'casual'],
    ]],
  },
  {
    id: 'idle-kitchen', after: ['idle-afterglow', 'hale-knock'], when: (f) => f.safe > 60 && f.quiet > 120, keep: 20, takes: [[
      ['mako', 'I keep thinking of your kitchen. That blue, all over the tiles.', 'far away'],
      ['mako', 'You told me about it. On the phone. Earlier.', 'you did not'],
    ]],
  },
  {
    id: 'idle-eleven', after: ['hale-knock', 'wanted-3'], when: (f) => f.safe > 60 && f.quiet > 90, keep: 20, takes: [[
      ['hale', 'Hale. I have a house with eleven people like you in it. All eleven are alive.', 'even'],
      ['hale', 'Ask your friend how many of theirs are.', 'not unkind'],
    ]],
  },
  {
    id: 'idle-sorry', after: ['idle-kitchen', 'ten'], when: (f) => f.safe > 60 && f.quiet > 150, keep: 20, takes: [[
      ['mako', 'If I ever did something stupid, you’d want to hear it from me, right?', 'after a long pause'],
      ['mako', 'Never mind. Long day.', 'gone again'],
    ]],
  },
  {
    id: 'idle-pigeon', after: ['first'], when: (f) => f.safe > 60 && f.quiet > 90, keep: 20, takes: [[
      ['hato', 'Question. When you land on pigeons, do they move, or do you? Asking for a friend. The friend is a pigeon.', 'completely serious'],
    ]],
  },
  {
    id: 'idle-roof', after: ['first'], when: (f) => f.high > 70 && f.safe > 30 && f.quiet > 60, keep: 10, takes: [[
      ['hato', 'You can see my place from up there. I’m not telling you which one. Wave anyway.', 'fond, cheeky'],
    ]],
  },
];

/** The name of a recording: the call, which of its takes, and which line. */
export const lineId = (call: string, take: number, line: number): string => `${call}.${take + 1}.${line + 1}`;
/** Every line there is, for whoever records them. */
export const script = (): { id: string; who: Caller; say: string; how: string }[] =>
  CALLS.flatMap((c) => c.takes.flatMap((t, i) => t.map(([who, say, how], k) => ({ id: lineId(c.id, i, k), who, say, how }))));
