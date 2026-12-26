import type { PartFacts } from '#lib/core/crochet/facts.ts';

export const many = (n: number, one: string) =>
	`${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : /ch$/.test(one) ? 'es' : 's'}`;

/** A part in a few words, such as "Make 2, 90 stitches each". */
export const each = (p: PartFacts) =>
	p.copies > 1
		? `Make ${p.copies}, ${many(p.stitches, 'stitch')} each`
		: many(p.stitches, 'stitch');

/** How long a part is, such as "12 rounds, 252 stitches". */
export const long = (p: PartFacts) =>
	[
		p.copies > 1 && `Make ${p.copies}`,
		p.rounds > 0 && many(p.rounds, p.word ? 'row' : 'round'),
		p.rows > 0 && many(p.rows, 'row'),
		many(p.stitches, 'stitch') + (p.copies > 1 ? ' each' : '')
	]
		.filter(Boolean)
		.join(', ');
