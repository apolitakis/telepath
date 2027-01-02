/** What a landmark's file says about itself. */
export type V3 = readonly [number, number, number];
/** Readings of light in the air: the first one's place, how far apart they are and how many there are each way. */
export interface Volume { lo: V3; cell: V3; n: V3 }
export interface About {
  /** The light is in coarse steps, see thin.ts, and this says which file it was made from. */
  thin?: string;
  sections: { name: string; reach: number; ball: readonly [number, number, number, number] }[];
  parts: { name: string; reach: number; many: number; far: 'same' | 'own' | 'none'; size: number; mid: V3 }[];
  volumes: Volume[];
  /** `round` ones follow a closed path and look where they go. */
  movers: { part: string; path: V3[]; seconds: number; phase: number; turn: number; round?: boolean; still?: boolean; tint?: number }[];
  /** Who stands there: which of the city's people, where, and which way they look in degrees. */
  people: { who: string; at: V3; turn: number }[];
}
