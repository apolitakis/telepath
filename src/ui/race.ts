import { Vector3, type PerspectiveCamera } from 'three';
import type { Result, TimeTrials } from '../app/trials.ts';
import { AGAIN, COUNT, gateNow, medal, racing, type Trial } from '../sim/race.ts';
import type { World } from '../sim/world.ts';
import { h } from './dom.ts';
import { prompt, type Device } from './prompts.ts';

/** The clock of a time trial, the way to the next gate, and how it went. */

export const MEDALS = ['No Medal', 'Bronze', 'Silver', 'Gold', 'Platinum'] as const;
const RANKS = ['none', 'bronze', 'silver', 'gold', 'platinum'] as const;

/** 83.456 is 1:23.45. Cut off and not rounded, or 30.004 would look like a gold medal at 30. */
export function clock(seconds: number, parts = 2): string {
  const whole = Math.floor(seconds * 10 ** parts + 1e-6);
  const s = Math.floor(whole / 10 ** parts);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${parts > 0 ? `.${String(whole % 10 ** parts).padStart(parts, '0')}` : ''}`;
}
/** A medal as a small disc with its ribbon. */
const disc = (rank: number): HTMLElement => h(`i.medal.${RANKS[rank]}`);

/** The times to beat, for the panel at a marker. */
export const targets = ({ platinum, gold, silver, limit }: Trial, got: number): HTMLElement =>
  h('p.targets', null, ...[[4, platinum], [3, gold], [2, silver], [1, limit]].map(([rank, time]) => h(got >= rank ? 'span.got' : 'span', null, disc(rank), clock(time, 0))));

const at = new Vector3();
const ahead = new Vector3();

export class RaceBoard {
  readonly root = h('div.race');
  readonly mark = h('div.next', { hidden: true }, h('i'), h('b'));
  private readonly time = h('b.clock');
  private readonly bar = h('div.medals');
  private readonly left = h('i');
  private readonly pins: HTMLElement[];
  private readonly gates = h('span');
  private readonly gap = h('span.gap');
  private readonly count = h('div.count');
  private readonly end = h('div.end', { hidden: true });
  private readonly again = h('div.again', { hidden: true }, h('i'), 'Restart');
  private said = '';
  private drawn = '';
  private counted = '';

  constructor() {
    this.pins = [4, 3, 2].map((rank) => h('span', null, disc(rank)));
    this.bar.append(this.left, ...this.pins);
    this.root.append(h('div.board', null, this.time, this.bar, h('p', null, this.gates, this.gap)), this.count, this.end, this.again);
  }

  update(w: World, trials: TimeTrials, camera: PerspectiveCamera, device: Device, on: boolean): void {
    const { run } = w.race;
    const shown = on && run !== null;
    this.root.hidden = !shown;
    this.mark.hidden = !shown || !racing(w);
    if (!run || !shown) return;
    const { trial, phase } = run;
    const live = racing(w);
    (this.root.firstElementChild as HTMLElement).hidden = !live;
    if (live) {
      const left = trial.limit - run.clock;
      // Every digit has the same width, and the marks between them less.
      const said = clock(Math.max(0, left), left < 10 ? 2 : 1);
      if (said !== this.said) this.time.replaceChildren(...[...(this.said = said)].map((c) => h(c === ':' || c === '.' ? 'i' : 'span', null, c)));
      this.time.classList.toggle('low', left < 10);
      this.left.style.width = `${Math.max(0, (left / trial.limit) * 100).toFixed(2)}%`;
      const rank = medal(trial, run.clock);
      this.bar.dataset.rank = RANKS[rank];
      // Each medal is gone once the bar has run past it.
      [trial.platinum, trial.gold, trial.silver].forEach((t, i) => {
        this.pins[i].style.left = `${(t / trial.limit) * 100}%`;
        this.pins[i].classList.toggle('gone', run.clock > t);
      });
      this.gates.textContent = `${Math.min(run.at + 1, trial.gates.length)} / ${trial.gates.length}`;
      const { gap } = trials;
      const fresh = gap !== null && run.clock - gap.at < 2.5;
      this.gap.classList.toggle('on', fresh);
      if (fresh) {
        this.gap.textContent = `${gap.by < 0 ? '−' : '+'}${Math.abs(gap.by).toFixed(2)}`;
        this.gap.classList.toggle('behind', gap.by > 0);
      }
      this.point(w, camera);
    }
    const says = phase === 'ready' ? String(3 - Math.min(2, Math.floor(Math.max(0, run.t - 1) / COUNT))) : phase === 'go' && run.t < 45 ? 'Go' : '';
    if (says !== this.counted) {
      this.count.textContent = this.counted = says;
      this.count.classList.remove('on');
      void this.count.offsetWidth;
      this.count.classList.toggle('on', says !== '');
    }
    const holds = phase === 'go' && run.hold > 9;
    this.again.hidden = !holds;
    if (holds) (this.again.firstElementChild as HTMLElement).style.width = `${(run.hold / AGAIN) * 100}%`;
    this.end.hidden = live;
    if (!live) this.finish(trial, phase === 'done' ? trials.result : null, device);
    else this.drawn = '';
  }

  private finish(trial: Trial, result: Result | null, device: Device): void {
    const now = [trial.id, result?.time, device].join();
    if (now === this.drawn) return;
    this.drawn = now;
    const again = h('p.more', null, prompt('use', device), 'Retry');
    if (!result) return this.end.replaceChildren(h('h2', null, 'Time Up'), h('p', null, trial.name), again);
    const { time, medal: rank, before, best } = result;
    const next = rank < 4 ? h('p', null, disc(rank + 1), `${MEDALS[rank + 1]} at ${clock([0, trial.limit, trial.silver, trial.gold, trial.platinum][rank + 1], 0)}`) : null;
    const old = best ? (before === null ? null : `New best, ${(before - time).toFixed(2)} s faster`) : `Best ${clock(before!)}`;
    this.end.replaceChildren(...[h('h2', null, disc(rank), clock(time)), h('p', null, trial.name), old ? h('p', null, old) : null, next, again].filter((e) => e !== null));
  }

  /** Over the next gate, or at the edge of the picture on the side where it is. */
  private point(w: World, camera: PerspectiveCamera): void {
    const run = w.race.run!;
    const g = gateNow(run, run.at);
    camera.getWorldDirection(ahead);
    // On top of the ring, out of the way of what lies behind it.
    const top = g.y + (g.land ? 2.4 : g.r * (0.1 + 0.9 * Math.hypot(g.dx, g.dz)) + 1.6);
    at.set(g.x, g.y, g.z).sub(camera.position);
    const front = at.dot(ahead) > 0.1;
    const far = at.length();
    at.set(g.x, g.y, g.z).project(camera);
    // Behind you the picture is upside down.
    let [x, up] = front ? [at.x, at.y] : [-at.x, -at.y];
    // On a very wide screen the edges are too far from the eyes.
    const side = Math.min(0.9, ((innerHeight * 16) / 9 / innerWidth) * 0.9);
    const out = !front || Math.abs(x) > side || Math.abs(up) > 0.85;
    if (out) {
      // The clock is up there, so above it ends sooner.
      const k = Math.max(Math.abs(x) / side, up / 0.6, -up / 0.8, 1e-3);
      [x, up] = [x / k, up / k];
    } else {
      at.set(g.x, top, g.z).project(camera);
      [x, up] = [at.x, at.y];
    }
    this.mark.classList.toggle('out', out);
    (this.mark.firstElementChild as HTMLElement).style.rotate = out ? `${Math.atan2(x * innerWidth, up * innerHeight).toFixed(3)}rad` : '';
    const words = `${Math.round(far)} m`;
    if (this.mark.lastElementChild!.textContent !== words) this.mark.lastElementChild!.textContent = words;
    this.mark.style.opacity = out ? '1' : String(Math.max(0, Math.min(1, (far - 22) / 20)) * 0.9);
    this.mark.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((0.5 - up * 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -50%)`;
  }
}
