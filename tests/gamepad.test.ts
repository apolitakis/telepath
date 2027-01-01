import { describe, expect, it } from 'vitest';
import { Gamepads } from '../src/app/gamepad.ts';

describe('a controller', () => {
  it('spends the press that starts the game, and counts the next one', () => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
    const pads = new Gamepads(() => [{ id: 'pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons }]);
    const south = 0;
    const read = (value: number): string[] => {
      buttons[south] = { pressed: value > 0, value };
      pads.read(0);
      return pads.holding;
    };
    read(0);
    expect(read(1)).toEqual(['south']);
    pads.spend();
    expect(read(1)).toEqual([]);
    expect(read(0)).toEqual([]);
    expect(read(1)).toEqual(['south']);
  });
});
