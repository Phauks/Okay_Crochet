/** Yarn colors someone chose, over the pattern's own. The pattern's words are never touched. */
import { yarnsOf, type RowYarn } from '#lib/core/crochet/yarn.ts';
import { tidyColors, type Colors } from '#lib/core/library/colors.ts';
import type { ReadPattern } from '../library/read-pattern.ts';

/** The yarn of every row of every part, as the pattern has it. */
export const printedYarns = ({ pattern, worked }: ReadPattern): RowYarn[][] =>
	pattern.parts.map((part, p) => yarnsOf(part, worked[p].rows));

const swapped = (yarn: RowYarn, colors: Colors | undefined) => colors?.yarns[yarn.code] ?? yarn.hex;

/** The color each row of a part is made in. */
export const rowColors = (
	yarns: readonly RowYarn[],
	colors: Colors | undefined,
	part: number
): string[] => yarns.map((yarn, r) => colors?.rows[part]?.[r] ?? swapped(yarn, colors));

/** Each yarn in the pattern once, in the order it's first needed. */
export const yarnsIn = (printed: readonly RowYarn[][]): RowYarn[] =>
	[
		...new Map(
			printed
				.flat()
				.toReversed()
				.map((y) => [y.code, y] as const)
		).values()
	].toReversed();

/** One yarn swapped wherever the pattern uses it. Rows with a color of their own keep it. */
export function withYarn(colors: Colors | undefined, yarn: RowYarn, hex: string) {
	const yarns = { ...colors?.yarns, [yarn.code]: hex };
	if (hex === yarn.hex) delete yarns[yarn.code];
	return tidyColors({ yarns, rows: colors?.rows });
}

/** Some rows of one part in a color, whatever yarn they're printed in. */
export function withRows(
	colors: Colors | undefined,
	printed: readonly RowYarn[][],
	part: number,
	rows: readonly number[],
	hex: string
) {
	const own = { ...colors?.rows[part] };
	for (const r of rows) {
		if (hex === swapped(printed[part][r], colors)) delete own[r];
		else own[r] = hex;
	}
	return tidyColors({ yarns: colors?.yarns, rows: { ...colors?.rows, [part]: own } });
}

/** One yarn swapped everywhere, over any rows of it that had a color of their own. */
export function withYarnEverywhere(
	colors: Colors | undefined,
	printed: readonly RowYarn[][],
	yarn: RowYarn,
	hex: string
) {
	const rows = Object.fromEntries(
		Object.entries(colors?.rows ?? {}).map(([p, own]) => [
			p,
			Object.fromEntries(Object.entries(own).filter(([r]) => printed[+p]?.[+r]?.code !== yarn.code))
		])
	);
	return withYarn({ yarns: colors?.yarns ?? {}, rows }, yarn, hex);
}
