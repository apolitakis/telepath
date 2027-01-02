/** What the hands want, from a mouse and keys, a touch screen or a controller. */
export interface Wish {
  x: number; z: number; up: number; run: boolean; jump: boolean;
  turnX: number; turnY: number; zoom: number;
  fly: boolean; start: boolean; go: boolean; back: boolean; tower: number; place: number;
  any: boolean;
  /** Another kind of input was taken up. */
  changed: boolean;
}
type Kind = 'keys' | 'touch' | 'pad';

export class Hands {
  lost: () => void = () => {};
  private kind: Kind = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
  private was: Kind = this.kind;
  private readonly down = new Set<string>();
  private readonly struck = new Set<string>();
  private turn = [0, 0];
  private zoom = 0;
  private any = false;
  private readonly canvas: HTMLCanvasElement;
  private readonly fingers = new Map<number, { x: number; y: number; x0: number; y0: number; walks: boolean }>();
  private walking = false;
  private pinch = 0;
  private readonly thumb = document.createElement('div');
  private held = new Set<number>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.thumb.className = 'thumb';
    this.thumb.append(document.createElement('i'));
    this.thumb.hidden = true;
    document.body.append(this.thumb);
    addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey || e.altKey) return;
      this.take('keys');
      this.any = true;
      if (!e.repeat) this.struck.add(e.code);
      this.down.add(e.code);
      if (/^(Space|Arrow)/.test(e.code) && !(e.target instanceof HTMLButtonElement && e.code === 'Space' && !this.walking)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.walking && this.kind === 'keys') { this.walking = false; this.lost(); } });
    canvas.addEventListener('pointerdown', (e) => {
      this.take(e.pointerType === 'touch' ? 'touch' : 'keys');
      this.any = true;
      if (document.pointerLockElement) return;
      if (this.walking && e.pointerType === 'mouse') { this.lock(); }
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('held');
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, walks: this.walking && e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && ![...this.fingers.values()].some((f) => f.walks) });
      this.pinch = 0;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (document.pointerLockElement === canvas) { this.turn[0] += e.movementX * 0.0021; this.turn[1] += e.movementY * 0.0021; return; }
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      const [dx, dy] = [e.clientX - f.x, e.clientY - f.y];
      [f.x, f.y] = [e.clientX, e.clientY];
      if (f.walks) return;
      const two = [...this.fingers.values()];
      if (two.length === 2 && !this.walking) {
        const wide = Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y);
        if (this.pinch) this.zoom += ((this.pinch - wide) / 60) * 1.4;
        this.pinch = wide;
        return;
      }
      const k = e.pointerType === 'touch' ? 0.0052 : 0.0034;
      this.turn[0] += dx * k;
      this.turn[1] += dy * k;
    });
    for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, (e) => { this.fingers.delete(e.pointerId); if (!this.fingers.size) canvas.classList.remove('held'); this.pinch = 0; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom += Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 60); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  get touch(): boolean { return this.kind === 'touch'; }
  get grabs(): boolean { return this.kind !== 'pad'; }
  private take(kind: Kind): void { this.kind = kind; }

  /** Takes the mouse for walking, where the page may have it. Dragging works without. */
  hold(): void { this.walking = true; if (this.kind === 'keys') this.lock(); }
  private lock(): void { try { void Promise.resolve(this.canvas.requestPointerLock()).catch(() => {}); } catch { /* dragging still turns the eye */ } }

  names(flies: boolean): [string[], string][] {
    if (this.kind === 'touch') return [[[], 'Drag on the left to move, on the right to look']];
    if (this.kind === 'pad') return [[['A'], flies ? 'Rise' : 'Jump'], [['RT'], 'Sprint'], [['X'], flies ? 'Walk' : 'Fly'], [['B'], 'Back']];
    return [[['W', 'A', 'S', 'D'], 'Move'], [['Shift'], flies ? 'Faster' : 'Sprint'], flies ? [['Space', 'C'], 'Up and down'] : [['Space'], 'Jump'], [['F'], flies ? 'Walk' : 'Fly'], [['Esc'], 'Back']];
  }

  read(seconds: number): Wish {
    const { down, struck } = this;
    const on = (...k: string[]): number => Number(k.some((q) => down.has(q))), hit = (...k: string[]): boolean => k.some((q) => struck.has(q));
    const w: Wish = {
      x: on('KeyD') - on('KeyA') + (this.walking ? on('ArrowRight') - on('ArrowLeft') : 0), z: on('KeyW') - on('KeyS') + (this.walking ? on('ArrowUp') - on('ArrowDown') : 0),
      up: on('Space', 'KeyE') - on('KeyC', 'KeyQ', 'ControlLeft'), run: on('ShiftLeft', 'ShiftRight') > 0, jump: hit('Space'),
      turnX: this.turn[0], turnY: this.turn[1], zoom: this.zoom, fly: hit('KeyF') && this.walking, start: false, go: false, back: hit('Escape'),
      tower: this.walking ? 0 : Number(hit('ArrowRight')) - Number(hit('ArrowLeft')), place: this.walking ? 0 : Number(hit('ArrowDown')) - Number(hit('ArrowUp')), any: this.any, changed: false,
    };
    const walks = [...this.fingers.values()].find((f) => f.walks);
    this.thumb.hidden = !walks;
    if (walks) {
      const [dx, dy] = [walks.x - walks.x0, walks.y - walks.y0], l = Math.hypot(dx, dy), k = Math.min(1, l / 52) / Math.max(l, 1);
      w.x += dx * k;
      w.z -= dy * k;
      w.run ||= l > 90;
      Object.assign(this.thumb.style, { left: `${walks.x0}px`, top: `${walks.y0}px` });
      (this.thumb.firstChild as HTMLElement).style.transform = `translate(${dx * k * 50}px, ${dy * k * 50}px)`;
    }
    this.pad(w, seconds);
    const l = Math.hypot(w.x, w.z);
    if (l > 1) { w.x /= l; w.z /= l; }
    w.go = l > 0.3;
    if (!this.walking && w.go) this.hold();
    if (w.start) this.walking = true;
    if (w.back) this.walking = false;
    w.changed = this.kind !== this.was;
    this.was = this.kind;
    [this.turn, this.zoom, this.any] = [[0, 0], 0, false];
    struck.clear();
    return w;
  }

  private pad(w: Wish, seconds: number): void {
    const p = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected && g.mapping === 'standard');
    if (!p) return;
    const stick = (i: number): [number, number] => { const [x, y] = [p.axes[i], p.axes[i + 1]], l = Math.hypot(x, y); return l < 0.16 ? [0, 0] : [x * ((l - 0.16) / 0.84 / l), y * ((l - 0.16) / 0.84 / l)]; };
    const now = new Set(p.buttons.flatMap((b, i) => (b.pressed ? [i] : [])));
    const hit = (i: number): boolean => now.has(i) && !this.held.has(i);
    const [lx, ly] = stick(0), [rx, ry] = stick(2);
    if (now.size || lx || ly || rx || ry) { this.take('pad'); w.any = true; }
    w.x += lx;
    w.z -= ly;
    w.turnX += rx * Math.abs(rx) * seconds * 3.1;
    w.turnY += ry * Math.abs(ry) * seconds * 2.2;
    w.run ||= (p.buttons[7]?.value ?? 0) > 0.3 || now.has(10);
    w.up += Number(now.has(0)) - Number(now.has(1) && false) - (p.buttons[6]?.value ?? 0);
    w.zoom += this.walking ? 0 : ((p.buttons[6]?.value ?? 0) - (p.buttons[7]?.value ?? 0)) * seconds * 8;
    if (this.walking) { w.jump ||= hit(0); w.fly ||= hit(2); w.back ||= hit(1); } else {
      w.start ||= hit(0);
      w.tower += Number(hit(5) || hit(15)) - Number(hit(4) || hit(14));
      w.place += Number(hit(13)) - Number(hit(12));
    }
    this.held = now;
  }
  /** Back at the page, whoever asked. */
  rest(): void { this.walking = false; }
}
