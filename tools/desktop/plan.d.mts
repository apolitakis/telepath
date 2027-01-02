/** What `plan.mjs` gives to tools written in TypeScript. */
export const LOADS: { map: string; query: string; places: { name: string; at: number[]; swaps?: boolean }[] }[];
export const SWAPS: { name: string; hide?: string; set: Record<string, number> }[];
export const LEVELS: { name: string; hour: number; set: Record<string, number> }[];
