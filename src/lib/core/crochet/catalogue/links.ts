/**
 * Free patterns on other sites. Only facts about each are kept here, never its words or photos,
 * which belong to whoever made it. Every page was opened and checked on 2026-12-26.
 */
import type { Entry } from '../../library/entry.ts';

type Link = Omit<Entry, 'source' | 'text' | 'terms' | 'link'> & {
	href: string;
	by: string;
	source?: string;
	/** The app shouldn't offer to read it: it's a book or a separate file, or its maker asks apps not to. */
	unread?: boolean;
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
		by: 'Yarnspirations',
		unread: true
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
		by: 'Yarnspirations',
		unread: true
	},
	{
		id: 'link-mimuu-fox',
		name: 'Mimuu Fox',
		what: 'A little fox doll with a hood and tail.',
		groups: ['Toys'],
		level: 'Medium',
		words: 'animal plush',
		size: '7.5 inches tall',
		needs: ['Super bulky chenille yarn', 'Super bulky faux fur yarn', '6 mm hook'],
		href: 'https://www.sweetsofties.com/2025/07/mimuu-fox.html',
		by: 'Sweet Softies',
		unread: true
	},
	{
		id: 'link-mimuu-moth',
		name: 'Mimuu Moth',
		what: 'A moth doll with antennae and wings.',
		groups: ['Toys'],
		level: 'Medium',
		words: 'insect bug butterfly plush',
		size: '7 inches tall',
		needs: ['Super bulky chenille yarn', 'Super bulky faux fur yarn', '6 mm hook'],
		href: 'https://www.sweetsofties.com/2025/07/mimuu-moth.html',
		by: 'Sweet Softies',
		unread: true
	},
	{
		id: 'link-candy-fish',
		name: 'Candy Fish',
		what: 'A small fish with no sewing.',
		groups: ['Toys'],
		level: 'Easy',
		words: 'sea ocean animal keychain',
		size: '3.75 inches long',
		needs: ['Worsted yarn', '2.25 mm hook'],
		href: 'https://www.sweetsofties.com/2024/04/candy-fish.html',
		by: 'Sweet Softies',
		unread: true
	},
	{
		id: 'link-donkey',
		name: 'Crochet donkey',
		what: 'A pair of gray stuffed donkeys, one big and one small.',
		groups: ['Toys'],
		level: 'Medium',
		words: 'animal farm horse grey',
		size: '14 and 11.5 inches tall',
		needs: ['Double knit yarn for the big one, sport for the small one', '2.5 mm hook'],
		href: 'https://www.craftpassion.com/donkey-amigurumi-crochet-pattern/',
		by: 'Craft Passion'
	},
	{
		id: 'link-raccoon',
		name: 'Raccoon',
		what: 'A gray raccoon toy. Some readers there say the counts are off in a few rounds.',
		groups: ['Toys'],
		level: 'Easy',
		words: 'animal woodland grey',
		size: '7 inches tall',
		needs: ['Worsted yarn in light gray, dark gray and white', '4 mm hook'],
		href: 'https://stringydingding.com/raccoon-amigurumi-free-crochet-pattern/',
		by: 'StringyDingDing'
	},
	{
		id: 'link-turkey-coasters',
		name: 'Turkey coasters',
		what: 'A turkey that works as a coaster or an ornament.',
		groups: ['Holidays', 'Home'],
		level: 'Easy',
		words: 'thanksgiving bird autumn fall decoration',
		size: '6.5 by 5.5 inches',
		needs: ['Baby yarn in 5 or 6 colors', '3 mm hook'],
		href: 'https://www.craftpassion.com/crochet-turkey-coasters-and-ornaments/',
		by: 'Craft Passion'
	},
	{
		id: 'link-adult-beanie',
		name: 'Adult beanie',
		what: 'A plain beanie for a teenager or adult.',
		groups: ['To wear'],
		words: 'hat cap winter',
		needs: ['Worsted yarn', '4.5 mm hook'],
		href: 'https://thecrochetcrowd.com/adultbeaniehat/',
		by: 'The Crochet Crowd'
	},
	{
		id: 'link-final-frost',
		name: 'Final Frost beanie',
		what: 'A textured beanie with a pompom you can leave off.',
		groups: ['To wear'],
		words: 'hat cap winter',
		size: 'Small and large',
		needs: ['Medium yarn', '5.5 mm hook'],
		href: 'https://www.mooglyblog.com/final-frost-beanie/',
		by: 'Moogly'
	},
	{
		id: 'link-drexel',
		name: 'Drexel beanie',
		what: 'A slouchy beanie with a bobbly texture.',
		groups: ['To wear'],
		words: 'hat cap winter bobble',
		size: 'Fits a head 20 to 23 inches around',
		needs: ['Bulky yarn', '6 mm hook, and 5 mm for the brim'],
		href: 'https://tlycblog.com/drexel-beanie-free-crochet-pattern/',
		by: 'TL Yarn Crafts'
	},
	{
		id: 'link-woven-warmth',
		name: 'Woven Warmth scarf',
		what: 'A long, medium-weight scarf.',
		groups: ['To wear'],
		words: 'winter neck',
		size: '6 inches wide and 65 to 70 inches long',
		needs: ['Medium yarn, 360 yards', '6.5 mm hook'],
		href: 'https://www.mooglyblog.com/woven-warmth-crochet-scarf/',
		by: 'Moogly'
	},
	{
		id: 'link-flower-coasters',
		name: 'Flower coasters',
		what: 'A coaster shaped like a flower.',
		groups: ['Home', 'Food and plants'],
		words: 'kitchen mug table',
		needs: ['Cotton yarn', '4.25 mm hook'],
		href: 'https://1dogwoof.com/flower-coasters-pattern/',
		by: 'One Dog Woof'
	},
	{
		id: 'link-mandala-flower',
		name: 'Mandala flower',
		what: 'A flower mandala for a coaster or a patch.',
		groups: ['Home', 'Food and plants'],
		words: 'applique motif scraps',
		size: 'About 4 inches across',
		needs: ['Worsted yarn', '4 mm hook'],
		href: 'https://www.crochet365knittoo.com/crochet-mandala-flower/',
		by: 'Crochet 365 Knit Too'
	},
	{
		id: 'link-farmhouse-coasters',
		name: 'Floral Farmhouse coasters',
		what: 'A round cotton coaster with a flower in it.',
		groups: ['Home'],
		words: 'kitchen mug table',
		size: 'About 5 inches across',
		needs: ['Medium cotton yarn', '5 mm hook'],
		href: 'https://www.mooglyblog.com/floral-farmhouse-crochet-coasters/',
		by: 'Moogly'
	},
	{
		id: 'link-coaster-box',
		name: 'Coaster box with a lid',
		what: 'A round box with a lid, for keeping coasters in.',
		groups: ['Home'],
		words: 'storage basket container',
		size: 'About 4 inches across and 2 inches tall',
		needs: ['Worsted cotton yarn', '4 mm hook'],
		href: 'https://www.crochet365knittoo.com/crochet-coaster-box-with-lid/',
		by: 'Crochet 365 Knit Too'
	},
	{
		id: 'link-vintage-stoles',
		name: 'Stoles and shawls',
		what: 'A 1951 booklet of stoles and shawls, some crocheted and some knitted.',
		groups: ['To wear'],
		words: 'wrap lace scarf book retro',
		href: 'https://www.gutenberg.org/ebooks/68967',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-afghans',
		name: 'Beautiful, beautiful afghans',
		what: 'A vintage booklet of afghans, granny squares and chevrons among them.',
		groups: ['Home'],
		words: 'blanket throw granny square book retro',
		href: 'https://www.gutenberg.org/ebooks/62847',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-chair-backs',
		name: 'Chair backs',
		what: 'A 1947 booklet of lacy covers for chair backs and arms.',
		groups: ['Home'],
		words: 'lace doily pineapple book retro',
		href: 'https://www.gutenberg.org/ebooks/69043',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-ruffled-doilies',
		name: 'Ruffled doilies',
		what: 'A vintage booklet of doilies with ruffled edges.',
		groups: ['Home'],
		words: 'lace table mat thread book retro',
		href: 'https://www.gutenberg.org/ebooks/62486',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-aunt-lydia',
		name: "Aunt Lydia's designs",
		what: 'A vintage booklet of belts, ponchos, pillows and bags, some crocheted and some knitted.',
		groups: ['To wear', 'Home'],
		words: 'cushion purse book retro',
		href: 'https://www.gutenberg.org/ebooks/66334',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-tablecloths',
		name: 'New tablecloths',
		what: 'A vintage booklet of crocheted tablecloths.',
		groups: ['Home'],
		words: 'lace table thread book retro',
		href: 'https://www.gutenberg.org/ebooks/62805',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-edgings',
		name: 'Edgings',
		what: 'A vintage booklet of lace edgings to sew onto things.',
		groups: ['Home'],
		words: 'lace trim border thread book retro',
		href: 'https://www.gutenberg.org/ebooks/62485',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-boutique',
		name: 'Knitted and crocheted boutique',
		what: 'A vintage booklet with a scarf, a beret, hats, socks and a bolero.',
		groups: ['To wear'],
		words: 'hat snood stockings book retro',
		href: 'https://www.gutenberg.org/ebooks/62882',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-rugs',
		name: 'Crocheted rugs',
		what: 'A vintage booklet of rug patterns.',
		groups: ['Home'],
		words: 'mat floor carpet book retro',
		href: 'https://www.gutenberg.org/ebooks/60350',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-fairs',
		name: 'Suggestions for fairs and bazaars',
		what: 'A vintage booklet of small things to make and sell.',
		groups: ['Home'],
		words: 'craft fair gifts book retro',
		href: 'https://www.gutenberg.org/ebooks/62190',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	},
	{
		id: 'link-vintage-doilies',
		name: 'Doily bouquet',
		what: 'A booklet of lacy doilies from 1950.',
		groups: ['Home'],
		words: 'lace table mat thread book retro vintage',
		href: 'https://www.gutenberg.org/ebooks/66065',
		by: 'American Thread Company',
		source: BOOK,
		unread: true
	}
];

export const LINK_ENTRIES: Entry[] = LINKS.map(({ href, by, unread, ...entry }) => ({
	source: `This pattern belongs to ${by}. It's free to read on their site.`,
	...entry,
	terms: 'US',
	link: { href, by, ...(unread && { unread }) }
}));
