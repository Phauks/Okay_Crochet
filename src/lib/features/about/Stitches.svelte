<script lang="ts">
	import type { Facts } from '#lib/core/crochet/facts.ts';
	import type { Lesson } from '#lib/core/crochet/lessons.ts';
	import type { Terms } from '#lib/core/crochet/parse.ts';

	let { facts, lessons, terms }: { facts: Facts; lessons: Lesson[]; terms: Terms } = $props();
	const times = (n: number) => (n === 1 ? 'Once' : `${n.toLocaleString('en-US')} times`);
</script>

<p>Everything this pattern asks for. Press one to see how it's made.</p>
<ul>
	{#each lessons as l (l.id)}
		<li>
			<a href="/learn/{l.id}">
				<b>{l.name}</b>
				<span>
					{[
						l.short && `Written ${terms === 'UK' ? l.short.uk : l.short.us}`,
						facts.uses[l.id] && times(facts.uses[l.id]!)
					]
						.filter(Boolean)
						.join('. ')}
				</span>
				<p>{l.what}</p>
			</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		display: grid;
		gap: 0.5rem;
	}
	a {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 1rem;
		padding: 0.8rem 0.9rem;
		border-radius: 0.75rem;
		background: var(--raised);
		text-decoration: none;
	}
	p {
		flex-basis: 100%;
	}
	span {
		color: var(--soft);
	}
</style>
