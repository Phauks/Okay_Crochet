<script lang="ts">
	// How hard a pattern is and how long it takes, with the working shown.
	import { LEVELS, PACES, sayTime, type Difficulty, type Time } from '#lib/core/crochet/effort.ts';
	import { pace } from './pace.svelte.ts';

	let { difficulty, time }: { difficulty: Difficulty; time: Time } = $props();

	const points = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`;
	const scale = LEVELS.map(({ name, from }, i) => {
		const next = LEVELS[i + 1];
		return `${name} is ${next ? `${from} to ${next.from - 1}` : `${from} or more`}`;
	}).join(', ');
</script>

<h2>Difficulty: {difficulty.level}</h2>
<table>
	<tbody>
		{#each difficulty.reasons as { what, found, points: n } (what)}
			<tr><th scope="row">{what}</th><td>{found}</td><td class="sum">{n}</td></tr>
		{/each}
	</tbody>
	<tfoot>
		<tr><th scope="row" colspan="2">Total</th><td class="sum">{points(difficulty.points)}</td></tr>
	</tfoot>
</table>
<p class="soft">
	{scale}. The level names come from the
	<a href="https://craftyarncouncil.com/standards/project-levels" target="_blank" rel="noreferrer">
		Craft Yarn Council
	</a>. The points are this app's own.
</p>

<h2>Time: about {sayTime(time.minutes)}</h2>
<label>
	Your pace
	<select bind:value={() => pace.rate, (rate) => (pace.rate = rate)}>
		{#each PACES as { rate, name } (rate)}
			<option value={rate}>{name}, {rate} stitches a minute</option>
		{/each}
	</select>
</label>
<table>
	<tbody>
		{#each time.working as { what, minutes } (what)}
			<tr><td>{what}</td><td class="sum">{sayTime(minutes)}</td></tr>
		{/each}
	</tbody>
</table>
<p class="soft">
	This is a rough guess. Count your single crochets for a minute to find your own pace.
</p>

<style>
	table {
		width: 100%;
		border-collapse: collapse;
		line-height: 1.3;
	}
	th,
	td {
		padding: 0.5rem 0.75rem 0.5rem 0;
		border-bottom: 1px solid var(--line);
		text-align: start;
		vertical-align: baseline;
		font-weight: 400;
	}
	th {
		font-weight: 700;
	}
	.sum {
		padding-inline-end: 0;
		text-align: end;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	tfoot .sum {
		font-weight: 700;
	}
	.soft {
		color: var(--soft);
	}
	label {
		display: grid;
		gap: 0.25rem;
		font-weight: 700;
	}
	select {
		width: 100%;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 0;
		border-radius: 0.75rem;
		background: var(--raised);
		font-weight: 400;
	}
</style>
