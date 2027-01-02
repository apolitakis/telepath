import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Controls } from '../src/app/controls.ts';
import { Gamepads, type PadLike } from '../src/app/gamepad.ts';
import { loadSettings } from '../src/app/settings.ts';
import { BUTTON } from '../src/sim/input.ts';
import { PAD, type PadButton } from '../src/ui/prompts.ts';

/** A controller that isn't there. */
function pretend(index = 0, mapping = 'standard'): PadLike & { axes: number[]; down(...names: PadButton[]): void } {
  const buttons = PAD.map(() => ({ pressed: false, value: 0 }));
  return {
    index, mapping, id: 'pretend', connected: true, axes: [0, 0, 0, 0], buttons,
    down: (...names) => PAD.forEach((name, i) => Object.assign(buttons[i], { pressed: names.includes(name), value: Number(names.includes(name)) })),
  };
}

describe('two controllers', () => {
  it('hears a press once when a driver shows one controller twice', () => {
    const [a, b] = [pretend(0), pretend(1)];
    const pads = new Gamepads(() => [a, b]);
    pads.read(0);
    a.down('down');
    b.down('down');
    pads.read(10);
    expect(pads.pressed).toEqual(['down']);
  });
  it('hears each of two people', () => {
    const [a, b] = [pretend(0), pretend(1)];
    const pads = new Gamepads(() => [a, b]);
    pads.read(0);
    a.down('south');
    pads.read(10);
    b.down('south');
    pads.read(500);
    expect(pads.pressed).toEqual(['south']);
  });
  it('says why there is none', () => {
    expect([() => [], () => [pretend(0, '')], () => [pretend()]].map((list) => {
      const pads = new Gamepads(list);
      pads.read(0);
      return pads.state;
    })).toEqual(['none', 'unknown', 'ready']);
    const pads = new Gamepads(() => { throw new Error('not in this frame'); });
    pads.read(0);
    expect(pads.state).toBe('blocked');
  });
});

describe('thumbs', () => {
  let pad = pretend();
  let controls: Controls;
  let now = 0;
  const frame = (ms = 16): number => {
    controls.look(now += ms, ms / 1000);
    return controls.read().buttons;
  };
  beforeEach(() => {
    pad = pretend();
    vi.stubGlobal('navigator', { getGamepads: () => [pad] });
    vi.stubGlobal('localStorage', undefined);
    controls = new Controls(new EventTarget() as Window, loadSettings());
    controls.active = true;
    frame();
  });

  it('tap to stay crouched, and tap again to stand', () => {
    pad.down('r3');
    expect(frame() & BUTTON.crouch).toBeTruthy();
    pad.down();
    frame();
    expect(frame(1000) & BUTTON.crouch).toBeTruthy();
    pad.down('r3');
    frame();
    pad.down();
    expect(frame() & BUTTON.crouch).toBe(0);
  });
  it('hold to crouch for as long as that', () => {
    pad.down('r3');
    frame();
    expect(frame(600) & BUTTON.crouch).toBeTruthy();
    pad.down();
    expect(frame() & BUTTON.crouch).toBe(0);
  });
  it('never stay crouched in the air, where it means down', () => {
    controls.grounded = false;
    pad.down('r3');
    frame();
    pad.down();
    expect(frame() & BUTTON.crouch).toBe(0);
  });
  it('tap for the map, and hold the same button for the camera', () => {
    const heard: string[] = [];
    controls.onTool = (tool) => heard.push(tool);
    pad.down('view');
    frame();
    pad.down();
    frame();
    expect(heard).toEqual(['map']);
    pad.down('view');
    frame();
    frame(400);
    pad.down();
    frame();
    expect(heard).toEqual(['map', 'camera']);
  });
  it('point at a gun, and look back to where they looked', () => {
    pad.axes = [0, 0, 1, 0];
    frame();
    pad.axes = [0, 0, 0, 0];
    const { yaw } = controls;
    controls.shelves = { yaw, pitch: 0 };
    pad.axes = [0, 0, 0.9, 0.9];
    for (let i = 0; i < 40; i++) frame();
    expect(controls.yaw - yaw).toBeCloseTo(-0.28, 1);
    pad.axes = [0, 0, 0, 0];
    for (let i = 0; i < 40; i++) frame();
    expect(controls.yaw - yaw).toBeCloseTo(-0.28, 1);
    controls.shelves = null;
    for (let i = 0; i < 60; i++) frame();
    expect(controls.yaw).toBeCloseTo(yaw, 2);
  });
});
