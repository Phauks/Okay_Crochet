/**
 * How to make each stitch, and simple fabrics and shapes to make with them. Every lesson has a
 * small pattern to practise, written for this app, which the walkthrough and the 3D piece read
 * like any other pattern.
 *
 * The steps were checked against vogueknitting.com (Learn to Crochet: Basic Stitches) and
 * lionbrand.com (How to Crochet), and lemon peel against desertblossomcrafts.com, on 2026-12-26.
 * Neither of the first two describes half double crochet, increasing or decreasing. Bobbles, puffs
 * and popcorns were checked against sarahmaker.com and interweave.com the same day, and the granny
 * square against vogueknitting.com (Granny Square Basics) and purlsoho.com. Post stitches and
 * ribbing were checked against yarnspirations.com (Ultimate Guide to Crochet Post Stitches),
 * christacodesign.com and hearthookhome.com on 2026-12-27.
 */
import { grannySquare } from './granny.ts';
import { HOW_TO, howToBunch, howToPost, TOGETHER } from './english.ts';

export interface Lesson {
	id: string;
	kind: 'stitch' | 'fabric';
	name: string;
	/** What it's for, in a line. */
	what: string;
	/** What patterns call it, in US and UK terms. */
	short?: { us: string; uk: string; ukName?: string };
	steps: string[];
	practice: string;
}

const flat = (chains: number, stitch: string, from: string, up: string, rows: number) =>
	`Ch ${chains}.
Row 1: ${stitch} in ${from} ch from hook and in each ch across, turn. (12)
Rows 2-${rows}: ${up}, ${stitch} in each st across, turn. (12)`;

const SC_SQUARE = flat(13, 'sc', '2nd', 'Ch 1', 11);
const HDC_SQUARE = flat(14, 'hdc', '3rd', 'Ch 2', 8);
const DC_SQUARE = flat(15, 'dc', '4th', 'Ch 3 (does not count as a st)', 6);

const CIRCLE = `Rnd 1: 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: (1 sc, inc) x 6 (18)
Rnd 4: (2 sc, inc) x 6 (24)
Rnd 5: (3 sc, inc) x 6 (30)
Rnd 6: (4 sc, inc) x 6 (36)`;

/** Rows of post stitches between plain edges. `odd` is for Rows 3, 5 and so on. */
const posts = (even: string, odd: string) => `Ch 14.
Row 1: Dc in 3rd ch from hook and in each ch across, turn. (12)
Row 2: Ch 2, dc in first st, ${even}, dc in last st, turn. (12)
Row 3: Ch 2, dc in first st, ${odd}, dc in last st, turn. (12)
Row 4: Ch 2, dc in first st, ${even}, dc in last st, turn. (12)
Row 5: Ch 2, dc in first st, ${odd}, dc in last st. (12)`;

/** Bumps in every other row, with each lot between the ones before. */
const bumps = (stitch: string) => `Ch 14.
Row 1: Sc in 2nd ch from hook and in each ch across, turn. (13)
Row 2: Ch 1, 2 sc, (${stitch}, 3 sc) x 2, ${stitch}, 2 sc, turn. (13)
Row 3: Ch 1, sc in each st across, turn. (13)
Row 4: Ch 1, 4 sc, ${stitch}, 3 sc, ${stitch}, 4 sc, turn. (13)
Row 5: Ch 1, sc in each st across, turn. (13)
Row 6: Ch 1, 2 sc, (${stitch}, 3 sc) x 2, ${stitch}, 2 sc, turn. (13)
Row 7: Ch 1, sc in each st across. (13)`;

export const LESSONS: readonly Lesson[] = [
	{
		id: 'chain',
		kind: 'stitch',
		name: 'Chain',
		what: 'The first row of anything flat, and how you get up to height for a new row.',
		short: { us: 'ch', uk: 'ch' },
		steps: [
			'Put a slip knot on the hook. It never counts as a chain.',
			...HOW_TO.ch,
			'Keep the loops loose enough to get the hook back in.'
		],
		practice: 'Ch 12.'
	},
	{
		id: 'magic-ring',
		kind: 'stitch',
		name: 'Magic ring',
		what: 'A loop you pull shut, so a round piece starts with no hole.',
		short: { us: 'MR', uk: 'MR' },
		steps: [
			'Loop the yarn around two fingers, with the tail in front.',
			'Push the hook under the loop, catch the yarn and pull it back through.',
			'Chain 1 to hold it.',
			'Work the first round into the ring, over the tail as well.',
			'Pull the tail to close the hole.'
		],
		practice: 'Rnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)'
	},
	{
		id: 'slip-stitch',
		kind: 'stitch',
		name: 'Slip stitch',
		what: 'The flattest stitch. It joins a round, or moves you along without adding height.',
		short: { us: 'sl st', uk: 'ss' },
		steps: HOW_TO.slst,
		practice: `${flat(13, 'sc', '2nd', 'Ch 1', 4)}
Row 5: Sl st in each st across. (12)`
	},
	{
		id: 'single-crochet',
		kind: 'stitch',
		name: 'Single crochet',
		what: 'Short and firm. Most stuffed toys are made of it.',
		short: { us: 'sc', uk: 'dc', ukName: 'double crochet' },
		steps: HOW_TO.sc,
		practice: SC_SQUARE
	},
	{
		id: 'half-double-crochet',
		kind: 'stitch',
		name: 'Half double crochet',
		what: 'A little taller and softer than single crochet.',
		short: { us: 'hdc', uk: 'htr', ukName: 'half treble crochet' },
		steps: HOW_TO.hdc,
		practice: HDC_SQUARE
	},
	{
		id: 'double-crochet',
		kind: 'stitch',
		name: 'Double crochet',
		what: 'Tall and quick. Common in blankets and clothes.',
		short: { us: 'dc', uk: 'tr', ukName: 'treble crochet' },
		steps: HOW_TO.dc,
		practice: DC_SQUARE
	},
	{
		id: 'treble-crochet',
		kind: 'stitch',
		name: 'Treble crochet',
		what: 'Taller still, for open, floppy fabric.',
		short: { us: 'tr', uk: 'dtr', ukName: 'double treble crochet' },
		steps: HOW_TO.tr,
		practice: flat(16, 'tr', '5th', 'Ch 4 (does not count as a st)', 4)
	},
	{
		id: 'increase',
		kind: 'stitch',
		name: 'Increase',
		what: 'Two stitches in one place, to make the piece wider.',
		short: { us: 'inc', uk: 'inc' },
		steps: [
			'Work a stitch as usual.',
			'Push the hook into the same place again and work another.',
			'You now have 1 more stitch than before.'
		],
		practice: CIRCLE
	},
	{
		id: 'decrease',
		kind: 'stitch',
		name: 'Decrease',
		what: 'Two stitches joined into one, to make the piece narrower. Often just "dec".',
		short: { us: 'sc2tog', uk: 'dc2tog' },
		steps: TOGETHER,
		practice: `Rnd 1: 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: (1 sc, inc) x 6 (18)
Rnds 4-5: sc in each st around (18)
Rnd 6: (1 sc, dec) x 6 (12)
Rnd 7: dec x 6 (6)`
	},
	{
		id: 'bobble',
		kind: 'stitch',
		name: 'Bobble',
		what: 'A round bump that counts as 1 stitch. The pattern says how many stitches go in each. In rows it pops out at the back, so bobbles are made on the wrong side.',
		short: { us: 'bo', uk: 'bo' },
		steps: howToBunch({ kind: 'bobble', of: 5 }, 'dc'),
		practice: bumps('5-dc bobble')
	},
	{
		id: 'puff-stitch',
		kind: 'stitch',
		name: 'Puff stitch',
		what: 'A soft, smooth bump made of long loops. Keep them loose, so the hook goes through them all.',
		short: { us: 'ps', uk: 'ps' },
		steps: howToBunch({ kind: 'puff', of: 5 }, 'hdc'),
		practice: bumps('5-hdc puff')
	},
	{
		id: 'popcorn',
		kind: 'stitch',
		name: 'Popcorn',
		what: 'The boldest bump. Whole stitches folded into a cup that pops out towards you.',
		short: { us: 'pc', uk: 'pc' },
		steps: howToBunch({ kind: 'popcorn', of: 5 }, 'dc'),
		practice: `Rnd 1: 8 sc in MR, join. (8)
Rnd 2: Ch 1, *5-dc popcorn in next st, ch 2; rep from * around, join. (8 popcorns, 8 ch-2 sps)
Rnd 3: Ch 1, *sc in next popcorn, 3 sc in next ch-2 sp; rep from * around, join. (32)`
	},
	{
		id: 'front-post',
		kind: 'stitch',
		name: 'Front post stitch',
		what: 'Made around the stitch below instead of into its top, so it stands out towards you. Any stitch can be made this way. Double crochet is the usual one, and is shown here.',
		short: { us: 'FPdc', uk: 'FPtr', ukName: 'raised treble front' },
		steps: howToPost('front'),
		practice: posts('fpdc around next 10 sts', 'dc in next 10 sts')
	},
	{
		id: 'back-post',
		kind: 'stitch',
		name: 'Back post stitch',
		what: 'The same, but the hook goes in from the back, so the stitch stands out away from you.',
		short: { us: 'BPdc', uk: 'BPtr', ukName: 'raised treble back' },
		steps: howToPost('back'),
		practice: posts('bpdc around next 10 sts', 'dc in next 10 sts')
	},
	{
		id: 'firm-square',
		kind: 'fabric',
		name: 'Firm square',
		what: 'Single crochet, back and forth. Good for coasters, bags and dishcloths.',
		steps: [
			'Chain 1 more than the stitches you want.',
			'Skip the chain nearest the hook, then work 1 single crochet in each chain.',
			'Turn, chain 1, and work 1 single crochet in every stitch. Repeat until it is square.'
		],
		practice: SC_SQUARE
	},
	{
		id: 'soft-square',
		kind: 'fabric',
		name: 'Soft square',
		what: 'Double crochet, back and forth. It drapes, so it suits scarves and blankets.',
		steps: [
			'Chain 3 more than the stitches you want.',
			'Skip the 3 chains nearest the hook, then work 1 double crochet in each chain.',
			'Turn, chain 3, and work 1 double crochet in every stitch.',
			"Some patterns count the 3 chains as a stitch. This one doesn't, so there's less to keep track of."
		],
		practice: DC_SQUARE
	},
	{
		id: 'lemon-peel',
		kind: 'fabric',
		name: 'Lemon peel',
		what: 'Short and tall stitches in turn, for a pebbly texture that looks the same on both sides.',
		steps: [
			'Start with an even number of stitches and one row of single crochet.',
			'Work a single crochet, then a double crochet, all the way along.',
			'On the next row, a single crochet goes into each double and a double into each single.'
		],
		practice: `Ch 13.
Row 1: Sc in 2nd ch from hook and in each ch across, turn. (12)
Rows 2-9: Ch 1, *sc in next st, dc in next st; rep from * to end, turn. (12)`
	},
	{
		id: 'open-mesh',
		kind: 'fabric',
		name: 'Open mesh',
		what: 'Tall stitches with gaps between, for light scarves and market bags.',
		steps: [
			'Start with an odd number of stitches and one row of single crochet.',
			'Work a double crochet in the first stitch.',
			'Chain 1, skip a stitch, and work a double crochet in the next. Repeat to the end.',
			'On the next row, put the doubles on top of the doubles, so the gaps line up.'
		],
		practice: `Ch 14.
Row 1: Sc in 2nd ch from hook and in each ch across, turn. (13)
Rows 2-6: Ch 3 (does not count as a st), dc in next st, *ch 1, sk 1, dc in next st; rep from * to end, turn. (13)`
	},
	{
		id: 'ribbing',
		kind: 'fabric',
		name: 'Ribbing',
		what: 'Front and back post stitches in turn, for a thick, springy edge. Common on hats, cuffs and sweaters.',
		steps: [
			'Start with one row of double crochet, so there are posts to go around.',
			'Work a plain double crochet in the first and last stitch of every row, to keep the edges straight.',
			'In between, work a front post stitch, then a back post stitch, all the way along.',
			'After you turn, a stitch that stood out towards you stands out away from you. Work a front post stitch around each one that stands out towards you now, and a back post stitch around each one that sinks in.',
			'It pulls in and gets narrower as it grows, so make it a little wider than you need.'
		],
		practice: `Ch 14.
Row 1: Dc in 3rd ch from hook and in each ch across, turn. (12)
Rows 2-6: Ch 2, dc in first st, *fpdc around next st, bpdc around next st; rep from * to last st, dc in last st, turn. (12)`
	},
	{
		id: 'flat-circle',
		kind: 'fabric',
		name: 'Flat circle',
		what: 'The start of most hats, baskets and toys.',
		steps: [
			'Work 6 single crochets into a magic ring.',
			'Add 6 stitches in every round, spread evenly.',
			'Each round has 1 more plain stitch between the increases than the last.'
		],
		practice: CIRCLE
	},
	{
		id: 'granny-square',
		kind: 'fabric',
		name: 'Granny square',
		what: 'Groups of 3 double crochets with gaps between, made in rounds. Sew many together for a blanket, or keep one going.',
		steps: [
			'Work 4 groups of 3 double crochets into a ring, with 2 chains after each. Those chains are the corners.',
			'Slip stitch along to the first corner. Go under the chains, into the space, rather than into a stitch.',
			'In every corner, work 3 double crochets, 2 chains and 3 more double crochets.',
			'Along each side, work 3 double crochets in every space, with 1 chain between the groups.',
			'The first group of a round starts with 3 chains, which count as its first double crochet.'
		],
		practice: grannySquare(4)
	},
	{
		id: 'ball',
		kind: 'fabric',
		name: 'Ball',
		what: 'A circle that grows, stays the same, then shrinks. Toys are mostly this.',
		steps: [
			'Work a flat circle until it is as wide as you want.',
			'Work rounds with no increases to build the sides.',
			'Take away 6 stitches in every round, stuffing it before the hole gets small.'
		],
		practice: `Rnd 1: 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: (1 sc, inc) x 6 (18)
Rnd 4: (2 sc, inc) x 6 (24)
Rnds 5-8: sc in each st around (24)
Rnd 9: (2 sc, dec) x 6 (18)
Rnd 10: (1 sc, dec) x 6 (12)
Rnd 11: dec x 6 (6)`
	}
];
