import { Color, Mesh, PlaneGeometry, Vector3, type Scene, type WebGLRenderer } from 'three';
import { CORNER } from '../../corner.ts';
import { growScreen, growSigns, type Sign } from './boards.ts';
import { panel } from './glass.ts';
import type { Kit } from './kit.ts';
import type { Lamp } from './light.ts';
import { board, neon, strokesOf } from './script.ts';

const rad = Math.PI / 180;
export function lamp(at: [number, number, number], yaw: number, wide: number, high: number, color: number, much: number, both = false): Lamp {
  const c = new Color(color).multiplyScalar(much * 2.3);
  return { at: new Vector3(...at), right: new Vector3(Math.cos(yaw * rad), 0, -Math.sin(yaw * rad)).multiplyScalar(wide / 2), up: new Vector3(0, high / 2, 0), color: c, both };
}

const BOARDS: Sign[] = [
  { at: [-7.9, 6.6, -26.5], wide: 1.2, high: 3.2, yaw: 0, seed: 1, kind: 'box', both: true, wall: -0.6 },
  { at: [-7.7, 12, -29.2], wide: 1.3, high: 4.4, yaw: 0, seed: 2, kind: 'box', both: true, wall: -0.7 },
  { at: [-7.8, 10.5, -24], wide: 1, high: 3.4, yaw: 0, seed: 3, kind: 'tubes', color: 0x35ff8e, both: true, wall: -0.8 },
  { at: [-7.9, 7.4, -52], wide: 1.6, high: 5, yaw: 0, seed: 4, kind: 'box', both: true, wall: -0.4 },
  { at: [-7.6, 14, -56], wide: 1.8, high: 6, yaw: 0, seed: 5, kind: 'tubes', color: 0x4f7dff, both: true, wall: -0.6 },
  { at: [7.9, 7.5, -50], wide: 1.5, high: 4, yaw: 0, seed: 6, kind: 'box', both: true, wall: 0.5 },
  { at: [7.7, 13, -55], wide: 1.7, high: 6, yaw: 0, seed: 7, kind: 'tubes', color: 0xff4fc4, both: true, wall: 0.6 },
  { at: [-7.8, 9, -68], wide: 1.8, high: 7, yaw: 0, seed: 8, kind: 'box', both: true, wall: -0.6 },
  { at: [7.6, 9, -70], wide: 1.6, high: 6, yaw: 0, seed: 9, both: true, wall: 1 },
  { at: [-7.4, 20, -74], wide: 2, high: 9, yaw: 0, seed: 10, kind: 'tubes', both: true, wall: -1 },
  { at: [7.5, 19, -80], wide: 2, high: 8, yaw: 0, seed: 11, kind: 'box', both: true, wall: 1 },
  { at: [-7.7, 8, 8.6], wide: 1.3, high: 4.6, yaw: 0, seed: 12, kind: 'tubes', color: 0x35ffb8, both: true, wall: -0.7 },
  { at: [-7.6, 9, 20], wide: 1.6, high: 6.5, yaw: 0, seed: 13, kind: 'box', both: true, wall: -0.6 },
  { at: [7.8, 8, 15], wide: 1.4, high: 5, yaw: 0, seed: 14, kind: 'tubes', color: 0xff5a1c, both: true, wall: 0.5 },
  { at: [-1.5, 7.4, 25.7], wide: 9, high: 2, yaw: 180, seed: 15, kind: 'tubes', color: 0x20d4ff, wall: 0.1, power: 1.4 },
  { at: [-1, 11.6, 25.7], wide: 12, high: 4.6, yaw: 180, seed: 16, kind: 'box', wall: 0.1, power: 1.5 },
  { at: [4.4, 5.6, 25.7], wide: 3.6, high: 1.1, yaw: 180, seed: 17, kind: 'box', wall: 0.1 },
  { at: [-6.6, 5.4, 25.7], wide: 3, high: 1, yaw: 180, seed: 19, kind: 'tubes', color: 0xff1f3a, wall: 0.1 },
];

export interface Signs {
  lamps: Lamp[];
  update(seconds: number): void;
}

export function signs(kit: Kit, scene: Scene, renderer: WebGLRenderer): Signs {
  const lamps: Lamp[] = [];
  kit.pen.dirt = 0.6;
  const [noodle, pharmacy, hotel, screen, rail, parking] = CORNER.signs;
  const plate = (map: Parameters<typeof panel>[0], glow: number, w: number, h: number, at: [number, number, number], yaw: number, dots?: [number, number]): void => {
    const m = new Mesh(new PlaneGeometry(w, h), panel(map, glow, dots));
    m.position.set(...at);
    m.rotation.y = yaw * rad;
    scene.add(m);
  };

  // The noodle bar: red tubes on a black steel case, a warm line around it.
  {
    const [w, h] = noodle.size;
    kit.put(...noodle.at, noodle.yaw, () => {
      kit.use('worn', 0x1a1718).box(-w / 2, -h / 2, -0.16, w / 2, h / 2, 0, 0.02);
      for (let i = 0; i < 5; i++) neon(kit, strokesOf([...'記憶の銀行'][i]), -w / 2 + 0.35 + i * 1.02, -0.42, 0.84, 0.085, 0xff1f3a, 15, 0.0125);
      const x = w / 2 - 0.98;
      kit.use('polymer', 0xff9a3c, { glow: 11 });
      // A bowl with steam.
      kit.tube([[x - 0.42, 0.02, 0.085], [x - 0.34, -0.28, 0.085], [x - 0.14, -0.42, 0.085], [x + 0.2, -0.42, 0.085], [x + 0.4, -0.28, 0.085], [x + 0.48, 0.02, 0.085], [x - 0.42, 0.02, 0.085]], 0.0125, 7, 0.08);
      kit.use('polymer', 0xf2f6ff, { glow: 8 });
      for (let k = 0; k < 3; k++) kit.tube([[x - 0.2 + k * 0.22, 0.12, 0.085], [x - 0.26 + k * 0.22, 0.22, 0.085], [x - 0.14 + k * 0.22, 0.34, 0.085], [x - 0.2 + k * 0.22, 0.46, 0.085]], 0.011, 7, 0.06);
      kit.use('polymer', 0xff7a2a, { glow: 9 }).tube([[-w / 2 + 0.06, -h / 2 + 0.06, 0.05], [w / 2 - 0.06, -h / 2 + 0.06, 0.05], [w / 2 - 0.06, h / 2 - 0.06, 0.05], [-w / 2 + 0.06, h / 2 - 0.06, 0.05], [-w / 2 + 0.06, -h / 2 + 0.06, 0.05]], 0.01, 7, 0.05);
      kit.use('rust');
      for (const a of [-2.8, -0.9, 0.9, 2.8]) kit.tube([[a, h / 2 - 0.1, -0.1], [a, h / 2 + 0.45, -0.8]], 0.022, 7).box(a - 0.025, -h / 2, -0.8, a + 0.025, -h / 2 + 0.05, -0.1, 0.004);
      kit.use('worn', 0x4a4c4c).box(-0.3, h / 2, -0.3, 0.1, h / 2 + 0.2, -0.05, 0.01);
    });
    lamps.push(lamp([noodle.at[0] + 0.12, noodle.at[1], noodle.at[2]], 90, w, h, 0xff3b30, 2.1));
  }
  // The pharmacy: an upright light box, seen from both ways along the street.
  {
    const [w, h] = pharmacy.size;
    const [x, y, z] = pharmacy.at;
    kit.use('zinc').box(x - w / 2 - 0.03, y - h / 2 - 0.03, z - 0.17, x + w / 2 + 0.03, y + h / 2 + 0.03, z + 0.17, 0.02);
    kit.use('rust');
    for (const k of [-0.42, 0, 0.42]) kit.box(-9, y + h * k - 0.03, z - 0.03, x - w / 2, y + h * k + 0.03, z + 0.03, 0.004).tube([[-9, y + h * k + 0.6, z], [x - w / 2, y + h * k, z]], 0.012, 6);
    const map = board(512, 2560, (c, write) => {
      c.fillStyle = '#eefbff';
      c.fillRect(0, 0, 512, 2560);
      c.fillStyle = '#0a9ab4';
      c.fillRect(0, 0, 512, 470);
      c.fillStyle = '#ffffff';
      c.fillRect(196, 95, 120, 280);
      c.fillRect(116, 175, 280, 120);
      c.strokeStyle = '#0b7f98';
      for (let i = 0; i < 4; i++) write(40 + i, 86, 540 + i * 390, 340, 0.13);
      c.fillStyle = '#d43a3a';
      c.fillRect(0, 2130, 512, 430);
      c.strokeStyle = '#ffffff';
      for (let i = 0; i < 2; i++) write(60 + i, 62 + i * 206, 2240, 180, 0.12);
      // Tubes behind the sheet, one of them dying.
      for (let i = 0; i < 7; i++) {
        const g = c.createLinearGradient(0, i * 366, 0, i * 366 + 366);
        const dark = i === 4 ? 0.62 : 0.2;
        g.addColorStop(0, `rgba(0,20,40,${dark})`);
        g.addColorStop(0.5, `rgba(0,20,40,${i === 4 ? 0.45 : 0})`);
        g.addColorStop(1, `rgba(0,20,40,${dark})`);
        c.fillStyle = g;
        c.fillRect(0, i * 366, 512, 366);
      }
    });
    plate(map, 3.4, w - 0.08, h - 0.08, [x, y, z + 0.175], 0);
    plate(map, 3.4, w - 0.08, h - 0.08, [x, y, z - 0.175], 180);
    lamps.push(lamp([x, y, z + 0.2], 0, w, h, 0x8fe6f5, 1.7), lamp([x, y, z - 0.2], 180, w, h, 0x8fe6f5, 1.7));
  }
  // The hotel: amber tubes, letters one under the other, an arrow that beckons.
  {
    const [w, h] = hotel.size;
    const [x, y, z] = hotel.at;
    kit.use('worn', 0x231d1a).box(x - w / 2, y - h / 2, z - 0.14, x + w / 2, y + h / 2, z + 0.14, 0.02);
    kit.use('rust');
    for (const k of [-0.4, 0, 0.4]) kit.box(-9, y + h * k - 0.04, z - 0.04, x - w / 2, y + h * k + 0.04, z + 0.04, 0.004).tube([[-9, y + h * k + 0.9, z], [x - w / 2, y + h * k, z]], 0.014, 6);
    for (const [turn, s] of [[0, 1], [180, -1]] as const) kit.put(x, y, z + s * 0.14, turn, () => {
      for (let i = 0; i < 5; i++) neon(kit, strokesOf([...'終夜営業中'][i]), -0.52, 2.95 - i * 1.32, 1.04, 0.09, 0xffa01c, 14, 0.015);
      kit.use('polymer', 0xff4f8a, { glow: 10 });
      kit.tube([[-0.7, -4.4, 0.06], [0.7, -4.4, 0.06], [0.7, 4.4, 0.06], [-0.7, 4.4, 0.06], [-0.7, -4.4, 0.06]], 0.013, 7, 0.12);
      kit.use('polymer', 0xff4f8a, { glow: 13 }).tube([[0.45, -3.2, 0.09], [0.45, -3.75, 0.09], [-0.4, -3.75, 0.09]], 0.014, 7, 0.1).tube([[-0.2, -3.55, 0.09], [-0.42, -3.75, 0.09], [-0.2, -3.95, 0.09]], 0.014, 7);
    });
    lamps.push(lamp([x, y, z + 0.2], 0, w, h, 0xff8a2a, 1.5), lamp([x, y, z - 0.2], 180, w, h, 0xff8a2a, 1.5));
  }
  // The rail line: a row of amber-green lamps that spells.
  {
    const [w, h] = rail.size;
    const [x, y, z] = rail.at;
    kit.use('worn', 0x14171a).box(x - w / 2 - 0.1, y - h / 2 - 0.1, z - 0.3, x + w / 2 + 0.1, y + h / 2 + 0.1, z - 0.02, 0.02);
    kit.use('zinc');
    for (const k of [-4, 0, 4]) kit.tube([[x + k, y + 0.4, z - 0.2], [x + k, y + 1.4, z - 0.2]], 0.04, 7);
    const map = board(288, 32, (c, write) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, 288, 32);
      c.strokeStyle = c.fillStyle = '#36ff94';
      for (let i = 0; i < 8; i++) write(120 + i, 6 + i * 25, 6, 20, 0.12);
      c.strokeStyle = c.fillStyle = '#ffc23a';
      for (let i = 0; i < 3; i++) write(140 + i, 214 + i * 24, 6, 20, 0.12);
    }, true);
    plate(map, 5, w, h, [x, y, z], 0, [288, 32]);
    lamps.push(lamp([x, y, z + 0.1], 0, w, h, 0x5dff9a, 0.9));
  }
  // The parking hall.
  {
    const [w, h] = parking.size;
    const [x, y, z] = parking.at;
    kit.put(x, y, z, parking.yaw, () => kit.use('worn', 0x20201e).box(-w / 2 - 0.03, -h / 2 - 0.03, -0.24, w / 2 + 0.03, h / 2 + 0.03, -0.01, 0.015));
    plate(board(768, 256, (c, write) => {
      c.fillStyle = '#ffd21e';
      c.fillRect(0, 0, 768, 256);
      c.strokeStyle = c.fillStyle = '#17150c';
      for (let i = 0; i < 2; i++) write(160 + i, 260 + i * 178, 48, 160, 0.13);
      c.beginPath();
      c.moveTo(610, 128); c.lineTo(690, 60); c.lineTo(690, 196); c.fill();
      c.fillRect(40, 30, 180, 196);
      c.strokeStyle = '#ffd21e';
      write(170, 62, 60, 136, 0.15);
    }), 2.6, w, h, [x, y, z], parking.yaw);
    lamps.push(lamp([x - 0.05, y, z], parking.yaw, w, h, 0xffc83a, 1.5));
  }
  // The face, on a screen of real lamps.
  const face = growScreen(renderer, screen.at, ...screen.size, screen.yaw);
  scene.add(face.object);
  {
    const [w, h] = screen.size;
    const [x, y, z] = screen.at;
    kit.use('worn', 0x17191c).box(x + 0.02, y - h / 2 - 0.22, z - w / 2 - 0.22, x + 0.42, y + h / 2 + 0.22, z + w / 2 + 0.22, 0.03);
    kit.use('zinc');
    for (let k = -5; k <= 5; k += 2.5) kit.box(x + 0.1, y + h / 2 + 0.2, z + k - 0.05, x + 0.3, y + h / 2 + 0.9, z + k + 0.05, 0.01).box(x - 0.55, y + h / 2 + 0.5, z + k - 0.02, x + 0.2, y + h / 2 + 0.54, z + k + 0.02, 0.004);
    lamps.push(lamp([x - 0.1, y, z], screen.yaw, w, h, 0xa07cff, 0.75));
  }
  // Smaller ones farther down on both sides, and behind you, where the guard's visor finds them.
  const street = growSigns(renderer, BOARDS);
  scene.add(street.object);
  for (const g of street.lamps) if (g.at.z > -46) for (const turn of g.both ? [0, 180] : [0]) {
    const yaw = (g.yaw + turn) * rad;
    lamps.push({ at: g.at.clone().add(new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.2)), right: new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(g.wide / 2), up: new Vector3(0, g.high / 2, 0), color: g.color.clone().multiplyScalar(1.4) });
  }
  return {
    lamps,
    update: (seconds) => {
      face.update(seconds);
      street.update(seconds);
    },
  };
}
