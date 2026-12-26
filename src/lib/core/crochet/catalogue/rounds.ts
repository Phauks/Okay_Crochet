/** Writes out rounds from their stitch counts, so the words and the sums can't disagree. */
type Count = number | [count: number, rounds: number];
type Tall = 'sc' | 'hdc';

/**
 * `[6, 12, 18, [18, 3], 12]` is a start of 6, two rounds that grow, three more that don't, and
 * one that shrinks. Growth is spread evenly, so each change must divide the round below.
 */
export function rounds(
	counts: Count[],
	{
		yarn,
		last = '',
		st = 'sc',
		from
	}: { yarn?: string; last?: string; st?: Tall; from?: number } = {}
): string {
	const lines: string[] = [];
	const inc = st === 'sc' ? 'inc' : `2 ${st} in next st`;
	const dec = st === 'sc' ? 'dec' : `${st}2tog`;
	/** Stitches already there to work into, such as a joined chain. */
	let below = from ?? 0;
	let n = 0;
	for (const c of counts) {
		const [count, times] = typeof c === 'number' ? [c, 1] : c;
		const change = Math.abs(count - below);
		const each = count > below ? below / change - 1 : below / change - 2;
		if (below && change && !(Number.isInteger(each) && each >= 0))
			throw new Error(`${below} to ${count} can't be spread evenly`);
		const shaped = count > below ? inc : dec;
		const work = !below
			? `${count} ${st} in MR`
			: !change
				? `${st} in each st around`
				: each
					? `(${each} ${st}, ${shaped}) x ${change}`
					: `(${shaped}) x ${change}`;
		const head = times > 1 ? `Rnds ${n + 1}-${n + times}` : `Rnd ${n + 1}`;
		if (times > 1 && change) throw new Error('Only plain rounds repeat');
		lines.push(`${head}: ${n === 0 && yarn ? `With ${yarn}, ` : ''}${work} (${count})`);
		n += times;
		below = count;
	}
	if (last) lines[lines.length - 1] += `. ${last}`;
	return lines.join('\n');
}

/** The yarns, the parts and how they go together, laid out as a printed pattern. */
export const page = (
	yarns: Record<string, string>,
	parts: [name: string, words: string][],
	assembly: string[] = []
): string =>
	[
		`Yarn:\n${Object.entries(yarns)
			.map(([code, colour]) => `${code} = ${colour} yarn`)
			.join('\n')}`,
		...parts.map(([name, words]) => `${name}:\n${words}`),
		...(assembly.length ? [`Assembly:\n${assembly.map((s) => `• ${s}`).join('\n')}`] : [])
	].join('\n\n');
