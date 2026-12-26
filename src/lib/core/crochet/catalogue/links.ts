/**
 * Free patterns on other sites. Only facts about each are kept here, never its words or photos,
 * which belong to whoever made it. Every page was opened and checked on 2026-12-26.
 */
import type { Entry } from '../../library/entry.ts';

type Link = Omit<Entry, 'source' | 'text' | 'terms' | 'link'> & {
	href: string;
	by: string;
	source?: string;
};

const BOOK = 'A vintage booklet, in the public domain in the USA, kept by Project Gutenberg.';

const LINKS: Link[] = [
	{
		id: 'link-chubby-octopus',
		name: 'Amigurumi octopus',
		what: 'A chubby octopus toy.',
		groups: ['Toys'],
		words: 'sea ocean animal',
		needs: ['Chunky yarn', '4 mm hook'],
		href: 'https://www.hookedbyrobin.com/blog/amigurumi-crochet-octopus-pattern',
		by: 'Hooked by Robin'
	},
	{
		id: 'link-little-octopus',
		name: 'Little octopus',
		what: 'A small octopus toy with six tentacles.',
		groups: ['Toys'],
		words: 'sea ocean animal',
		needs: ['Sport weight cotton yarn', '2.5 mm hook'],
		href: 'https://www.crazypatterns.net/en/blog/1646/free-crochet-pattern-for-little-octopus',
		by: 'TansuluuCraftHaus'
	},
	{
		id: 'link-toy-hat',
		name: 'Amigurumi hat',
		what: 'A tiny hat for a toy to wear.',
		groups: ['Toys'],
		words: 'doll accessory',
		size: 'About 3.5 cm across',
		needs: ['Double knit or light worsted yarn', '4 mm hook'],
		href: 'https://lookatwhatimade.net/crafts/yarn/crochet/free-crochet-patterns/amigurumi-hat-free-crochet-pattern/',
		by: 'Dedri Uys'
	},
	{
		id: 'link-sweet-granny',
		name: 'Sweet Granny baby blanket',
		what: 'A modern granny square blanket for a baby.',
		groups: ['Baby', 'Home'],
		words: 'afghan throw square',
		size: '40 by 44 inches',
		needs: ['Lion Brand Wool-Ease yarn', '5.5 mm hook'],
		href: 'https://tlycblog.com/the-sweet-granny-baby-blanket-a-modern-granny-square-afghan/',
		by: 'TL Yarn Crafts'
	},
	{
		id: 'link-xo-blanket',
		name: 'XO blanket',
		what: 'A granny square baby blanket with a border.',
		groups: ['Baby', 'Home'],
		words: 'afghan throw square',
		size: '41 by 41 inches',
		needs: ['5 mm hook'],
		href: 'https://tlycblog.com/xo-blanket-a-free-granny-square-baby-blanket-pattern/',
		by: 'TL Yarn Crafts'
	},
	{
		id: 'link-willow-blanket',
		name: 'The Willow blanket',
		what: 'A chunky throw with tassels you can add or leave off.',
		groups: ['Home'],
		words: 'afghan sofa couch',
		size: '47 by 45 inches',
		needs: ['Super bulky yarn', '9 mm hook, and 10 mm for the border'],
		href: 'https://www.allaboutami.com/the-willow-blanket/',
		by: 'All About Ami'
	},
	{
		id: 'link-granny-dishcloth',
		name: 'Granny square dishcloth',
		what: 'A square cotton dishcloth. The pattern is a free PDF.',
		groups: ['Home'],
		level: 'Easy',
		words: 'washcloth kitchen bernat',
		size: 'About 10 inches square',
		needs: ['Bernat Handicrafter Cotton yarn', '6 mm hook'],
		href: 'https://www.yarnspirations.com/products/bernat-granny-square-dishcloth',
		by: 'Yarnspirations'
	},
	{
		id: 'link-square-basket',
		name: 'Square bottom basket',
		what: 'A big, thick storage basket. The pattern is a free PDF.',
		groups: ['Home'],
		level: 'Easy',
		words: 'storage bin bernat',
		size: 'About 12 by 10 by 10 inches',
		needs: ['Bernat Blanket Extra Thick yarn', '16 mm hook'],
		href: 'https://www.yarnspirations.com/products/bernat-square-bottom-crochet-basket',
		by: 'Yarnspirations'
	},
	{
		id: 'link-vintage-rugs',
		name: 'Crocheted rugs',
		what: 'A vintage booklet of rug patterns.',
		groups: ['Home'],
		words: 'mat floor carpet book retro',
		href: 'https://www.gutenberg.org/ebooks/60350',
		by: 'American Thread Company',
		source: BOOK
	},
	{
		id: 'link-vintage-fairs',
		name: 'Suggestions for fairs and bazaars',
		what: 'A vintage booklet of small things to make and sell.',
		groups: ['Home'],
		words: 'craft fair gifts book retro',
		href: 'https://www.gutenberg.org/ebooks/62190',
		by: 'American Thread Company',
		source: BOOK
	},
	{
		id: 'link-vintage-doilies',
		name: 'Doily bouquet',
		what: 'A booklet of lacy doilies from 1950.',
		groups: ['Home'],
		words: 'lace table mat thread book retro vintage',
		href: 'https://www.gutenberg.org/ebooks/66065',
		by: 'American Thread Company',
		source: BOOK
	}
];

export const LINK_ENTRIES: Entry[] = LINKS.map(({ href, by, ...entry }) => ({
	source: `This pattern belongs to ${by}. It's free to read on their site.`,
	...entry,
	terms: 'US',
	link: { href, by }
}));
