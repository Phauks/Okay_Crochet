<script lang="ts">
	// Every line of the pattern to read through, one part at a time.
	import { sayNote } from '#lib/core/crochet/exact.ts';
	import type { Facts } from '#lib/core/crochet/facts.ts';
	import type { Terms } from '#lib/core/crochet/parse.ts';
	import Parts from '../parts/Parts.svelte';
	import type { ReadPattern } from '../library/read-pattern.ts';
	import { sayIn, wording } from '../wording/wording.svelte.ts';
	import WordingSwitch from '../wording/WordingSwitch.svelte';
	import { long, many, each } from './say.ts';
	import { open } from './tabs.ts';

	let { read, facts, terms, on }: { read: ReadPattern; facts: Facts; terms: Terms; on: number } =
		$props();

	const { finishing } = $derived(read.pattern);
	const rows = $derived([
		...facts.parts.map((p) => ({ name: p.name, status: each(p) })),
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
		{#each lines as line, i (i)}
			<li>
				{sayIn(
					wording.is,
					line,
					read.worked[part.at].rows.filter((r) => r.line === i),
					terms
				)}
			</li>
		{/each}
	</ol>
{:else}
	<h2>Putting it together</h2>
	<ol class="numbered">
		{#each finishing as step, i (i)}
			<li>{wording.is === 'short' ? step : sayNote(step, terms)}</li>
		{/each}
	</ol>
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
		background: var(--raised);
	}
	.numbered {
		list-style: decimal inside;
	}
</style>
