<script lang="ts" module>
	import type { Drawing } from '#lib/core/crochet/set-out.ts';

	/** How far apart stitches are drawn, and where the row below them is. */
	const GAP = 22;
	const DOT = 48;
	const FOOT = 31;
	/** The most stitches drawn before the rest become three dots. */
	const MOST = 4;
	const HEIGHT = { ch: 8, slst: 8, sc: 15, hdc: 19, dc: 23, tr: 27 };

	/** Each stitch's middle, the dots below it, and whether more follow. */
	function plan(d: Extract<Drawing, { of: 'stitches' }>) {
		const wide = Math.max(d.make, d.over);
		const all = d.times === 'each' ? Infinity : d.times;
		const fits = Math.max(1, Math.floor(MOST / wide));
		const more = all > fits;
		const shown = more ? Math.max(1, Math.floor((MOST - 1) / wide)) : all;
		const spread = (n: number, u: number) =>
			Array.from({ length: n }, (_, i) => (u * wide + wide / 2 + (i - (n - 1) / 2)) * GAP);
		const units = Array.from({ length: shown }, (_, u) => ({
			made: spread(d.make, u),
			below: spread(d.over, u)
		}));
		return { units, more, width: (shown * wide + (more ? 1 : 0)) * GAP };
	}
</script>

<script lang="ts">
	let { drawing: d }: { drawing: Drawing } = $props();
	const top = $derived(
		d.of === 'stitches' || d.of === 'space' ? Math.min(9, FOOT - HEIGHT[d.stitch] - 4) : 0
	);
</script>

{#snippet stitch(
	kind: keyof typeof HEIGHT,
	bunch: boolean,
	x: number,
	post?: 'front' | 'back',
	foot = FOOT
)}
	{const y = $derived(foot - HEIGHT[kind])}
	{#if bunch}
		<!-- Several stitches from one place that close into one: a bump. -->
		<path
			class="made bump"
			d="M{x} {foot}C{x - 13} {foot - 6} {x - 9} {y} {x} {y}S{x + 13} {foot - 6} {x} {foot}V{y}"
		/>
	{:else}
		<path class="made" d="M{x - 6} {y}L{x} {foot}L{x + 6} {y}" />
		{#if post}
			<!-- Its foot curls around what's below: one way for the front, the other for the back. -->
			{const way = $derived(post === 'front' ? 1 : -1)}
			<path
				class="made curl"
				d="M{x} {foot}C{x + way * 1} {foot + 5} {x + way * 10} {foot + 3} {x + way * 9} {foot + 11}"
			/>
		{/if}
	{/if}
{/snippet}

<!-- The words beside it say the same thing, so it's left out for anyone listening. -->
{#if d.of === 'stitches'}
	{const { units, more, width } = $derived(plan(d))}
	<svg
		viewBox="0 {top} {width} {54 - top}"
		style:width="{width * 0.6}px"
		style:max-width="100%"
		aria-hidden="true"
	>
		{#each units as unit, u (u)}
			{#each unit.made as x (x)}
				{#each unit.below as b (b)}<path class="thin" d="M{b} {DOT}L{x} {FOOT}" />{/each}
			{/each}
			{#each unit.below as b (b)}<circle class="dot" cx={b} cy={DOT} r="5" />{/each}
			{#each unit.made as x (x)}
				{@render stitch(d.stitch, !!d.bunch, x, d.post)}
			{/each}
		{/each}
		{#if more}
			{#each [-15, -7, 1] as x (x)}<circle class="more" cx={width - 7 + x} cy="24" r="2.6" />{/each}
		{/if}
	</svg>
{:else if d.of === 'space'}
	{const shown = $derived(Math.min(d.count, MOST))}
	{const width = $derived(Math.max(shown, 2) * GAP)}
	<svg
		viewBox="0 {top} {width} {54 - top}"
		style:width="{width * 0.6}px"
		style:max-width="100%"
		aria-hidden="true"
	>
		<!-- The chain they go around, and the gap under it. -->
		<path class="thin" d="M6 50Q{width / 2} 26 {width - 6} 50" />
		{#each { length: shown }, i (i)}
			{const x = $derived(width / 2 + (i - (shown - 1) / 2) * GAP)}
			<path class="thin" d="M{width / 2 + (x - width / 2) * 0.35} 48L{x} {FOOT}" />
			{@render stitch(d.stitch, !!d.bunch, x)}
		{/each}
	</svg>
{:else if d.of === 'ring'}
	<svg class="square" viewBox="0 0 48 48" aria-hidden="true">
		<circle class="thin" cx="24" cy="24" r="7" />
		{#each { length: Math.min(d.count, 12) }, i (i)}
			<path
				class="made"
				style:stroke-width={d.count > 8 ? 4 : 6}
				d="M24 12V5"
				transform="rotate({(i * 360) / Math.min(d.count, 12)} 24 24)"
			/>
		{/each}
	</svg>
{:else if d.of === 'chain' || d.of === 'skip'}
	{const shown = $derived(d.count > MOST ? MOST - 1 : d.count)}
	{const width = $derived((d.count > MOST ? MOST : shown) * GAP)}
	<svg
		viewBox="0 0 {width} 38"
		style:width="{width * 0.6}px"
		style:max-width="100%"
		aria-hidden="true"
	>
		{#each { length: shown }, i (i)}
			{#if d.of === 'chain'}
				<ellipse class="link" cx={GAP * (i + 0.5)} cy="19" rx="8" ry="5.5" />
			{:else}
				<circle class="empty" cx={GAP * (i + 0.5)} cy="19" r="5" />
			{/if}
		{/each}
		{#if d.count > MOST}
			{#each [-15, -7, 1] as x (x)}<circle class="more" cx={width - 7 + x} cy="19" r="2.6" />{/each}
		{/if}
	</svg>
{:else}
	<svg class="square" viewBox="0 0 24 24" aria-hidden="true">
		<path
			class="way"
			d={d.of === 'turn'
				? 'M5 8h9a5 5 0 0 1 0 10H8M9 4 5 8l4 4'
				: 'M10 5a7.5 7.5 0 1 0 4 0M10 2v6h-5'}
		/>
	</svg>
{/if}

<style>
	svg {
		display: block;
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.square {
		width: 1.45rem;
		height: 1.45rem;
	}
	.made,
	.link {
		stroke: var(--yarn);
		stroke-width: 6;
	}
	.link {
		stroke-width: 4.5;
	}
	.bump {
		stroke-width: 4;
	}
	.curl {
		stroke-width: 4;
	}
	.thin,
	.empty,
	.way {
		stroke: var(--soft);
		stroke-width: 2.2;
	}
	.dot {
		fill: var(--soft);
	}
	.more {
		fill: var(--yarn);
	}
</style>
