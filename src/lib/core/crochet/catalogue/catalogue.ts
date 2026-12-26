/** Every pattern the app offers before anything is saved. It holds the design of each one, so each has a picture. */
import type { Entry } from '../../library/entry.ts';
import { OWN_ENTRIES } from './own.ts';

export const CATALOGUE: readonly Entry[] = OWN_ENTRIES;

export const entryOf = (id: string | undefined): Entry | undefined =>
	id === undefined ? undefined : CATALOGUE.find((e) => e.id === id);
