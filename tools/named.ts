import type { Plugin } from 'vite';
import { NAME } from '../src/content/name.ts';

/** Writes the game's name into a page that says %NAME%. */
export const named: Plugin = { name: 'named', transformIndexHtml: (html) => html.replaceAll('%NAME%', NAME) };
