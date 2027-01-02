import type { Feeling, Mind } from '../sim/mind.ts';
import { ruling } from '../sim/mind.ts';
import type { Bark } from '../sim/people.ts';

/** What people say out loud. */
export const BARKS: Record<Bark, readonly string[]> = {
  cry: ['The memory!', 'It’s awake!', 'Upstairs! Go!'],
  huh: ['Hm?', 'What was that?', 'Somebody there?'],
  there: ['There!', 'You!', 'Telepath!'],
  nobody: ['Nobody.', 'Not here.', 'Where did they go?'],
  gone: ['They’re gone.', 'Must have been the wind.', 'Back to it, then.'],
  what: ['But I saw…', 'That isn’t right.', 'Somebody is in my head.'],
  friend: ['Oh, it’s you.', 'All good?'],
  watch: ['Watch it!', 'Hey! That’s me!'],
  help: ['Help!', 'Somebody, help!'],
  run: ['No, no, no.', 'Get away from me!', 'I can’t do this.'],
  no: ['Oh no.', 'Get up. Please.'],
  sigh: ['What is it all for?', 'I miss them.'],
  know: ['Do I know you?', 'Have we met?', 'Were you calling me?'],
  hands: ['These aren’t my hands.', 'That’s me. Over there.', 'Why am I so tall?'],
  blank: ['Where was I?', 'What day is it?'],
  hush: ['Quiet now.', 'Shh.'],
  idea: ['Why did I do that?', 'Whose idea was that?', 'What was I thinking?'],
  talk: ['And then she says…', 'You didn’t hear it from me.', 'No! Really?', 'Same time tomorrow?'],
  wall: ['Was this always here?', 'Hm. A wall.'],
  beast: ['What is THAT?', 'It has too many legs!', 'Run!'],
  ring: ['I hear you.', 'There, that note.'],
  report: ['Hello? Police?', 'I need help here.', 'You won’t believe this.'],
  nothing: ['False alarm. All quiet.', 'No, it was nothing.', 'Sorry to bother you.'],
  why: ['Why did I call?', 'Sorry, who is this?'],
  miss: ['The water is right there.', 'I should call home.'],
};

/** What goes through their heads, for those who Listen. */
const IDLE: Record<Feeling, readonly string[]> = {
  calm: ['Two more hours.', 'Noodles after this.', 'Nobody looks up here.', 'Left foot, right foot.'],
  fear: ['Something is wrong today.', 'Don’t let it be me.', 'Why is it so quiet?'],
  anger: ['They never listen.', 'One word. Just one.', 'Always me on this post.'],
  grief: ['She would have liked these lights.', 'It’s been a year.'],
  longing: ['I could be on that boat.', 'Is she awake yet?'],
};
const RULED: Record<Feeling, readonly string[]> = {
  calm: ['Everything is fine.', 'It doesn’t matter.', 'Let it ring.'],
  fear: ['Run. Run.', 'It’s behind me.', 'Not like this.'],
  anger: ['I’ll break them.', 'You. It was you.', 'Enough.'],
  grief: ['What for?', 'All of it gone.', 'I can’t lift my arms.'],
  longing: ['Just to be near.', 'Take me with you.', 'I only want to look.'],
};
const WANTS: Partial<Record<Mind['wants']['do'], readonly string[]>> = {
  look: ['Was that a step?', 'I heard something.'],
  search: ['You were right here.', 'Come out.', 'Behind the stall?'],
  wish: ['I just feel like it.', 'It was my idea.', 'I should do this.'],
  meet: ['Who is that?', 'I have to see them.'],
  fight: ['Hold still.', 'Got you.', 'Keep your head down.'],
};

/** What everybody thinks of while the evening tune plays. */
export const HOME: readonly string[] = ['Mom is cooking. I can smell it.', 'We ran home when this played.', 'The light in our kitchen.', 'Grandpa hummed along.', 'Somebody is calling my name.', 'My street. My door.', 'I still know the words.', 'What was her name again?'];

/** `turn` changes now and then, so that a mind moves on to another thought. */
export function thoughtOf(m: Mind, turn: number): string {
  const rules = ruling(m);
  if (m.knows && !rules && m.wary < 0.3 && m.wants.do === 'post' && turn % 3 !== 2) return m.knows[turn % m.knows.length];
  const from = rules ? RULED[rules] : (m.wary > 0.3 && m.wants.do !== 'fight' ? ['Don’t trust your eyes.', 'It lied to me.'] : WANTS[m.wants.do] ?? IDLE[m.feels.what]);
  return from[turn % from.length];
}
