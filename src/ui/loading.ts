/** What a long load does, one after the other, and how much of the time each takes on a first visit. */
const STEPS = {
  files: { says: 'Loading files', share: 52 },
  city: { says: 'Building the city', share: 12 },
  shaders: { says: 'Preparing shaders', share: 14 },
  textures: { says: 'Loading textures', share: 12 },
  first: { says: 'Starting', share: 10 },
};
export type LoadStep = keyof typeof STEPS;
const ORDER = Object.keys(STEPS) as LoadStep[];
const KEPT = 'telepath.loads';

/**
 * The screen of a long load, with a bar that tells the truth. How long each step took is remembered on this machine, so from the second
 * visit on the bar moves evenly. Some steps hold up the page. During those the browser itself moves the bar on, because it was told before how far.
 */
export class Loading {
  /** index.html has it already, so that it shows before the game has been read. */
  private readonly root = document.querySelector<HTMLElement>('.loading')!;
  private readonly name = this.root.querySelector('h1')!;
  private readonly says = this.root.querySelector('p')!;
  private readonly bar = this.root.querySelector<HTMLElement>('i')!;
  private shares: Record<LoadStep, number> = { files: 0, city: 0, shaders: 0, textures: 0, first: 0 };
  private took: Partial<Record<LoadStep, number>> = {};
  /** Under which name the times of this load are kept. */
  private place = '';
  private step: LoadStep = 'files';
  private began = 0;
  private filled = 0;
  /** Whether it covers the screen. */
  on = false;

  /** `only` names the steps of a short one, such as a journey inside a map, whose times are kept on their own. */
  open(place: string, name: string, only?: readonly LoadStep[]): void {
    this.place = only ? `${place}-${only.join('-')}` : place;
    this.name.textContent = name;
    this.root.style.setProperty('--picture', `url("${new URL(`screen/load-${place}.webp`, document.baseURI).href}")`);
    const before = remembered()[this.place];
    for (const s of ORDER) this.shares[s] = only && !only.includes(s) ? 0 : Math.max(1, before?.[s] ?? STEPS[s].share);
    this.took = {};
    this.filled = 0;
    this.fill(0, 0);
    document.body.append(this.root);
    this.root.classList.remove('off');
    this.on = true;
    this.begin(only?.[0] ?? 'files');
  }

  /** How much of a step is done, 0 to 1. */
  at(step: LoadStep, much: number): void {
    if (!this.on) return;
    if (step !== this.step) this.begin(step);
    const whole = ORDER.reduce((sum, s) => sum + this.shares[s], 0);
    const before = ORDER.slice(0, ORDER.indexOf(step)).reduce((sum, s) => sum + this.shares[s], 0);
    const to = (before + this.shares[step] * Math.min(1, much)) / whole;
    if (to > this.filled) this.fill(to, 0.3);
  }

  /** The bar goes on by itself to the end of this step, in the time that it took before. */
  async hold(step: LoadStep): Promise<void> {
    if (!this.on) return;
    this.at(step, 0);
    const known = remembered()[this.place]?.[step];
    await painted();
    const whole = ORDER.reduce((sum, s) => sum + this.shares[s], 0);
    const end = ORDER.slice(0, ORDER.indexOf(step) + 1).reduce((sum, s) => sum + this.shares[s], 0);
    this.fill((end - this.shares[step] * 0.06) / whole, known ? known / 1000 : 4);
    await painted();
  }

  close(): void {
    this.end();
    this.fill(1, 0.15);
    const all = remembered();
    if (Object.values(this.took).reduce((a, b) => a + b, 0) > 300) {
      all[this.place] = this.took;
      try {
        localStorage.setItem(KEPT, JSON.stringify(all));
      } catch {
        // Then the bar stays a guess.
      }
    }
    this.on = false;
    this.root.classList.add('off');
    setTimeout(() => this.on || this.root.remove(), 600);
  }

  /** Milliseconds each step took, for measurements. */
  get times(): Partial<Record<LoadStep, number>> {
    return this.took;
  }

  private begin(step: LoadStep): void {
    this.end();
    this.step = step;
    this.began = performance.now();
    this.says.textContent = STEPS[step].says;
  }

  private end(): void {
    if (this.began > 0) this.took[this.step] = (this.took[this.step] ?? 0) + Math.round(performance.now() - this.began);
    this.began = 0;
  }

  private fill(to: number, seconds: number): void {
    this.filled = to;
    this.bar.style.transition = seconds > 0 ? `transform ${seconds.toFixed(2)}s ${seconds > 1 ? 'cubic-bezier(0.3, 0.5, 0.5, 1)' : 'ease-out'}` : 'none';
    this.bar.style.transform = `scaleX(${to.toFixed(4)})`;
  }
}

function remembered(): Record<string, Partial<Record<LoadStep, number>> | undefined> {
  try {
    return JSON.parse(localStorage.getItem(KEPT) ?? '{}');
  } catch {
    return {};
  }
}

/** Waits until what was just changed can be seen. A hidden page is never painted, so it doesn't wait for long. */
export function painted(): Promise<void> {
  return new Promise((go) => {
    requestAnimationFrame(() => setTimeout(go, 0));
    setTimeout(go, 60);
  });
}
