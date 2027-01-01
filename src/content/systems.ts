import type { HalfId } from '../sim/powers.ts';
import { KITS } from './kits.ts';

/** A whole way of being a telepath. One button goes through them while you play. */
export interface System {
  id: string;
  name: string;
  /** What it does, in a line. Wording: `docs/WRITING.md`. */
  line: string;
  /** What it costs. */
  cost: string;
  hands: readonly [HalfId, HalfId];
}

const hands = (id: string): readonly [HalfId, HalfId] => {
  const { left, right } = KITS.find((k) => k.id === id)!;
  return [left, right];
};

export const SYSTEMS: readonly System[] = [
  { id: 'lucid', name: 'Lucid', line: 'Leap, fly, slow time and stop bullets', cost: 'Every power drains Focus. Solid ground and near misses refill it', hands: hands('lucid') },
  { id: 'vivid', name: 'Vivid', line: 'Blast or drench targets with color, and leap and fly', cost: 'Every power drains Focus. Solid ground and near misses refill it', hands: hands('vivid') },
  { id: 'borrow', name: 'Borrow', line: 'Take something from one mind and give it to another', cost: 'Whatever you carry also affects you', hands: hands('borrow') },
  { id: 'suggest', name: 'Suggest', line: 'Select a target, aim, and they carry out a command', cost: 'Afterward they look for where the idea came from', hands: hands('suggest') },
  { id: 'mirage', name: 'Mirage', line: 'Place illusions that others believe are real', cost: 'A touch breaks an illusion and damages you', hands: hands('mirage') },
  { id: 'choir', name: 'Choir', line: 'Gather followers and command them as a group', cost: 'You share the damage your followers take', hands: hands('choir') },
  { id: 'mix', name: 'Custom', line: 'Equip any two powers from the stands', cost: 'Each power keeps its own cost', hands: hands('throw') },
];
