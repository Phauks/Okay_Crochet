/** Writes out a granny square of any size, for the lesson and the library, so the counts always add up. */
export function grannySquare(rounds: number, yarns: readonly string[] = [], last = ''): string {
	const lines = Array.from({ length: rounds }, (_, i) => {
		const n = i + 1;
		const yarn = yarns[i % Math.max(yarns.length, 1)];
		/** The same yarn is carried along to the corner. A new one is joined there. */
		const start =
			n === 1
				? yarn
					? `With ${yarn}, `
					: ''
				: yarn && yarns.length > 1
					? `Join ${yarn} with a sl st in any corner ch-2 sp, `
					: 'Sl st in next 2 dc and in next ch-2 sp, ';
		const off = n < rounds ? (yarns.length > 1 ? 'Fasten off.' : '') : last;
		const sides = 4 * (n - 1);
		const count = [`${12 * n} dc`, ...(sides ? [`${sides} ch-1 sps`] : []), '4 ch-2 sps'].join(
			', '
		);
		if (n === 1)
			return `Rnd 1: ${start}ch 3 (counts as dc), 2 dc in MR, *ch 2, 3 dc in MR; rep from * 2 more times, ch 2, join. (${count})${off && ` ${off}`}`;
		const side = n > 2 ? `(3 dc in next ch-1 sp, ch 1) x ${n - 2}, ` : '';
		return `Rnd ${n}: ${start}ch 3 (counts as dc), (2 dc, ch 2, 3 dc) in same sp, ch 1, ${side}*(3 dc, ch 2, 3 dc) in next ch-2 sp, ch 1${side && `, ${side.slice(0, -2)}`}; rep from * 2 more times, join. (${count})${off && ` ${off}`}`;
	});
	return lines.join('\n');
}
