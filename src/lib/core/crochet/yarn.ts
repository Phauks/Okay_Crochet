/** Colours to draw a yarn in, from the words a pattern uses for it. Later words win: "off white", "dark brown". */
const COLOURS: [word: RegExp, hex: string][] = [
	[/off.?white|cream|ivory|ecru|natural/, '#fff6e6'],
	[/dark brown|chocolate/, '#5b3524'],
	[/brown|tan|caramel/, '#b0713f'],
	[/navy|dark blue/, '#28356f'],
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
export const PLAIN_YARN = '#e0402c';

export const yarnColour = (words: string | undefined): string =>
	COLOURS.find(([word]) => words && word.test(words.toLowerCase()))?.[1] ?? PLAIN_YARN;
