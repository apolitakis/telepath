import { describe, expect, it } from 'vitest';
import { loadSettings, PRESETS, SETTINGS, settle, type SettingName } from '../src/app/settings.ts';
import { LEVELS, SWAPS } from '../tools/desktop/plan.mjs';

const level = (name: string): number => (SETTINGS.quality.levels as readonly string[]).indexOf(name);

describe('Graphics Quality', () => {
  it('starts on High, which is the game as it starts', () => {
    const settings = loadSettings();
    expect(settings.quality).toBe(level('High'));
    expect(PRESETS[level('High')]).toEqual({});
  });
  it('has a line for every level but Custom', () => {
    expect(PRESETS.length).toBe(SETTINGS.quality.levels.length - 1);
  });
  it('names only levels that an option has', () => {
    for (const preset of PRESETS) for (const [k, v] of Object.entries(preset)) {
      const { levels } = SETTINGS[k as SettingName];
      expect('min' in levels ? -1 : levels.length, k).toBeGreaterThan(v);
    }
  });
  it('is High and Ultra in what the Windows program measures', () => {
    const all = Object.keys(PRESETS[level('Ultra')]) as SettingName[];
    for (const { name, set } of LEVELS) expect(set, name).toEqual(Object.fromEntries(all.map((k) => [k, PRESETS[level(name)][k] ?? SETTINGS[k].start])));
  });
  it('has every option that the Windows program tries one by one', () => {
    for (const { name, set } of SWAPS) for (const [k, v] of Object.entries(set)) {
      const { label, levels } = SETTINGS[k as SettingName];
      expect(`${label}: ${(levels as readonly string[])[v]}`).toBe(name);
      expect(v).not.toBe(SETTINGS[k as SettingName].start);
    }
  });
  it('sets its options, and an option changed by hand makes it Custom', () => {
    const settings = loadSettings();
    settings.quality = level('Performance');
    settle(settings, 'quality');
    expect([settings.detail, settings.msaa, settings.quality]).toEqual([1, 0, level('Performance')]);
    settings.msaa = 2;
    settle(settings, 'msaa');
    expect(settings.quality).toBe(level('Custom'));
    settings.quality = level('High');
    settle(settings, 'quality');
    expect(settings).toEqual(loadSettings());
  });
  it('can be named in the address, with single options changed after it', () => {
    const settings = loadSettings({ quality: level('Low'), detail: 2 });
    expect([settings.mirrors, settings.detail, settings.quality]).toEqual([0, 2, level('Custom')]);
  });
  it('leaves the options of the other tabs alone', () => {
    const settings = loadSettings({ fov: 100, mouse: 3 });
    settings.quality = level('Lowest');
    settle(settings, 'quality');
    expect([settings.fov, settings.mouse]).toEqual([100, 3]);
  });
});
