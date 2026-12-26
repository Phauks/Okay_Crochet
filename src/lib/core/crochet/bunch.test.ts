import { describe, expect, it } from 'vitest';
import { sayLine } from './exact.ts';
import { parseLine, parsePattern } from './parse.ts';
import { shortLine } from './short.ts';
import { workPart } from './work.ts';

const START = 'Ch 12.\nRow 1: Sc in 2nd ch from hook and in each ch across, turn. (11)\n';
const work = (text: string) => {
	const [part] = parsePattern(text).parts;
	const { rows, problems } = workPart(part);
	return { part, rows, problems, bumps: rows.at(-1)!.made.flatMap((m) => (m.bunch ? [m] : [])) };
};

describe('bobbles, puffs, popcorns and clusters', () => {
	it.each([
		['5-dc bobble in next st', 'bobble', 5, 'dc'],
		['3 dc bobble in next st', 'bobble', 3, 'dc'],
		['4-dc popcorn in next st', 'popcorn', 4, 'dc'],
		['3-hdc puff st in next st', 'puff', 3, 'hdc'],
		['3-dc cluster in next st', 'cluster', 3, 'dc'],
		['3-dc cl in next st', 'cluster', 3, 'dc']
	])('reads %s', (words, kind, of, stitch) => {
		const { bumps, problems, rows, part } = work(`${START}Row 2: Ch 1, sc 5, ${words}, sc 5. (11)`);
		// Some patterns call stitches side by side a cluster, so it says how it took the word.
		expect(problems.map((p) => p.what)).toEqual(kind === 'cluster' ? ['unclear'] : []);
		expect(bumps).toMatchObject([{ stitch, bunch: { kind, of } }]);
		const short = shortLine(part.lines.at(-1)!, rows.slice(-1), 'US');
		expect(work(`${START}${short}`).bumps, short).toMatchObject([{ stitch, bunch: { kind, of } }]);
	});
	it('takes the size from how the pattern explains its own stitch', () => {
		const { bumps, problems } = work(
			`Special stitches:
Bobble (BO): [yo, insert hook in st, yo and pull up a loop, yo and pull through 2 loops] 4 times in same st, yo and pull through all 5 loops.
${START}Row 2: Ch 1, sc in first st, *bo in next st, sc in next st; rep from * across, turn. (11 sts, 5 bobbles)`
		);
		expect(problems).toEqual([]);
		expect(bumps).toHaveLength(5);
		expect(bumps[0]).toMatchObject({ stitch: 'dc', bunch: { kind: 'bobble', of: 4 } });
	});
	it('says once when it had to take the usual size', () => {
		const { bumps, problems } = work(
			`${START}Row 2: Ch 1, sc 5, bobble, sc 5, turn. (11)\nRow 3: Ch 1, sc in each st across. (11)\nRow 4: Ch 1, sc 5, bobble, sc 5. (11)`
		);
		expect(bumps[0].bunch).toEqual({ kind: 'bobble', of: 5 });
		expect(problems.map((p) => p.text)).toEqual([
			"The pattern doesn't say how big its bobble is. It's worked here with 5 double crochets, which is usual."
		]);
	});
	it("doesn't guess at a cluster nobody explains", () => {
		expect(parseLine('Rnd 4: cl in next st, sc 3 (4)').unread).toBe('cl in next st');
	});
	it('counts each as one stitch to work into, and keeps the words', () => {
		const { rows, problems, part } = work(
			`Rnd 1: Ch 1, 8 sc in MR, join. (8)
Rnd 2: Ch 1, *5-dc popcorn in next st, ch 2; rep from * around, join. (8 popcorns, 8 ch-2 sps)
Rnd 3: Ch 1, *2 sc in next popcorn, 2 sc in next ch-2 sp; rep from * around. (32)`
		);
		expect(problems).toEqual([]);
		expect(rows[2].made).toHaveLength(32);
		expect(sayLine(part.lines[1], 'US')).toContain('5-double crochet popcorn in the next stitch');
	});
});
