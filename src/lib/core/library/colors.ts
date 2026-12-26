/**
 * The colors someone chose for themselves, kept apart from the pattern's words, which never change.
 * A color is '#rrggbb'. Yarns go by the pattern's own code, or '' when it has none.
 */
export interface Colors {
	yarns: Record<string, string>;
	/** For each part, the rows given a color of their own, by their place in the part. */
	rows: Record<number, Record<number, string>>;
}

export const isColor = (v: unknown): v is string =>
	typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

const object = (v: unknown): [string, unknown][] =>
	typeof v === 'object' && v !== null ? Object.entries(v) : [];
const colorsIn = (v: unknown) =>
	object(v).filter((e): e is [string, string] => isColor(e[1]) && e[0] !== '__proto__');
const whole = ([key]: [string, unknown]) => /^\d+$/.test(key);

/** Undefined once nothing is left in it. */
export function tidyColors(from: unknown): Colors | undefined {
	const { yarns, rows } = Object.fromEntries(object(from)) as Record<string, unknown>;
	const kept: Colors = {
		yarns: Object.fromEntries(colorsIn(yarns)),
		rows: Object.fromEntries(
			object(rows)
				.filter(whole)
				.map(([part, of]) => [part, Object.fromEntries(colorsIn(of).filter(whole))] as const)
				.filter(([, of]) => Object.keys(of).length)
		)
	};
	return Object.keys(kept.yarns).length || Object.keys(kept.rows).length ? kept : undefined;
}
