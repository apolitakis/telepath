import { ISLAND, islandFrom, islandHere, type IslandAbout, type IslandLists } from '../../content/island/index.ts';
import { opened } from '../../landmarks/pack.ts';
import { arriving } from '../files.ts';

/** Fetches the island once. Nothing in src/content/island works before this. */
let coming: Promise<void> | null = null;
export const loadIsland = (): Promise<void> => (islandHere() ? Promise.resolve() : (coming ??= arriving.of((async () => {
  const answer = await fetch(new URL(ISLAND, document.baseURI));
  if (!answer.ok) throw new Error(`The island is missing: ${answer.status}`);
  const { about, lists } = await opened<IslandAbout>(await answer.arrayBuffer());
  islandFrom(about, lists as IslandLists);
})(), 9)));
