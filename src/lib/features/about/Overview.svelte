<script lang="ts">
	import type { Facts } from '#lib/core/crochet/facts.ts';
	import type { Sizes } from '#lib/core/crochet/sizes.ts';
	import type { Entry } from '#lib/core/library/entry.ts';
	import { each, many } from './say.ts';
	import { open } from './tabs.ts';

	let {
		facts,
		entry,
		finishing,
		sizes
	}: { facts: Facts; entry?: Entry; finishing: number; sizes?: Sizes } = $props();

	const size = $derived(
		sizes?.chosen
			? [sizes.names[sizes.on], sizes.fits.at(sizes.on)].filter(Boolean).join(', ')
			: entry?.size
	);

	const round = $derived(facts.parts.some((p) => p.rounds));
	const flat = $derived(facts.parts.some((p) => p.rows));
	const quick = $derived(
		[
			['Level', entry?.level],
			['Size', size],
			['Pieces to make', facts.pieces],
			['Stitches in all', facts.stitches.toLocaleString('en-US')],
			['Yarn colors', facts.yarns.length || undefined],
			[
				'Made',
				round && flat
					? 'In the round, and flat'
					: round
						? 'In the round'
						: flat
							? 'Flat'
							: undefined
			]
		].filter((f): f is [string, string | number] => f[1] !== undefined)
	);
</script>

<dl>
	{#each quick as [name, value] (name)}
		<div>
			<dt>{name}</dt>
			<dd>{value}</dd>
		</div>
	{/each}
</dl>
<h2>What you'll make, in order</h2>
<ol>
	{#each facts.parts as part, i (part.at)}
		<li>
			<button onclick={() => open('steps', i)}>
				<b>{part.name}</b><span>{each(part)}</span>
			</button>
		</li>
	{/each}
	{#if finishing}
		<li>
			<button onclick={() => open('steps', facts.parts.length)}>
				<b>Putting it together</b><span>{many(finishing, 'step')}</span>
			</button>
		</li>
	{/if}
</ol>
{#if entry}
	<h2>Source</h2>
	<p>{entry.source}</p>
{/if}

<style>
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: 0.5rem;
	}
	dl div {
		padding: 0.7rem 0.9rem;
		border-radius: 0.75rem;
		background: var(--raised);
	}
	dt {
		color: var(--soft);
		font-size: 0.95rem;
	}
	dd {
		margin: 0;
		font: 800 1.15rem/1.25 var(--title);
	}
	ol {
		list-style: none;
		display: grid;
		gap: 0.4rem;
	}
	button {
		width: 100%;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 1rem;
		text-align: start;
	}
	span {
		font-weight: 400;
	}
</style>
