/** Every pattern the app offers before anything is saved. */
import type { Entry } from '../../library/entry.ts';
import { LINK_ENTRIES } from './links.ts';
import { OWN_ENTRIES } from './own.ts';

export const CATALOGUE: readonly Entry[] = [...OWN_ENTRIES, ...LINK_ENTRIES];

export const entryOf = (id: string | undefined): Entry | undefined =>
	id === undefined ? undefined : CATALOGUE.find((e) => e.id === id);
