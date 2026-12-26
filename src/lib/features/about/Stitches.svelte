<script lang="ts">
	import StitchButtons from '../learn/StitchButtons.svelte';
	import type { Facts } from '#lib/core/crochet/facts.ts';
	import type { Lesson } from '#lib/core/crochet/lessons.ts';
	import type { Terms } from '#lib/core/crochet/parse.ts';

	let { facts, lessons, terms }: { facts: Facts; lessons: Lesson[]; terms: Terms } = $props();
	const times = (n: number) => (n === 1 ? 'used once' : `used ${n.toLocaleString('en-US')} times`);
</script>

<p>Everything this pattern asks for. Press one to see how it's made.</p>
<ul>
	{#each lessons as l (l.id)}
		<li>
			<div>
				<StitchButtons lessons={[l]} />
				<span>
					{[
						l.short && `written ${terms === 'UK' ? l.short.uk : l.short.us}`,
						facts.uses[l.id] && times(facts.uses[l.id]!)
					]
						.filter(Boolean)
						.join(', ')}
				</span>
			</div>
			<p>{l.what}</p>
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		display: grid;
		gap: 0.5rem;
	}
	li {
		display: grid;
		gap: 0.4rem;
		padding: 0.8rem 0.9rem;
		border-radius: 0.75rem;
		background: var(--raised);
	}
	div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.25rem 1rem;
	}
	li :global(button[aria-haspopup]) {
		background: var(--ground);
	}
	/* Only the first letter, since abbreviations are written small. */
	span::first-letter {
		text-transform: uppercase;
	}
	span {
		display: inline-block;
		color: var(--soft);
	}
</style>
