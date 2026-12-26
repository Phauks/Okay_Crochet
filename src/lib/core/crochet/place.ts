import type { MadeRow } from './pattern.ts';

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
	const same = (row: MadeRow) => row.kind === was[r].kind && row.number === was[r].number;
	// A row of several lengths shares one number, so the nth of them is matched with the nth.
	const nth = was.slice(0, r).filter(same).length;
	const found = now.flatMap((row, i) => (same(row) ? [i] : []))[nth] ?? Math.min(r, now.length);
	return start(now, found) + Math.min(into, now[found]?.made.length ?? 0);
}
