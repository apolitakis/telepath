import type { HalfId } from '../sim/powers.ts';
import { KITS } from './kits.ts';

/** A whole way of being a telepath. One button goes through them while you play. */
export interface System {
  id: string;
  name: string;
  /** What it is, in a line. */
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
  { id: 'lucid', name: 'Lucid', line: 'Weight, bullets and time are only habits. Drop them', cost: 'It all drinks from one focus. Close calls and solid ground refill it', hands: hands('lucid') },
  { id: 'borrow', name: 'Borrow', line: 'Take something out of one mind, put it into another', cost: 'What you hold works on you', hands: hands('borrow') },
  { id: 'suggest', name: 'Suggest', line: 'Pick somebody, point at something, and they want it', cost: 'Afterwards they look where the idea came from', hands: hands('suggest') },
  { id: 'mirage', name: 'Mirage', line: 'Set down things that aren’t there', cost: 'One touch breaks it, and hurts you', hands: hands('mirage') },
  { id: 'choir', name: 'Choir', line: 'Gather a crowd, and lead it with one hand', cost: 'What hurts them hurts you', hands: hands('choir') },
  { id: 'mix', name: 'Mixed hands', line: 'Any half from the stands in either hand', cost: 'Each half has its own price', hands: hands('throw') },
];
