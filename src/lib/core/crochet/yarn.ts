import type { MadeRow, Part } from './pattern.ts';

/** Colours to draw a yarn in, from the words a pattern uses for it. Later words win: "off white", "dark brown". */
const COLOURS: [word: RegExp, hex: string][] = [
	[/off.?white|cream|ivory|ecru|natural/, '#fff6e6'],
	[/dark brown|chocolate/, '#5b3524'],
	[/brown|tan|caramel/, '#b0713f'],
	[/navy|dark blue/, '#28356f'],
	[/teal|turquoise/, '#1f8a8c'],
	[/blue/, '#3a55b8'],
	[/dark green|forest/, '#2e5d3a'],
	[/green|mint|sage/, '#6fa35c'],
	[/pink|rose/, '#e88fa6'],
	[/red|coral/, '#d8432f'],
	[/orange/, '#ec8434'],
	[/yellow|gold|mustard/, '#eec04a'],
	[/purple|violet|lilac|lavender/, '#8a62b8'],
	[/beige|sand|oat/, '#dcc4a0'],
	[/gr[ae]y|silver/, '#9a9aa2'],
	[/black/, '#33303a'],
	[/white/, '#ffffff']
];
/** Yarns to choose from, by name. */
export const SHADES: readonly (readonly [name: string, hex: string])[] = [
	['White', '#ffffff'],
	['Cream', '#fff6e6'],
	['Beige', '#dcc4a0'],
	['Brown', '#b0713f'],
	['Dark brown', '#5b3524'],
	['Black', '#33303a'],
	['Gray', '#9a9aa2'],
	['Red', '#d8432f'],
	['Orange', '#ec8434'],
	['Yellow', '#eec04a'],
	['Mint', '#a9dcc3'],
	['Green', '#6fa35c'],
	['Dark green', '#2e5d3a'],
	['Teal', '#1f8a8c'],
	['Light blue', '#8ec3ea'],
	['Blue', '#3a55b8'],
	['Navy', '#28356f'],
	['Lavender', '#c3aee6'],
	['Purple', '#8a62b8'],
	['Pink', '#e88fa6'],
	['Hot pink', '#d93a86']
];
/** A chosen color in words, or undefined for one mixed by hand. */
export const shadeName = (hex: string): string | undefined =>
	SHADES.find(([, h]) => h === hex.toLowerCase())?.[0].toLowerCase();

export const PLAIN_YARN = '#e0402c';

export const yarnColour = (words: string | undefined): string =>
	COLOURS.find(([word]) => words && word.test(words.toLowerCase()))?.[1] ?? PLAIN_YARN;

/** Whether it's a color this knows by name, so "with white" is a yarn and "with a smaller hook" isn't. */
export const isColour = (words: string): boolean =>
	words.split(/[ -]/).length < 4 &&
	(COLOURS.some(([word]) => new RegExp(`(?:^|[ -])(?:${word.source})$`).test(words)) ||
		SHADES.some(([name]) => name.toLowerCase() === words));

/** The yarn a row is made in: the pattern's code for it, or '' when it has none, and its color in words. */
export interface RowYarn {
	code: string;
	said?: string;
	/** The color it's drawn in when nobody has chosen another. */
	hex: string;
}

/** The yarn each row of a part is made in. One stays in use until the pattern names the next. */
export function yarnsOf(part: Part, rows: readonly Pick<MadeRow, 'line'>[]): RowYarn[] {
	const first = part.lines.find((l) => l.yarn)?.yarn;
	return rows.map(({ line }) => {
		const own = part.lines.findLastIndex((l, i) => i <= line && l.yarn);
		const told = part.lines.findLastIndex((l, i) => i < line && l.yarnAfter);
		const yarn = (told >= own ? part.lines[told]?.yarnAfter : part.lines[own].yarn) ?? first;
		return { code: yarn?.code ?? '', said: yarn?.colour, hex: yarnColour(yarn?.colour) };
	});
}
