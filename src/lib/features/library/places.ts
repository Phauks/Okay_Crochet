/** Sites with free patterns, and how to search each. */
const q = encodeURIComponent;

export const PLACES: {
	name: string;
	what: string;
	home: string;
	find?: (words: string) => string;
}[] = [
	{
		name: 'Ravelry',
		what: 'The biggest collection, with photos of what people made. You need a free account.',
		home: 'https://www.ravelry.com/patterns/search#craft=crochet&availability=free',
		find: (w) =>
			`https://www.ravelry.com/patterns/search#craft=crochet&availability=free&query=${q(w)}`
	},
	{
		name: 'Yarnspirations',
		what: 'Free patterns from the makers of Bernat, Caron and Red Heart yarn.',
		home: 'https://www.yarnspirations.com/',
		find: (w) => `https://www.yarnspirations.com/search?q=${q(`free crochet ${w}`)}`
	},
	{
		name: 'Moogly',
		what: 'Hats, scarves, blankets and things for the home.',
		home: 'https://www.mooglyblog.com/',
		find: (w) => `https://www.mooglyblog.com/?s=${q(w)}`
	},
	{
		name: 'Sweet Softies',
		what: 'Small, round toys, many of them free.',
		home: 'https://www.sweetsofties.com/',
		find: (w) => `https://www.sweetsofties.com/search?q=${q(w)}`
	},
	{
		name: 'Craft Passion',
		what: 'Toys and gifts, with step by step photos.',
		home: 'https://www.craftpassion.com/crochet-knit/crochet-patterns/amigurumi-patterns/',
		find: (w) => `https://www.craftpassion.com/?s=${q(`crochet ${w}`)}`
	},
	{
		name: 'Antique Pattern Library',
		what: 'Scans of very old needlework books, free for your own use.',
		home: 'https://www.antiquepatternlibrary.org/index.htm'
	},
	{
		name: 'Project Gutenberg',
		what: 'Vintage crochet booklets to read online.',
		home: 'https://www.gutenberg.org/ebooks/subject/6891?sort_order=title'
	}
];
