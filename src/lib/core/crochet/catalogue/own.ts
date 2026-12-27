/**
 * Patterns written for this app, so they can be given to anyone. The counts are checked by the
 * tests; nobody has crocheted them yet, and `source` says so.
 */
import type { Entry } from '../../library/entry.ts';
import type { Vec } from '../shape.ts';
import type { Bead, Finished } from './finished.ts';
import { grannySquare } from '../granny.ts';
import { page, rounds } from './rounds.ts';

const SOURCE =
	'Written for Okay Crochet, free to use. The app has checked every stitch count, but nobody has made this one yet, so tell us if a step is unclear.';
const STUFF = 'Stuff it firmly, then close the hole and fasten off.';
const SEW = 'Fasten off, leaving a long tail for sewing.';
const TOY = ['Medium (worsted) yarn', '3.5 mm hook', 'Toy stuffing', 'Yarn needle'];
const FLAT_FROM: Vec = [0.12, 0.2, 1];

const eyes = (x: number, y: number, z: number, size = 0.55): Bead[] =>
	[-x, x].map((s) => ({ at: [s, y, z], size, colour: '#2a2430' }));

const BOBBLE =
	'Bobble: [yo, insert hook in st, yo and pull up a loop, yo and pull through 2 loops] 5 times in same st, yo and pull through all 6 loops.';

/** Rows of bobbles, each between the ones below, with a plain row after every one. */
function bobbleRows(rows: number): string {
	const row = (n: number) =>
		n % 2
			? 'sc in each st across'
			: n % 4
				? 'sc in next 3 sts, *bobble in next st, sc in next 3 sts; rep from * across'
				: 'sc in next st, *bobble in next st, sc in next 3 sts; rep from * 3 more times, bobble in next st, sc in next st';
	const lines = Array.from({ length: rows - 1 }, (_, i) => {
		const last = i + 2 === rows;
		return `Row ${i + 2}: Ch 1, ${row(i + 2)}${last ? '' : ', turn'}. (19)${last ? '. Fasten off and weave in the ends.' : ''}`;
	});
	return `${BOBBLE}\nCh 20.\nRow 1: With A, sc in 2nd ch from hook and in each ch across, turn. (19)\n${lines.join('\n')}`;
}

/** A ball a little longer than it's wide, with a bobble in every other stitch of every other round. */
const FLEECE = [
	BOBBLE,
	'Rnd 1: With A, 6 sc in MR (6)',
	'Rnd 2: (inc) x 6 (12)',
	'Rnd 3: (1 sc, inc) x 6 (18)',
	'Rnd 4: (sc, bobble) x 9 (18)',
	'Rnd 5: (2 sc, inc) x 6 (24)',
	'Rnd 6: (sc, bobble) x 12 (24)',
	'Rnd 7: (3 sc, inc) x 6 (30)',
	'Rnd 8: (sc, bobble) x 15 (30)',
	'Rnd 9: (4 sc, inc) x 6 (36)',
	...[10, 12, 14, 16].flatMap((n) => [
		`Rnd ${n}: (${n % 4 ? 'sc, bobble' : 'bobble, sc'}) x 18 (36)`,
		...(n < 16 ? [`Rnd ${n + 1}: sc in each st around (36)`] : [])
	]),
	'Rnd 17: (4 sc, dec) x 6 (30)',
	'Rnd 18: (sc, bobble) x 15 (30)',
	'Rnd 19: (3 sc, dec) x 6 (24)',
	'Rnd 20: (sc, bobble) x 12 (24)',
	'Rnd 21: (2 sc, dec) x 6 (18)',
	'Rnd 22: (1 sc, dec) x 6 (12)',
	`Rnd 23: (dec) x 6 (6). ${STUFF}`
].join('\n');

type Own = Omit<Entry, 'source' | 'terms'> & { text: string; finished?: Finished };

const OWN: Own[] = [
	{
		id: 'toadstool-pair',
		name: 'Red toadstool',
		what: 'A round red cap on a cream stem.',
		groups: ['Toys', 'Food and plants'],
		words: 'mushroom fungus forest autumn fall',
		size: 'About 3 inches tall',
		needs: TOY,
		text: page(
			{ A: 'red', B: 'cream' },
			[
				[
					'Cap',
					rounds([6, 12, 18, 24, 30, 36, [36, 4], 30, 24, 18], {
						yarn: 'A',
						last: 'Stuff it lightly and fasten off.'
					})
				],
				[
					'Stem',
					rounds([6, 12, 18, [18, 2], 12, [12, 6]], { yarn: 'B', last: `Stuff it firmly. ${SEW}` })
				]
			],
			[
				'Push the open end of the stem into the hole under the cap.',
				'Sew all the way around the join.'
			]
		),
		finished: {
			parts: [
				{ at: [0, 4.2, 0], squash: [1, 0.9, 1] },
				{ at: [0, -3.2, 0], turn: [180, 0, 0] }
			],
			from: [0.3, 0.25, 1]
		}
	},
	{
		id: 'chick',
		name: 'Little chick',
		what: 'A round yellow chick with stubby wings.',
		groups: ['Toys', 'Holidays', 'Baby'],
		words: 'chicken bird easter spring animal',
		size: 'About 2.5 inches tall',
		needs: [...TOY, 'Two 6 mm safety eyes, or black yarn to sew them'],
		text: page(
			{ A: 'yellow', B: 'orange' },
			[
				['Body', rounds([6, 12, 18, 24, 30, [30, 6], 24, 18, 12, 6], { yarn: 'A', last: STUFF })],
				['Wings (make 2)', rounds([6, 12, [12, 3]], { yarn: 'A', last: `Press flat. ${SEW}` })],
				['Beak', rounds([4, 4, 8], { yarn: 'B', last: SEW })]
			],
			[
				'Put the eyes in between rounds 6 and 7 of the body, 6 stitches apart, before you close it.',
				'Sew the beak between the eyes.',
				'Sew a wing to each side.'
			]
		),
		finished: {
			parts: [
				{},
				{ at: [-5.9, -0.6, 0.4], turn: [0, 0, 100], squash: [1.1, 0.7, 1.1] },
				{ at: [5.9, -0.6, 0.4], turn: [0, 0, -100], squash: [1.1, 0.7, 1.1] },
				{ at: [0, 0.7, 6.5], turn: [90, 0, 0] }
			],
			beads: eyes(2.1, 2, 5.4)
		}
	},
	{
		id: 'bear',
		name: 'Sitting bear',
		what: 'A brown bear with a cream nose, sitting down.',
		groups: ['Toys', 'Baby'],
		words: 'teddy animal',
		size: 'About 5 inches tall',
		needs: [...TOY, 'Two 8 mm safety eyes, or black yarn to sew them'],
		text: page(
			{ A: 'brown', B: 'cream' },
			[
				[
					'Head',
					rounds([6, 12, 18, 24, 30, 36, [36, 6], 30, 24, 18, 12, 6], { yarn: 'A', last: STUFF })
				],
				[
					'Body',
					rounds([6, 12, 18, 24, 30, [30, 7], 24, 18], {
						yarn: 'A',
						last: `Stuff it firmly. ${SEW}`
					})
				],
				['Nose', rounds([6, 12, 18, 18], { yarn: 'B', last: SEW })],
				[
					'Ears (make 2)',
					rounds([6, 12, 18, [18, 2]], { yarn: 'A', last: `Don't stuff them. ${SEW}` })
				],
				[
					'Arms (make 2)',
					rounds([6, 12, [12, 7]], { yarn: 'A', last: `Stuff the end lightly. ${SEW}` })
				],
				['Legs (make 2)', rounds([6, 12, 18, [18, 6]], { yarn: 'A', last: `Stuff them. ${SEW}` })]
			],
			[
				'Sew the nose to the front of the head, and put the eyes just above it.',
				'Sew the ears to the top of the head.',
				'Sew the open end of the body under the head.',
				'Sew an arm to each side, just under the head.',
				'Sew the legs to the front of the body, pointing forwards.'
			]
		),
		finished: {
			parts: [
				{ at: [0, 6, 0] },
				{ at: [0, -4.5, 0], turn: [180, 0, 0] },
				{ at: [0, 4.6, 7.3], turn: [90, 0, 0], squash: [1, 2, 0.85] },
				{ at: [-5.1, 11.2, 0], turn: [0, 0, 38], squash: [1, 1, 0.5] },
				{ at: [5.1, 11.2, 0], turn: [0, 0, -38], squash: [1, 1, 0.5] },
				{ at: [-7, -3.4, 1.8], turn: [-30, 0, 150] },
				{ at: [7, -3.4, 1.8], turn: [-30, 0, -150] },
				{ at: [-4, -7.6, 6.2], turn: [90, -18, 0] },
				{ at: [4, -7.6, 6.2], turn: [90, 18, 0] }
			],
			beads: [...eyes(2.7, 7.8, 6.9, 0.7), { at: [0, 5.5, 8.7], size: 0.85, colour: '#2a2430' }],
			from: [0.35, 0.22, 1]
		}
	},
	{
		id: 'bunny',
		name: 'Long-eared bunny',
		what: 'A gray bunny with tall ears and a white tail.',
		groups: ['Toys', 'Holidays', 'Baby'],
		words: 'rabbit easter animal hare grey',
		size: 'About 6 inches tall with its ears',
		needs: [...TOY, 'Two 8 mm safety eyes, or black yarn to sew them'],
		text: page(
			{ A: 'gray', B: 'white' },
			[
				['Head', rounds([6, 12, 18, 24, 30, [30, 6], 24, 18, 12, 6], { yarn: 'A', last: STUFF })],
				[
					'Body',
					rounds([6, 12, 18, 24, 30, 36, [36, 5], 30, [30, 2], 24, 18], {
						yarn: 'A',
						last: `Stuff it firmly. ${SEW}`
					})
				],
				[
					'Ears (make 2)',
					rounds([6, 12, [12, 10], 6], { yarn: 'A', last: `Don't stuff them. Press flat. ${SEW}` })
				],
				[
					'Feet (make 2)',
					rounds([6, 12, [12, 4], 6], { yarn: 'B', last: `Stuff them lightly. ${SEW}` })
				],
				['Tail', rounds([6, 12, 12, 6], { yarn: 'B', last: SEW })]
			],
			[
				'Put the eyes in the head between rounds 7 and 8, 7 stitches apart, before you close it.',
				'Sew the ears to the top of the head.',
				'Sew the open end of the body under the head.',
				'Sew the feet under the front of the body and the tail to the back.'
			]
		),
		finished: {
			parts: [
				{ at: [0, 5.6, 0] },
				{ at: [0, -5, 0], turn: [180, 0, 0] },
				{ at: [-2.5, 14.8, 0], turn: [0, 0, 9], squash: [1.15, 1, 0.55] },
				{ at: [2.5, 14.8, 0], turn: [0, 0, -9], squash: [1.15, 1, 0.55] },
				{ at: [-3.3, -9.6, 7], turn: [90, -10, 0] },
				{ at: [3.3, -9.6, 7], turn: [90, 10, 0] },
				{ at: [0, -7.5, -7.6], turn: [-90, 0, 0] }
			],
			beads: [...eyes(2.2, 6.7, 5.6, 0.65), { at: [0, 5, 6.2], size: 0.5, colour: '#e88fa6' }],
			from: [0.35, 0.18, 1]
		}
	},
	{
		id: 'cat',
		name: 'Loaf cat',
		what: 'An orange cat curled into a loaf, with a long tail.',
		groups: ['Toys'],
		words: 'kitten kitty animal ginger pet',
		size: 'About 3 inches long',
		needs: [...TOY, 'Two 6 mm safety eyes, or black yarn to sew them'],
		text: page(
			{ A: 'orange' },
			[
				[
					'Body',
					rounds([6, 12, 18, 24, 30, 36, [36, 13], 30, 24, 18, 12, 6], { yarn: 'A', last: STUFF })
				],
				['Ears (make 2)', rounds([4, 8, 12, 16, 16], { yarn: 'A', last: `Press flat. ${SEW}` })],
				['Tail', rounds([6, [6, 13]], { yarn: 'A', last: `Don't stuff it. ${SEW}` })]
			],
			[
				'Put the eyes in the front, on round 4, 6 stitches apart, before you close the body.',
				'Sew the ears above the eyes.',
				'Sew the tail to the back and curl it around one side.'
			]
		),
		finished: {
			parts: [
				{ turn: [90, 0, 0], squash: [1, 1, 0.85] },
				{ at: [-4, 7.6, 6], turn: [0, 0, 18], squash: [1, 1.7, 0.45] },
				{ at: [4, 7.6, 6], turn: [0, 0, -18], squash: [1, 1.7, 0.45] },
				{ at: [7.7, -4, -1], turn: [90, 0, 0] }
			],
			beads: [...eyes(2.6, 2.2, 10.2, 0.75), { at: [0, 0.6, 10.9], size: 0.5, colour: '#e88fa6' }],
			from: [0.4, 0.25, 1]
		}
	},
	{
		id: 'whale',
		name: 'Blue whale',
		what: 'A round blue whale with a wide tail.',
		groups: ['Toys', 'Baby'],
		words: 'sea ocean fish animal bath',
		size: 'About 4 inches long',
		needs: [...TOY, 'Two 8 mm safety eyes, or black yarn to sew them'],
		text: page(
			{ A: 'blue' },
			[
				[
					'Body',
					rounds(
						[6, 12, 18, 24, 30, 36, [36, 6], 30, [30, 2], 24, [24, 2], 18, [18, 2], 12, [12, 2], 6],
						{ yarn: 'A', last: STUFF }
					)
				],
				[
					'Tail fins (make 2)',
					rounds([6, 12, [12, 5], 6], { yarn: 'A', last: `Press flat. ${SEW}` })
				],
				['Side fins (make 2)', rounds([6, 12, [12, 2]], { yarn: 'A', last: `Press flat. ${SEW}` })]
			],
			[
				'Put an eye on each side of the body on round 7, before you close it.',
				'Sew the two tail fins to the narrow end, side by side.',
				'Sew a side fin under each eye.'
			]
		),
		finished: {
			parts: [
				{ turn: [90, 0, 0] },
				{ at: [-3, 0.6, -14.4], turn: [0, -35, 90], squash: [0.5, 1.2, 1.4] },
				{ at: [3, 0.6, -14.4], turn: [0, 35, -90], squash: [0.5, 1.2, 1.4] },
				{ at: [-7.5, -3.4, 1.5], turn: [0, 0, 118], squash: [0.6, 1.3, 1.1] },
				{ at: [7.5, -3.4, 1.5], turn: [0, 0, -118], squash: [0.6, 1.3, 1.1] }
			],
			beads: eyes(7, 1.2, 5.6, 0.75),
			from: [1, 0.75, 0.55]
		}
	},
	{
		id: 'octopus',
		name: 'Purple octopus',
		what: 'A round head on eight short legs.',
		groups: ['Toys', 'Baby'],
		words: 'sea ocean animal squid jellyfish',
		size: 'About 3.5 inches across',
		needs: [...TOY, 'Two 8 mm safety eyes, or black yarn to sew them'],
		text: page(
			{ A: 'purple' },
			[
				[
					'Head',
					rounds([6, 12, 18, 24, 30, 36, [36, 7], 30, 24, 18, 12, 6], { yarn: 'A', last: STUFF })
				],
				[
					'Legs (make 8)',
					rounds([6, 9, [9, 8]], { yarn: 'A', last: `Stuff the end lightly. ${SEW}` })
				]
			],
			[
				'Put the eyes in between rounds 10 and 11 of the head, 7 stitches apart, before you close it.',
				'Sew the legs in a ring under the head, touching each other.'
			]
		),
		finished: {
			parts: [
				{ at: [0, 5, 0] },
				...Array.from({ length: 8 }, (_, i) => {
					const a = ((i + 0.5) / 8) * 2 * Math.PI;
					return {
						at: [8 * Math.sin(a), -2, 8 * Math.cos(a)] as Vec,
						turn: [108, (a * 180) / Math.PI, 0] as Vec
					};
				})
			],
			beads: eyes(2.8, 4.4, 7.2, 0.8),
			from: [0.25, 0.42, 1]
		}
	},
	{
		id: 'ladybug',
		name: 'Ladybug',
		what: 'A red shell with black spots and a black head.',
		groups: ['Toys'],
		words: 'ladybird beetle insect bug garden spring',
		size: 'About 2.5 inches long',
		needs: [...TOY, 'Two 6 mm safety eyes'],
		text: page(
			{ A: 'red', B: 'black' },
			[
				['Shell', rounds([6, 12, 18, 24, 30, 36, [36, 4]], { yarn: 'A', last: SEW })],
				['Underside', rounds([6, 12, 18, 24, 30, 36], { yarn: 'B', last: SEW })],
				['Head', rounds([6, 12, 18, [18, 3], 12], { yarn: 'B', last: `Stuff it. ${SEW}` })],
				['Spots (make 5)', rounds([6], { yarn: 'B', last: SEW })]
			],
			[
				'Sew the spots to the shell.',
				'Sew the underside to the edge of the shell, stuffing it before you close it.',
				'Sew the head to the front and add the eyes.'
			]
		),
		finished: {
			parts: [
				{ at: [0, 1, 0], squash: [1, 1.05, 1.08] },
				{ at: [0, -2.6, 0], squash: [1, 0.3, 1.08] },
				{ at: [0, -0.4, 6.8], turn: [90, 0, 0] },
				{ at: [0, 4.6, 0.6] },
				{ at: [-3.6, 2.9, 2.2], turn: [0, 0, 48] },
				{ at: [3.6, 2.9, 2.2], turn: [0, 0, -48] },
				{ at: [-3.4, 3, -2.6], turn: [0, 0, 48] },
				{ at: [3.4, 3, -2.6], turn: [0, 0, -48] }
			],
			beads: [-1.6, 1.6].map((x) => ({ at: [x, 1.2, 9], size: 0.6, colour: '#ffffff' })),
			from: [0.6, 0.75, 1]
		}
	},
	{
		id: 'juggling-ball',
		name: 'Juggling ball',
		what: 'A firm green ball. Make three to juggle.',
		groups: ['Toys'],
		words: 'round sphere hacky sack first project game',
		size: 'About 2.5 inches across',
		needs: [...TOY.slice(0, 2), 'Toy stuffing, or dried beans in a small cloth bag', 'Yarn needle'],
		text: page({ A: 'green' }, [
			[
				'Ball',
				rounds([6, 12, 18, 24, 30, 36, [36, 6], 30, 24, 18, 12, 6], { yarn: 'A', last: STUFF })
			]
		])
	},
	{
		id: 'strawberry',
		name: 'Strawberry',
		what: 'A plump strawberry with a green top.',
		groups: ['Food and plants', 'Toys'],
		words: 'fruit berry play food summer kitchen',
		size: 'About 2 inches tall',
		needs: TOY,
		text: page(
			{ A: 'red', B: 'green' },
			[
				[
					'Berry',
					rounds([6, 6, 12, 12, 18, 18, 24, [24, 4], 18, 12, 6], { yarn: 'A', last: STUFF })
				],
				['Leaves', rounds([6, 12, 18], { yarn: 'B', last: SEW })],
				['Stalk', rounds([4, [4, 3]], { yarn: 'B', last: SEW })]
			],
			[
				'The berry starts at its point. Sew the leaves over the wide end.',
				'Sew the stalk to the middle of the leaves.',
				'Sew on small yellow stitches for seeds, if you like.'
			]
		),
		finished: {
			parts: [
				{ turn: [180, 0, 0] },
				{ at: [0, 4.9, 0], squash: [1.15, 1, 1.15] },
				{ at: [0, 6.6, 0] }
			],
			beads: [
				[-1.7, 1.4, 4.1],
				[1.7, 1.4, 4.1],
				[0, -0.4, 4.2],
				[-1.4, -2.4, 3],
				[1.4, -2.4, 3],
				[3.6, -0.4, 2],
				[-3.6, -0.4, 2],
				[0, 2.8, 4.5]
			].map((at) => ({ at: at as Vec, size: 0.28, colour: '#ffe07a' })),
			from: [0.2, 0.4, 1]
		}
	},
	{
		id: 'carrot',
		name: 'Carrot',
		what: 'A long orange carrot with leafy green stalks.',
		groups: ['Food and plants', 'Toys', 'Holidays'],
		words: 'vegetable play food easter kitchen garden',
		size: 'About 5 inches long',
		needs: TOY,
		text: page(
			{ A: 'orange', B: 'green' },
			[
				[
					'Root',
					rounds([6, [6, 2], 9, [9, 3], 12, [12, 3], 15, [15, 3], 18, [18, 3], 12, 6], {
						yarn: 'A',
						last: STUFF
					})
				],
				['Stalks (make 3)', rounds([4, [4, 7]], { yarn: 'B', last: SEW })]
			],
			['The root starts at its point. Sew the three stalks to the middle of the wide end.']
		),
		finished: {
			parts: [
				{ at: [0, -3, 0], turn: [180, 0, 0] },
				{ at: [-1.4, 7.5, 0], turn: [0, 0, 20] },
				{ at: [0, 8, 0] },
				{ at: [1.4, 7.5, 0], turn: [0, 0, -20] }
			],
			from: [0.2, 0.25, 1]
		}
	},
	{
		id: 'cactus',
		name: 'Cactus in a pot',
		what: 'A green cactus with two arms and a pink flower, in a brown pot.',
		groups: ['Food and plants', 'Home'],
		words: 'plant succulent desk decoration gift',
		size: 'About 5 inches tall',
		needs: TOY,
		text: page(
			{ A: 'green', B: 'brown', C: 'pink' },
			[
				[
					'Cactus',
					rounds([6, 12, 18, 18, 24, [24, 11]], { yarn: 'A', last: `Stuff it firmly. ${SEW}` })
				],
				['Arms (make 2)', rounds([6, 12, [12, 5]], { yarn: 'A', last: `Stuff them. ${SEW}` })],
				['Pot', rounds([6, 12, 18, 24, 30, [30, 7], 36, 36], { yarn: 'B', last: 'Fasten off.' })],
				['Soil', rounds([6, 12, 18, 24, 30], { yarn: 'B', last: SEW })],
				['Flower', rounds([5, 10], { yarn: 'C', last: SEW })]
			],
			[
				'Stuff the pot and sew the soil inside its top edge.',
				'Sew the cactus to the middle of the soil.',
				'Sew an arm to each side, one higher than the other.',
				'Sew the flower on top.'
			]
		),
		finished: {
			parts: [
				{ at: [0, 4, 0] },
				{ at: [-5.4, 2.6, 0], turn: [0, 0, 38] },
				{ at: [5.4, 4.6, 0], turn: [0, 0, -38] },
				{ at: [0, -6.4, 0], turn: [180, 0, 0] },
				{ at: [0, -3, 0] },
				{ at: [0.8, 10.3, 0.8], turn: [14, 0, -10], squash: [1.2, 1.4, 1.2] }
			],
			from: [0.25, 0.35, 1]
		}
	},
	{
		id: 'pumpkin',
		name: 'Pumpkin',
		what: 'A squat orange pumpkin with a green stalk.',
		groups: ['Holidays', 'Food and plants', 'Home'],
		words: 'halloween thanksgiving autumn fall vegetable decoration',
		size: 'About 3 inches across',
		needs: TOY,
		text: page(
			{ A: 'orange', B: 'green' },
			[
				[
					'Pumpkin',
					rounds([6, 12, 18, 24, 30, 36, 42, [42, 8], 36, 30, 24, 18, 12, 6], {
						yarn: 'A',
						last: STUFF
					})
				],
				['Stalk', rounds([6, [6, 4]], { yarn: 'B', last: SEW })]
			],
			[
				'Thread a long piece of orange yarn through the middle from top to bottom, and pull it tight to flatten the pumpkin.',
				'Wrap the yarn around the outside and back through the middle 6 times, to make the ridges.',
				'Sew the stalk on top.'
			]
		),
		finished: {
			parts: [{ squash: [1.08, 0.78, 1.08] }, { at: [0, 8, 0], turn: [0, 0, 8] }],
			from: [0.3, 0.45, 1]
		}
	},
	{
		id: 'snowman',
		name: 'Snowman',
		what: 'Two white snowballs with a carrot nose and coal buttons.',
		groups: ['Holidays', 'Toys'],
		words: 'christmas winter snow decoration',
		size: 'About 4.5 inches tall',
		needs: [...TOY, 'Black yarn or small buttons for the face and front'],
		text: page(
			{ A: 'white', B: 'orange', C: 'red' },
			[
				['Head', rounds([6, 12, 18, 24, 30, [30, 5], 24, 18, 12, 6], { yarn: 'A', last: STUFF })],
				[
					'Body',
					rounds([6, 12, 18, 24, 30, 36, 42, [42, 7], 36, 30, 24, 18], {
						yarn: 'A',
						last: `Stuff it firmly. ${SEW}`
					})
				],
				['Nose', rounds([4, 4, 6, 6], { yarn: 'B', last: SEW })],
				['Hat', rounds([6, 12, 18, 24, [24, 3], 30, 36], { yarn: 'C', last: SEW })]
			],
			[
				'Sew the open end of the body under the head.',
				'Sew the nose to the middle of the face.',
				'Sew on the eyes, and three buttons down the front.',
				'Sew the hat on top.'
			]
		),
		finished: {
			parts: [
				{ at: [0, 6.2, 0] },
				{ at: [0, -5.2, 0], turn: [180, 0, 0] },
				{ at: [0, 6.2, 7], turn: [90, 0, 0] },
				{ at: [0, 11.4, 0], turn: [-6, 0, 5] }
			],
			beads: [
				...eyes(1.9, 7.9, 5.5, 0.6),
				...[
					[0, -1.5, 8.6],
					[0, -4.2, 9.6],
					[0, -6.9, 9.5]
				].map((at) => ({ at: at as Vec, size: 0.65, colour: '#2a2430' }))
			],
			from: [0.3, 0.2, 1]
		}
	},
	{
		id: 'christmas-tree',
		name: 'Little Christmas tree',
		what: 'A pointed green tree with colored baubles.',
		groups: ['Holidays', 'Home'],
		words: 'xmas winter decoration ornament fir',
		size: 'About 4 inches tall',
		needs: [...TOY, 'Beads or buttons to decorate it'],
		text: page(
			{ A: 'dark green', B: 'brown' },
			[
				[
					'Tree',
					rounds([6, 6, 12, 12, 18, 18, 24, 24, 30, 30, 36, 36, 42, 42], { yarn: 'A', last: SEW })
				],
				['Base', rounds([6, 12, 18, 24, 30, 36, 42], { yarn: 'A', last: SEW })],
				['Trunk', rounds([6, 12, [12, 4]], { yarn: 'B', last: `Stuff it. ${SEW}` })]
			],
			[
				'Sew the base to the bottom edge of the tree, stuffing it before you close it.',
				'Sew the trunk to the middle of the base.',
				'Sew on the beads.'
			]
		),
		finished: {
			parts: [
				{ squash: [1, 1.25, 1] },
				{ at: [0, -3.2, 0] },
				{ at: [0, -5.2, 0], turn: [180, 0, 0] }
			],
			beads: [
				{ at: [0, 6.9, 0], size: 1.1, colour: '#ffd23e' },
				...(
					[
						[-0.35, 3.6, '#d8432f'],
						[0.6, 2, '#ffd23e'],
						[-0.6, 0.4, '#3a55b8'],
						[0.1, -0.2, '#e88fa6'],
						[-0.35, -2, '#ffd23e'],
						[0.75, -1.4, '#d8432f']
					] as const
				).map(([a, y, colour]): Bead => {
					const r = 1.6 + (6 - y) * 0.6;
					return { at: [r * Math.sin(a), y, r * Math.cos(a)], size: 0.6, colour };
				})
			],
			from: [0.25, 0.25, 1]
		}
	},
	{
		id: 'bauble',
		name: 'Christmas bauble',
		what: 'A small red ball with a gold cap to hang on a tree.',
		groups: ['Holidays'],
		words: 'xmas ornament decoration tree winter ball',
		size: 'About 2 inches across',
		needs: TOY,
		text: page(
			{ A: 'red', B: 'gold' },
			[
				['Ball', rounds([6, 12, 18, 24, 30, [30, 5], 24, 18, 12, 6], { yarn: 'A', last: STUFF })],
				['Cap', rounds([6, 12, 12], { yarn: 'B', last: SEW })]
			],
			[
				'Sew the cap to the top of the ball.',
				'Thread a piece of yarn through the cap and tie the ends to make a loop.'
			]
		),
		finished: {
			parts: [{}, { at: [0, 5, 0] }],
			from: [0.3, 0.35, 1]
		}
	},
	{
		id: 'beanie',
		name: 'Simple beanie',
		what: 'A close-fitting blue hat, worked from the top down.',
		groups: ['To wear'],
		words: 'hat cap winter head adult hdc warm',
		size: 'Adult medium, about 21 inches around at 3.4 stitches to the inch',
		needs: ['Medium (worsted) yarn, about 150 yards', '5 mm hook', 'Yarn needle'],
		text: page({ A: 'blue' }, [
			[
				'Hat',
				rounds([8, 16, 24, 32, 40, 48, 54, 60, 66, 72, [72, 10]], {
					yarn: 'A',
					st: 'hdc',
					last: 'Try it on, and add rounds if you want it longer. Fasten off.'
				})
			]
		]),
		finished: { from: [0.3, 0.3, 1] }
	},
	{
		id: 'everyday-hat',
		name: 'Everyday hat',
		what: 'One hat in four sizes, with a plain edge or a warm folded brim.',
		groups: ['To wear', 'Baby'],
		words: 'beanie cap winter head child kid adult family sizes brim hdc warm',
		size: 'Baby to large adult, 16 to 23 inches around',
		needs: ['Yarn needle', 'Tape measure'],
		text: `Sizes: Baby (Child, Adult, Large adult)
Finished size around: 16 (18, 21, 23) inches
Gauge: 14 stitches and 10 rounds = 4 inches in half double crochet
Yarn:
A = yellow yarn
With a plain edge: about 85 (110, 160, 185) yards of medium (worsted) yarn
With a folded brim: about 125 (165, 230, 260) yards of medium (worsted) yarn
Hook: 5 mm

Hat:
${rounds([8, 16, 24, 32, 40, 48, 56], { yarn: 'A', st: 'hdc' })}
Sizes Child, Adult and Large adult only: Rnd 8: (6 hdc, 2 hdc in next st) x 8 (64)
Sizes Adult and Large adult only: Rnd 9: (7 hdc, 2 hdc in next st) x 8 (72)
Size Large adult only: Rnd 10: (8 hdc, 2 hdc in next st) x 8 (80)
Rnds 8-14 (9-16, 10-19, 11-20): hdc in each st around (56 (64, 72, 80))
Option 1: Plain edge
Rnd 15 (17, 20, 21): sl st in each st around (56 (64, 72, 80)). Fasten off and weave in the ends.
Option 2: Folded brim
Rnds 15-19 (17-22, 20-26, 21-27): hdc in each st around (56 (64, 72, 80)). Fasten off, weave in the ends and fold the last 3 rounds up.`,
		finished: { from: [0.3, 0.3, 1] }
	},
	{
		id: 'ribbed-wrist-warmers',
		name: 'Ribbed wrist warmers',
		what: 'Two thick, stretchy cuffs, and a first go at post stitches. They keep the gap between glove and sleeve warm.',
		groups: ['To wear'],
		words: 'cuffs mitts gloves winter ribbing rib post stitch fpdc bpdc stretchy gift adult',
		size: 'Adult, about 7 inches around before stretching, at 4 stitches to the inch',
		needs: ['Medium (worsted) yarn, about 100 yards', '5 mm hook', 'Yarn needle'],
		text: page({ A: 'teal' }, [
			[
				'Cuff (make 2)',
				`Ch 28, join with sl st to first ch, taking care not to twist the chain.
Rnd 1: With A, ch 2 (does not count as a st), dc in each ch around, join. (28)
Rnd 2: Ch 2 (does not count as a st), *FPdc around next st, BPdc around next st; rep from * around, join. (28)
Rnds 3-9: Ch 2 (does not count as a st), FPdc around each FPdc and BPdc around each BPdc around, join. (28)
Rnd 10: Ch 1, sc in each st around, join. (28) Fasten off and weave in the ends.`
			]
		]),
		finished: {
			parts: [{ at: [-6.4, 0, 0] }, { at: [6.4, 0, 0] }],
			from: [0.15, 0.45, 1]
		}
	},
	{
		id: 'baby-hat',
		name: 'Baby hat',
		what: 'A tiny soft pink hat with a pompom.',
		groups: ['Baby', 'To wear'],
		words: 'beanie newborn infant shower gift cap',
		size: 'Newborn, about 14 inches around at 4 stitches to the inch',
		needs: ['Soft medium (worsted) yarn, about 60 yards', '4 mm hook', 'Yarn needle'],
		text: page(
			{ A: 'pink', B: 'white' },
			[
				[
					'Hat',
					rounds([8, 16, 24, 32, 40, 45, 50, 55, [55, 7]], {
						yarn: 'A',
						st: 'hdc',
						last: 'Fasten off and weave in the ends.'
					})
				],
				['Pompom', rounds([6, 12, 18, [18, 3], 12, 6], { yarn: 'B', last: `Stuff it. ${SEW}` })]
			],
			['Sew the pompom firmly to the top of the hat.']
		),
		finished: { parts: [{}, { at: [0, 8.6, 0] }], from: [0.3, 0.3, 1] }
	},
	{
		id: 'headband',
		name: 'Ear-warmer headband',
		what: 'A wide green band that keeps your ears warm.',
		groups: ['To wear'],
		words: 'head ear warmer winter hair band',
		size: 'About 20 inches around at 3.5 stitches to the inch',
		needs: ['Medium (worsted) yarn, about 70 yards', '5 mm hook', 'Yarn needle'],
		text: page({ A: 'green' }, [
			[
				'Band',
				`Ch 70. Join with a sl st in the first ch, taking care not to twist it.\nRnds 1-8: With A, hdc in each st around (70). Fasten off and weave in the ends.`
			]
		]),
		finished: { from: [0.25, 0.5, 1] }
	},
	{
		id: 'cowl',
		name: 'Cozy cowl',
		what: 'A tall purple loop to wear in place of a scarf.',
		groups: ['To wear'],
		words: 'neck warmer scarf snood winter infinity cosy',
		size: 'About 24 inches around at 3.3 stitches to the inch',
		needs: ['Medium (worsted) yarn, about 200 yards', '6 mm hook', 'Yarn needle'],
		text: page({ A: 'purple' }, [
			[
				'Cowl',
				`Ch 80. Join with a sl st in the first ch, taking care not to twist it.\nRnds 1-2: With A, hdc in each st around (80)\nRnds 3-12: dc in each st around (80)\nRnds 13-14: hdc in each st around (80). Fasten off and weave in the ends.`
			]
		]),
		finished: { from: [0.25, 0.5, 1] }
	},
	{
		id: 'wrist-warmers',
		name: 'Wrist warmers',
		what: 'Two short gray tubes that keep your wrists warm and your fingers free.',
		groups: ['To wear'],
		words: 'gloves mittens hands fingerless winter arm grey',
		size: 'About 7.5 inches around at 4 stitches to the inch',
		needs: ['Medium (worsted) yarn, about 100 yards', '4 mm hook', 'Yarn needle'],
		text: page({ A: 'gray' }, [
			[
				'Wrist warmers (make 2)',
				`Ch 30. Join with a sl st in the first ch, taking care not to twist it.\nRnds 1-20: With A, sc in each st around (30). Fasten off and weave in the ends.`
			]
		]),
		finished: {
			parts: [
				{ at: [-6, 0, 0], turn: [0, 0, 5] },
				{ at: [6, 0, 0], turn: [0, 0, -5] }
			],
			from: [0.2, 0.4, 1]
		}
	},
	{
		id: 'pebble-scarf',
		name: 'Pebbly scarf',
		what: 'A yellow scarf with a bumpy texture that looks the same on both sides.',
		groups: ['To wear'],
		words: 'lemon peel stitch winter neck wrap',
		size: 'About 6 inches wide. Repeat row 2 until it is as long as you want.',
		needs: ['Medium (worsted) yarn, about 300 yards for 60 inches', '5.5 mm hook', 'Yarn needle'],
		text: page({ A: 'yellow' }, [
			[
				'Scarf',
				`Ch 21.\nRow 1: With A, sc in 2nd ch from hook and in each ch across, turn. (20)\nRows 2-60: Ch 1, *sc in next st, dc in next st; rep from * to end, turn. (20). Keep going until it's as long as you want, then fasten off.`
			]
		]),
		finished: { parts: [{ turn: [0, 0, -38] }], from: FLAT_FROM }
	},
	{
		id: 'round-coaster',
		name: 'Round coaster',
		what: 'A quick flat circle for a mug to sit on.',
		groups: ['Home'],
		words: 'kitchen mug cup mat table gift first project',
		size: 'About 4 inches across',
		needs: ['Medium (worsted) cotton yarn, about 15 yards', '4 mm hook', 'Yarn needle'],
		text: page({ A: 'blue' }, [
			[
				'Coaster',
				rounds([8, 16, 24, 32, 40], {
					yarn: 'A',
					st: 'hdc',
					last: 'Fasten off and weave in the ends.'
				})
			]
		]),
		finished: { from: [0.1, 1, 0.55] }
	},
	{
		id: 'dishcloth',
		name: 'Everyday dishcloth',
		what: 'A thick green square for washing up.',
		groups: ['Home'],
		words: 'washcloth kitchen cotton cloth square first project',
		size: 'About 7 inches square',
		needs: ['Medium (worsted) cotton yarn, about 60 yards', '4.5 mm hook', 'Yarn needle'],
		text: page({ A: 'green' }, [
			[
				'Cloth',
				`Ch 26.\nRow 1: With A, hdc in 2nd ch from hook and in each ch across, turn. (25)\nRows 2-18: Ch 1, hdc in each st across, turn. (25). Fasten off and weave in the ends.`
			]
		]),
		finished: { parts: [{ turn: [0, 0, 6] }], from: FLAT_FROM }
	},
	{
		id: 'basket',
		name: 'Round basket',
		what: 'A sturdy beige basket for yarn, keys or fruit.',
		groups: ['Home'],
		words: 'storage bowl bin container bathroom',
		size: 'About 6 inches across with two strands of yarn',
		needs: ['Medium (worsted) cotton yarn, two strands held together', '6 mm hook', 'Yarn needle'],
		text: page({ A: 'beige' }, [
			[
				'Basket',
				rounds([6, 12, 18, 24, 30, 36, 42, 48, 54, [54, 12]], {
					yarn: 'A',
					last: 'Fasten off, and fold the top edge down if you like.'
				})
			]
		]),
		finished: { parts: [{ turn: [180, 0, 0] }], from: [0.2, 0.6, 1] }
	},
	{
		id: 'baby-blanket',
		name: 'Soft baby blanket',
		what: 'A light, plain blanket in rows of double crochet.',
		groups: ['Baby', 'Home'],
		words: 'afghan throw stroller pram newborn shower gift square',
		size: 'About 18 inches square. Start with more chains for a bigger one.',
		needs: ['Soft medium (worsted) yarn, about 350 yards', '5 mm hook', 'Yarn needle'],
		text: page({ A: 'blue' }, [
			[
				'Blanket',
				`Ch 63.\nRow 1: With A, dc in 4th ch from hook and in each ch across, turn. (60)\nRows 2-33: Ch 3 (does not count as a st), dc in each st across, turn. (60). Fasten off and weave in the ends.`
			]
		]),
		finished: { parts: [{ turn: [0, 0, 6] }], from: FLAT_FROM }
	},
	{
		id: 'bookmark',
		name: 'Bookmark',
		what: 'A slim pink strip you can finish in an evening.',
		groups: ['Home'],
		words: 'book reading gift strip first project',
		size: 'About 1 inch wide and 6 inches long in fine yarn',
		needs: ['Fine (sport) cotton yarn, about 15 yards', '2.75 mm hook', 'Yarn needle'],
		text: page({ A: 'pink' }, [
			[
				'Bookmark',
				`Ch 7.\nRow 1: With A, sc in 2nd ch from hook and in each ch across, turn. (6)\nRows 2-32: Ch 1, sc in each st across, turn. (6). Fasten off and weave in the ends.`
			]
		]),
		finished: { parts: [{ turn: [0, 0, -30] }], from: FLAT_FROM }
	},
	{
		id: 'granny-square',
		name: 'Granny square',
		what: 'The classic open square, in yellow, pink and blue. One makes a coaster, and many sewn together make a blanket.',
		groups: ['Home', 'Baby'],
		words: 'blanket afghan throw motif patchwork coaster cushion bag vintage retro scraps',
		size: 'About 5 inches square',
		needs: ['Medium (worsted) yarn in three colors', '5 mm hook', 'Yarn needle'],
		text: page({ A: 'yellow', B: 'pink', C: 'blue' }, [
			['Square', grannySquare(5, ['A', 'B', 'C', 'A', 'B'], 'Fasten off and weave in the ends.')]
		]),
		finished: { from: [0.05, 1, 0.3] }
	},
	{
		id: 'bobble-scrubber',
		name: 'Bobble scrubber',
		what: 'A small, thick pink cloth with soft bumps for scrubbing.',
		groups: ['Home', 'Baby'],
		words:
			'washcloth dishcloth facecloth flannel bath spa kitchen cotton cloth square texture gift',
		size: 'About 5 inches square',
		needs: ['Medium (worsted) cotton yarn', '4.5 mm hook', 'Yarn needle'],
		text: page({ A: 'pink' }, [['Cloth', bobbleRows(19)]]),
		// From one side, so the bumps catch the light.
		finished: { from: [0.8, 0.7, 1] }
	},
	{
		id: 'woolly-sheep',
		name: 'Woolly sheep',
		what: 'A white sheep with a bobbly fleece and a black face.',
		groups: ['Toys', 'Baby'],
		words: 'lamb farm animal easter spring wool bobble',
		size: 'About 4 inches long',
		needs: [...TOY, 'Two 6 mm safety eyes, or white yarn to sew them'],
		text: page(
			{ A: 'white', B: 'black' },
			[
				['Body', FLEECE],
				['Head', rounds([6, 12, 18, [18, 5]], { yarn: 'B', last: `Stuff it firmly. ${SEW}` })],
				['Ears (make 2)', rounds([5, 10, 10], { yarn: 'B', last: `Press flat. ${SEW}` })],
				['Legs (make 4)', rounds([6, 12, [12, 4]], { yarn: 'B', last: `Stuff them. ${SEW}` })]
			],
			[
				'Put the eyes in the head between rounds 4 and 5, 6 stitches apart, before you stuff it.',
				'Sew the open end of the head to the front of the body.',
				'Sew an ear to each side of the head.',
				'Sew the four legs under the body.'
			]
		),
		finished: {
			parts: [
				{ turn: [90, 0, 0] },
				{ at: [0, 2.6, 11.4], turn: [68, 0, 0] },
				{ at: [-3.9, 4.6, 10.6], turn: [0, 0, 118], squash: [1, 1.2, 0.5] },
				{ at: [3.9, 4.6, 10.6], turn: [0, 0, -118], squash: [1, 1.2, 0.5] },
				...[
					[-3, 4.4],
					[3, 4.4],
					[-3, -4.4],
					[3, -4.4]
				].map(([x, z]) => ({ at: [x, -7.6, z] as Vec, turn: [180, 0, 0] as Vec }))
			],
			beads: eyes(1.7, 4.6, 13.6, 0.6).map((b) => ({ ...b, colour: '#ffffff' })),
			from: [0.8, 0.35, 1]
		}
	}
];

export const OWN_ENTRIES: Entry[] = OWN.map(({ finished: _, ...entry }) => ({
	...entry,
	source: SOURCE,
	terms: 'US'
}));
export const FINISHED: Record<string, Finished | undefined> = Object.fromEntries(
	OWN.map((o) => [o.id, o.finished])
);
