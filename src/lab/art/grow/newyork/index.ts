import type { Part } from '../cells.ts';
import { brownstone } from './brownstone.ts';
import { castiron } from './castiron.ts';
import { loft } from './loft.ts';
import type { Manner } from './manner.ts';
import { tenement } from './tenement.ts';
import { limestone } from './limestone.ts';
import { prewar } from './prewar.ts';
import { project } from './project.ts';
import { whitebrick } from './whitebrick.ts';
import { seagram } from './seagram.ts';
import { lever } from './lever.ts';
import { strip } from './strip.ts';
import { postmodern } from './postmodern.ts';
import { glasstower } from './glasstower.ts';
import { condo } from './condo.ts';
import { hotel } from './hotel.ts';
import { pavilion } from './pavilion.ts';

/** The fronts of New York, by name. A new one gets a file of its own and a line here. Its place in this list is its number in the shaders, so add at the end. */
export const NEW_YORK: Record<string, Manner> = {
  brownstone,
  tenement,
  loft,
  castiron,
  prewar,
  limestone,
  whitebrick,
  project,
  seagram,
  lever,
  strip,
  postmodern,
  glasstower,
  condo,
  hotel,
  pavilion,
};
const list = Object.keys(NEW_YORK);
/** Kinds of windows under this belong to the city. */
const FIRST = 8;
export const kindOfManner = (name: string): number => FIRST + list.indexOf(name);
export const mannerOfKind = (kind: number): Manner | undefined => NEW_YORK[list[kind - FIRST]];
/** The city's window that a kind is drawn and furnished like. */
export const likeOf = (kind: number): number => mannerOfKind(kind)?.like ?? kind;
export const MANNER_PARTS: Record<string, Part> = Object.assign({}, ...list.map((k) => NEW_YORK[k].parts));
/** Those whose glass takes the color of their walls: curtain walls. */
export const MANNER_GLAZED = list.flatMap((k, i) => (NEW_YORK[k].glazed ? [`if (kind == ${FIRST + i}) return true;`] : [])).join('\n');
/** For the shaders: where the glass lies in each of them, and which of the city's windows it is drawn like. */
export const MANNER_GLASS = list.map((k, i) => `if (kind == ${FIRST + i}) return vec4(${NEW_YORK[k].glass.map((v) => v.toFixed(4)).join(', ')});`).join('\n');
export const MANNER_LIKE = list.map((k, i) => `if (kind == ${FIRST + i}) return ${NEW_YORK[k].like};`).join('\n');
