import type { MadeRow } from './pattern.ts';

const same = (a: MadeRow) => (b: MadeRow) => a.kind === b.kind && a.number === b.number;
/** Which row a row has become after the pattern changes, or -1 when it's gone. */
export function sameRow(was: readonly MadeRow[], now: readonly MadeRow[], r: number): number {
	// A row of several lengths shares one number, so the nth of them is matched with the nth.
	const nth = was.slice(0, r).filter(same(was[r])).length;
	return now.flatMap((row, i) => (same(was[r])(row) ? [i] : []))[nth] ?? -1;
}

/**
 * Where you are after the pattern changes: the same stitch of the same round. A round that got
 * shorter leaves you at its end, and rounds added after a finished piece are still to make.
 */
export function samePlace(was: readonly MadeRow[], now: readonly MadeRow[], at: number): number {
	const start = (rows: readonly MadeRow[], r: number) =>
		rows.slice(0, r).reduce((sum, row) => sum + row.made.length, 0);
	let r = 0;
	let into = at;
	while (r < was.length && into >= was[r].made.length) into -= was[r++].made.length;
	if (r === was.length) return start(now, r);
	const row = sameRow(was, now, r);
	const found = row < 0 ? Math.min(r, now.length) : row;
	return start(now, found) + Math.min(into, now[found]?.made.length ?? 0);
}
