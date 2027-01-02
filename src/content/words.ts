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

/** Agents hardly speak, and never loudly. What is missing here they keep to themselves. */
export const AGENT_BARKS: Partial<Record<Bark, readonly string[]>> = {
  there: ['There you are.', 'I heard you.', 'Please stop that.'],
  nobody: ['You went quiet. Good.', 'I can wait.'],
  gone: ['They’ll use it again.', 'They always use it again.'],
  watch: ['Out of the way, please.'],
  sigh: ['Oh. It’s so loud.', 'I had forgotten.'],
  miss: ['There was a yellow door.', 'I know the way from here.'],
};
/** And what an agent thinks, before and after the glasses come off. */
const HELD: readonly string[] = ['Still. Hold still.', 'Nothing moves. Nothing moves.', 'Breathe in for four.', 'I came here on my own. I did.', 'They don’t know how loud they are.', 'It was green. What was green?'];
const FREED: readonly string[] = ['The signs! Look at the signs!', 'I used to dance.', 'Is that what my hands look like?', 'Somebody is still waiting for me. Maybe.'];
/** `turn` changes now and then, as in `thoughtOf`. */
export const agentThought = (free: boolean, turn: number): string => (free ? FREED[turn % FREED.length] : HELD[turn % HELD.length]);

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

/** What people think at home and at work, by what they are doing: see `CLIPS` in src/render/rooms/plan.ts. Each with the emotion that colors it. */
export const INDOORS: Record<string, readonly [Feeling, readonly string[]]> = {
  type: ['anger', ['Per my last email.', 'Who changed this cell?', 'Saved. Did I save?', 'Nobody will read page nine.', 'Almost done. Almost.', 'It was due yesterday.']],
  think: ['longing', ['I could open a bakery.', 'What was the question?', 'If I quit in spring…', 'Is this what I do now?', 'Seven more years of this.']],
  call: ['calm', ['Just say yes.', 'She’s going to ask about the rent.', 'Mm-hm. Mm-hm.', 'I already told them that.', 'Hang up first. No, you.']],
  talk: ['calm', ['They aren’t listening.', 'Say it slower.', 'Good point. My point.', 'Don’t mention the budget.']],
  present: ['fear', ['Next slide. Please work.', 'Why is the director smiling?', 'Breathe. Three more slides.', 'I forgot the number.']],
  // On a building site: whoever sits in the crane, and whoever welds on the top floor.
  sit: ['longing', ['Up. Down. Nobody knows where they want it.', 'A hundred meters up and no toilet.', 'Left a bit. No, my left.', 'I can see my house. The lights are off.', 'Nobody ever waves at the crane.', 'It got heavier. How did it get heavier?']],
  wash: ['calm', ['Don’t look at the light.', 'Two more, then soup.', 'This one holds. This one has to hold.', 'Who builds thirty floors with four people?', 'Somebody will live right here.']],
  window: ['longing', ['It looks warmer over there.', 'That light is always on.', 'I should call my sister.', 'So many windows.', 'I used to know that street.']],
  waves: ['calm', ['Somebody is out there. Flying!', 'Nobody will believe this.', 'Hello! Hello up there!', 'Is it always this high up?']],
  scroll: ['longing', ['One more, then bed.', 'They’re in Kyoto again.', 'Seen at 9:14. No answer.', 'Why am I still awake?', 'I had that haircut.']],
  watch: ['calm', ['It was the brother. It’s always the brother.', 'I’ve seen this one.', 'The remote is right there.', 'Who still lives like that?', 'Just until the break.']],
  plays: ['anger', ['Jump. JUMP.', 'That hit me? That?', 'Last try.', 'One more level.', 'I can beat this.']],
  cook: ['calm', ['More ginger.', 'It needs five minutes.', 'Grandma never measured.', 'Is that burning?', 'Enough for two. Habit.']],
  eat: ['calm', ['Still hot.', 'Better than the place downstairs.', 'I eat too fast.', 'Save some for tomorrow.']],
  kneel: ['calm', ['The tea is right today.', 'My foot is asleep.', 'It’s quiet up here.', 'Ask about the letter.']],
  naps: ['calm', ['Stairs. Too many stairs.', 'I can fly. Of course I can.', 'The sea is in the kitchen.', 'Late for the exam again.']],
  dance: ['longing', ['Nobody can see me.', 'This song! This song!', 'I’m really good at this.', 'The neighbors can knock.']],
  paces: ['fear', ['Pick up. Pick up.', 'Just tell them the truth.', 'What if they say no?', 'I said that too loud.']],
};
