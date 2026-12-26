<script lang="ts">
	// A line of the pattern as a list: one thing to do at a time, with repeats boxed.
	import type { Block, Do } from '#lib/core/crochet/set-out.ts';
	import StitchDrawing from './StitchDrawing.svelte';

	let { blocks }: { blocks: readonly Block[] } = $props();

	/** Words with the bare numbers picked out, since those are what you look back for. */
	const pieces = (words: string) => words.split(/(\b\d+\b)/);
</script>

{#snippet say(words: string)}
	{#each pieces(words) as piece, i (i)}{#if i % 2}<b>{piece}</b>{:else}{piece}{/if}{/each}
{/snippet}

{#snippet things(list: readonly Do[])}
	<ul>
		{#each list as todo, i (i)}
			<li>
				{#if !todo.inside}<span class="drawing">
						{#if todo.drawing}<StitchDrawing drawing={todo.drawing} />{/if}
					</span>{/if}
				{#if todo.inside}
					<div class="again">
						{@render things(todo.inside)}
						<p><b>{todo.words}</b></p>
					</div>
				{:else}
					<span>
						{@render say(todo.words)}
						{#if todo.means}<small>{todo.means}</small>{/if}
						{#if todo.aside}<small>{todo.aside}</small>{/if}
					</span>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<div class="set-out">
	{#each blocks as block, i (i)}
		{#if block.kind === 'say'}
			<p>{@render say(block.words)}</p>
		{:else if block.kind === 'do'}
			{@render things(block.list)}
		{:else}
			{const times = $derived(/^(\d+) (.+)$/.exec(block.times))}
			<div class="repeat">
				{@render things(block.list)}
				<p class="times">
					{#if times}<strong>{times[1]}</strong> {times[2]}{:else}<b>{block.times}</b>{/if}
				</p>
			</div>
		{/if}
	{/each}
</div>

<style>
	.set-out {
		display: grid;
		gap: 0.4rem;
		margin: 0.35rem 0 0.4rem;
		font-size: 1.1rem;
		line-height: 1.35;
	}
	ul {
		list-style: none;
		display: grid;
		align-content: center;
		gap: 0.3rem;
		padding: 0 0.6rem;
	}
	li {
		display: grid;
		grid-template-columns: 3.4rem minmax(0, 1fr);
		gap: 0.6rem;
	}
	/* A repeat inside a repeat, across the whole width so its words have room. */
	.again {
		grid-column: 1 / -1;
		border: 2px solid var(--ink);
		border-radius: 0.6rem;
		overflow: hidden;
	}
	.repeat .again ul {
		padding: 0.4rem 0.4rem 0.4rem 0;
	}
	.again p {
		padding: 0.2rem 0.6rem;
		text-align: center;
		background: var(--raised);
	}
	.drawing {
		display: flex;
		justify-content: center;
		align-items: flex-start;
	}
	small {
		display: block;
		font-size: 0.95rem;
		line-height: 1.25;
		color: var(--soft);
	}
	.repeat {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 4.9rem;
		border-radius: 0.75rem;
		overflow: hidden;
		background: var(--ground);
	}
	.repeat ul {
		padding: 0.5rem 0.5rem 0.5rem 0.6rem;
	}
	.times {
		display: grid;
		place-content: center;
		justify-items: center;
		padding: 0.35rem;
		text-align: center;
		background: var(--ink);
		color: var(--ground);
	}
	strong {
		font: 800 1.9rem/1 var(--title);
	}
</style>
