<script lang="ts">
	// Checks a small test piece against the gauge the pattern was written for, and says how big
	// everything will come out in your own stitches.
	import { sayNote } from '#lib/core/crochet/exact.ts';
	import { LESSON_FOR } from '#lib/core/crochet/facts.ts';
	import {
		compareGauge,
		densityOf,
		gaugeOf,
		mainStitch,
		partSizes,
		sayPartSize,
		sayResult
	} from '#lib/core/crochet/gauge.ts';
	import { LESSONS } from '#lib/core/crochet/lessons.ts';
	import type { Terms } from '#lib/core/crochet/parse.ts';
	import { STITCH_NAMES } from '#lib/core/crochet/stitch-names.ts';
	import { tidySwatch, type Swatch, type Unit } from '#lib/core/library/swatch.ts';
	import StitchButtons from '../learn/StitchButtons.svelte';
	import type { ReadPattern } from '../library/read-pattern.ts';
	import { wording } from '../wording/wording.svelte.ts';

	let {
		read,
		terms,
		size,
		swatch,
		measured
	}: {
		read: ReadPattern;
		terms: Terms;
		/** What the library says about the size of one of its own. */
		size?: string;
		swatch?: Swatch;
		/** Keeps what was measured, or forgets it. */
		measured: (now: Swatch | undefined) => void;
	} = $props();

	const uid = $props.id();
	const printed = $derived(gaugeOf(read.pattern, terms, size));
	const gauge = $derived(printed?.gauge);
	const stitch = $derived(gauge?.stitch ?? mainStitch(read.worked));
	const lessons = $derived(LESSONS.filter((l) => stitch && l.id === LESSON_FOR[stitch]));
	const round = $derived(read.worked.some((w) => w.rows.some((r) => r.kind === 'round')));

	const unit = $derived<Unit>(swatch?.unit ?? gauge?.unit ?? 'in');
	/** 4 inches or 10 cm, which nearly every pattern counts over. */
	const usual = (u: Unit) => (u === 'cm' ? 10 : 4);

	/** What's in the boxes, which may not be enough to work from yet. */
	let typed = $state.raw<Partial<Record<'stitches' | 'rows' | 'over', number | null>>>({});
	let picked = $state<Unit>();
	const now = $derived({
		stitches: 'stitches' in typed ? typed.stitches : swatch?.stitches,
		rows: 'rows' in typed ? typed.rows : swatch?.rows,
		over: 'over' in typed ? typed.over : (swatch?.over ?? usual(picked ?? unit)),
		unit: picked ?? unit
	});
	const mine = $derived(tidySwatch(now));

	function type(what: 'stitches' | 'rows' | 'over', n: number) {
		typed = { ...typed, [what]: Number.isNaN(n) ? null : n };
		measured(mine);
	}
	function measureIn(u: Unit) {
		// The usual length changes with the unit. One that was typed in stays as it is.
		if (now.over === usual(now.unit)) typed = { ...typed, over: usual(u) };
		picked = u;
		measured(mine);
	}
	function clear() {
		typed = { stitches: null, rows: null };
		measured(undefined);
	}

	const result = $derived(
		mine && gauge ? sayResult(compareGauge(gauge, densityOf(mine))) : undefined
	);
	const parts = $derived(partSizes(read.pattern, read.worked, stitch));
	const units: [Unit, string][] = [
		['in', 'Inches'],
		['cm', 'Centimeters']
	];
</script>

{#snippet box(what: 'stitches' | 'rows' | 'over', label: string)}
	<label>
		{label}
		<input
			type="number"
			inputmode="decimal"
			min="0"
			max={what === 'over' ? 100 : 200}
			step="any"
			value={now[what] ?? ''}
			oninput={(e) => type(what, e.currentTarget.valueAsNumber)}
		/>
	</label>
{/snippet}

<h2 id="{uid}-title">Check your gauge</h2>
<p>
	Everyone crochets a little tighter or looser. Measure a small test piece, called a swatch, to see
	if yours will come out the right size.
</p>
{#if printed && gauge}
	<p>
		<b>The pattern's gauge:</b>
		{(wording.is === 'short' ? printed.said : sayNote(printed.said, terms)).replace(
			/^\W*(?:gauge|tension)\W+/i,
			''
		)}
	</p>
{:else if printed}
	<p>
		The pattern says "{printed.said}". The app can't compare that with a swatch, but it can still
		say what size yours will come to.
	</p>
{:else}
	<p>
		This pattern doesn't give a gauge, so there's nothing to compare with. The app can still say
		what size yours will come to.
	</p>
{/if}
<details>
	<summary>How to make a swatch</summary>
	<ol>
		<li>
			Use the yarn and hook you'll make the piece with, and crochet the way you always do. Work in
			{stitch ? STITCH_NAMES[stitch][0] : "the pattern's main stitch"}.
		</li>
		<li>Make it at least 6 inches (15 cm) wide and tall.</li>
		{#if round}
			<li>
				This pattern goes around. Stitches worked flat can come out a little different, so make the
				swatch in the round if you can.
			</li>
		{/if}
		<li>If you'll wash the finished piece, wash the swatch the same way and let it dry.</li>
		<li>
			Lay it flat with a ruler across the middle, away from the edges. Count the stitches in {usual(
				now.unit
			)}
			{now.unit === 'cm' ? 'cm' : 'inches'}, and half stitches too. Then turn the ruler and count
			the rows.
		</li>
	</ol>
	{#if lessons.length}<StitchButtons {lessons} />{/if}
</details>

<div class="swatch" role="group" aria-labelledby="{uid}-title">
	<div class="boxes">
		{@render box('stitches', 'Stitches')}
		{@render box('rows', round ? 'Rows or rounds' : 'Rows')}
		{@render box('over', 'Counted over')}
	</div>
	<div class="row">
		{#each units as [u, name] (u)}
			<button aria-pressed={now.unit === u} onclick={() => measureIn(u)}>{name}</button>
		{/each}
		<button disabled={now.stitches == null && now.rows == null} onclick={clear}>Clear</button>
	</div>
	<div class="result" aria-live="polite">
		{#if !mine}
			<p class="soft">Type in how many stitches you counted, and the answer shows here.</p>
		{:else if result}
			<h3>{result.head}</h3>
			<p>{result.far}</p>
			<p>{result.todo}</p>
		{:else}
			<h3>In your own stitches</h3>
			<p>
				{parts.length
					? 'Your piece will come to about the sizes below. A smaller hook makes it smaller, and a bigger hook makes it bigger.'
					: "This piece has chains and spaces, or isn't a simple shape, so its size can't be worked out from a swatch."}
			</p>
			{#if size}<p>The pattern's own size: {size}</p>{/if}
		{/if}
	</div>
</div>
{#if parts.length}
	<h3>About how big each part is</h3>
	<ul>
		{#each parts as part (part.at)}
			<li>
				<b>{part.name}</b>
				<dl>
					{#if gauge}
						<dt>Pattern</dt>
						<dd>{sayPartSize(part, gauge, now.unit)}</dd>
					{/if}
					<dt>Yours</dt>
					<dd>{mine ? sayPartSize(part, densityOf(mine), now.unit) : 'Not measured yet'}</dd>
				</dl>
			</li>
		{/each}
	</ul>
	<p class="soft">
		Worked out from the pattern's stitch counts{round
			? ', at the widest round and before any stuffing'
			: ''}.
	</p>
{/if}

<style>
	h3 {
		font-size: 1.15rem;
	}
	ul {
		list-style: none;
		display: grid;
		gap: 0.6rem;
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: 4.5rem 1fr;
	}
	dt {
		color: var(--soft);
	}
	dd {
		margin: 0;
	}
	ol {
		padding-left: 1.2rem;
		margin-bottom: 0.75rem;
	}
	summary {
		min-height: 2.75rem;
		display: list-item;
		align-content: center;
		font-weight: 600;
		cursor: pointer;
	}
	.swatch {
		display: grid;
		gap: 0.75rem;
		padding: 0.9rem 1rem 1rem;
		border-radius: 0.75rem;
		background: var(--raised);
	}
	.boxes {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: end;
		gap: 0.6rem;
	}
	label {
		display: grid;
		gap: 0.25rem;
		font-weight: 600;
		line-height: 1.25;
	}
	input {
		width: 100%;
		min-height: 2.75rem;
		padding: 0.4rem 0.75rem;
		border: 2px solid var(--line);
		border-radius: 0.75rem;
		background: var(--ground);
	}
	button {
		background: var(--ground);
	}
	button[aria-pressed='true'] {
		background: var(--ink);
	}
	/* Room for the longest answer, so nothing under it moves when it changes. */
	.result {
		display: grid;
		align-content: start;
		gap: 0.35rem;
		min-height: 11.5rem;
	}
	.soft {
		color: var(--soft);
	}
</style>
