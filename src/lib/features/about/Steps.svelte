<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { Line, MadeRow } from '#lib/core/crochet/pattern.ts';

	/** How to show a line, where there's more to do with it than read it. Each gives its own <li>. */
	export interface Shown {
		line?: Snippet<[{ part: number; at: number; line: Line; rows: MadeRow[] }]>;
		step?: Snippet<[{ at: number; step: string }]>;
		/** Something to say about a part in the list, instead of how long it is. */
		note?: (part: number) => string | undefined;
	}
</script>

<script lang="ts">
	// Every line of the pattern to read through, one part at a time.
	import { sayNote } from '#lib/core/crochet/exact.ts';
	import type { Facts } from '#lib/core/crochet/facts.ts';
	import type { Terms } from '#lib/core/crochet/parse.ts';
	import Parts from '../parts/Parts.svelte';
	import type { ReadPattern } from '../library/read-pattern.ts';
	import { wording } from '../wording/wording.svelte.ts';
	import WordingSwitch from '../wording/WordingSwitch.svelte';
	import Said from './Said.svelte';
	import { long, many, each } from './say.ts';
	import { open } from './tabs.ts';

	let {
		read,
		facts,
		terms,
		on,
		line: showLine,
		step: showStep,
		note
	}: { read: ReadPattern; facts: Facts; terms: Terms; on: number } & Shown = $props();

	const { finishing } = $derived(read.pattern);
	const rows = $derived([
		...facts.parts.map((p) => ({ name: p.name, status: note?.(p.at) ?? each(p) })),
		...(finishing.length
			? [{ name: 'Putting it together', status: many(finishing.length, 'step') }]
			: [])
	]);
	const part = $derived(facts.parts.at(on));
	const lines = $derived(on < facts.parts.length && part ? read.pattern.parts[part.at].lines : []);

	let top = $state<HTMLElement>();
	async function choose(row: number) {
		await open('steps', row);
		// From the end of one part to the start of the next.
		top?.scrollIntoView({ block: 'nearest' });
	}
</script>

<div class="top" bind:this={top}>
	<WordingSwitch />
	{#if rows.length > 1}
		<Parts {rows} {on} {choose} title="Parts" side={false} />
	{/if}
</div>
{#if on < facts.parts.length && part}
	<h2>{part.name}</h2>
	<p class="soft">{long(part)}</p>
	<ol>
		{#each lines as line, i (i + line.source)}
			{const made = $derived(read.worked[part.at].rows.filter((r) => r.line === i))}
			{#if showLine}
				{@render showLine({ part: part.at, at: i, line, rows: made })}
			{:else}
				<li><Said {line} rows={made} {terms} /></li>
			{/if}
		{/each}
	</ol>
{:else if finishing.length}
	<h2>Putting it together</h2>
	<ol class={{ numbered: !showStep }}>
		{#each finishing as step, i (i + step)}
			{#if showStep}
				{@render showStep({ at: i, step })}
			{:else}
				<li>{wording.is === 'short' ? step : sayNote(step, terms)}</li>
			{/if}
		{/each}
	</ol>
{:else}
	<p class="soft">
		I couldn't find any rounds or rows in that. Go back and paste the lines that start with "Rnd" or
		"Row".
	</p>
{/if}
{#if rows.length > 1}
	<div class="row">
		<button disabled={on === 0} onclick={() => choose(on - 1)}>Back</button>
		<button disabled={on >= rows.length - 1} onclick={() => choose(on + 1)}>
			{on < rows.length - 1 ? `Next: ${rows[on + 1].name}` : 'Last part'}
		</button>
	</div>
{/if}

<style>
	.top {
		display: grid;
		gap: 0.75rem;
		/* Clear of the tabs, which stay at the top. */
		scroll-margin-top: 4rem;
	}
	.top :global(button.open) {
		background: var(--raised);
	}
	.soft {
		color: var(--soft);
	}
	ol {
		list-style: none;
		display: grid;
		gap: 0.4rem;
	}
	li {
		padding: 0.7rem 0.9rem;
		border-radius: 0.75rem;
		border: 2px solid var(--raised);
	}
	.numbered {
		list-style: decimal inside;
	}
</style>
