import type { Ctx } from './synth.ts';

/**
 * Lets go of every note when it ends. A source that stops leaves its gains, filters and panners connected until the browser
 * happens to collect its garbage, and the audio thread works them out all the while. In half a minute of a fight that is ten
 * thousand of them, and the sound breaks up.
 */
const MAKERS = ['createGain', 'createBiquadFilter', 'createOscillator', 'createBufferSource', 'createConstantSource', 'createStereoPanner', 'createPanner', 'createWaveShaper', 'createDelay', 'createConvolver', 'createDynamicsCompressor'] as const;

/** What the note being made consists of so far. */
let making: AudioNode[] | null = null;
let alive = 0;

/** Nodes that belong to notes still sounding. */
export const nodesAlive = (): number => alive;

/** From here on the context tells `note` about every node it makes. */
export function watch(ctx: Ctx): void {
  for (const name of MAKERS) {
    const make = (ctx[name] as () => AudioNode).bind(ctx);
    Object.assign(ctx, { [name]: () => {
      const node = make();
      making?.push(node);
      return node;
    } });
  }
}

/** Runs something that plays one sound, and takes all it made apart once its last source has ended. Every source needs an end. */
export function note(play: () => void): void {
  // A sound within a sound ends with it.
  if (making) return play();
  const nodes: AudioNode[] = (making = []);
  try {
    play();
  } finally {
    making = null;
  }
  const sources = nodes.filter((n): n is AudioScheduledSourceNode => 'stop' in n);
  let sounding = sources.length;
  if (sounding === 0) return;
  alive += nodes.length;
  const ended = (): void => {
    if (--sounding > 0) return;
    for (const node of nodes) node.disconnect();
    alive -= nodes.length;
  };
  for (const source of sources) source.addEventListener('ended', ended, { once: true });
}
