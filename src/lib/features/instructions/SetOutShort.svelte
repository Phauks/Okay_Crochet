<script lang="ts">
	// The same layout as SetOut for a long list: no drawings, and each run of things on one line.
	// It's all spans, so it can go inside a button.
	import { inOneRun, type Block } from '#lib/core/crochet/set-out.ts';

	let { blocks }: { blocks: readonly Block[] } = $props();
</script>

<span class="short">
	{#each blocks as block, i (i)}
		{#if block.kind === 'repeat'}
			<span class="repeat">
				<span class="run">{inOneRun(block.list)}</span>
				<b>{block.times}</b>
			</span>
		{:else}
			<span>{block.kind === 'say' ? block.words : inOneRun(block.list)}</span>
		{/if}
	{/each}
</span>

<style>
	.short {
		display: grid;
		gap: 0.25rem;
		justify-items: start;
		line-height: 1.3;
	}
	.repeat {
		display: flex;
		border-radius: 0.5rem;
		overflow: hidden;
		/* Shows on a plain background and on a raised one. */
		background: color-mix(in srgb, var(--line) 40%, transparent);
	}
	.run {
		padding: 0.25rem 0.6rem;
	}
	b {
		flex: none;
		max-width: 5.5rem;
		display: grid;
		place-content: center;
		padding: 0.25rem 0.6rem;
		text-align: center;
		font-size: 0.95rem;
		font-weight: 600;
		background: var(--line);
	}
</style>
