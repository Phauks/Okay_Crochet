<script lang="ts">
	// Which size, and which of each option, when a pattern is written for several. Everything else
	// on screen follows: the instructions, the counts, the yarn and the piece.
	import type { Choice, Sizes } from '#lib/core/crochet/sizes.ts';
	import type { Pattern } from '#lib/core/crochet/pattern.ts';
	import type { Choices } from '#lib/core/library/saved.ts';

	let {
		pattern,
		options: chosen,
		choose
	}: {
		pattern: Pick<Pattern, 'sizes' | 'options'>;
		/** The options chosen so far. */
		options: Choices['options'];
		choose: (to: Choices) => void;
	} = $props();

	const uid = $props.id();
	const { sizes, options } = $derived(pattern);
	const pickSize = (size: string) => choose({ size });
	const pickOption = (c: Choice, name: string) => choose({ options: { ...chosen, [c.key]: name } });
</script>

{#snippet group(
	c: Choice,
	title: string,
	fits: Sizes['fits'],
	pick: (name: string) => void,
	i: number
)}
	<section>
		<h2 id="{uid}-{i}">{title}</h2>
		<p>
			{c.chosen ? `You're making ${c.names[c.on]}.` : `Showing ${c.names[c.on]} until you choose.`}
		</p>
		<div class="row" role="group" aria-labelledby="{uid}-{i}">
			{#each c.names as name, n (name)}
				<button aria-pressed={c.chosen && c.on === n} onclick={() => pick(name)}>
					<b>{name}</b>{#if fits[n]}<span>{fits[n]}</span>{/if}
				</button>
			{/each}
		</div>
	</section>
{/snippet}

{#if sizes || options.length}
	<div class="picker" id="choices" tabindex="-1">
		{#if sizes}{@render group(sizes, 'Choose your size', sizes.fits, pickSize, 0)}{/if}
		{#each options as option, i (option.key)}
			{@render group(option, 'Choose one', [], (name) => pickOption(option, name), i + 1)}
		{/each}
	</div>
{/if}

<style>
	.picker {
		display: grid;
		gap: 1rem;
		padding: 0.9rem 1rem 1rem;
		border-radius: 0.75rem;
		background: var(--raised);
		scroll-margin-top: 1rem;
	}
	.picker:focus {
		outline: 3px solid var(--now);
	}
	h2 {
		font-size: 1.2rem;
		margin: 0;
	}
	p {
		color: var(--soft);
	}
	.row {
		margin-top: 0.5rem;
	}
	button {
		min-width: 3.5rem;
		display: grid;
		place-content: center;
		background: var(--ground);
		line-height: 1.25;
	}
	button[aria-pressed='true'] {
		background: var(--ink);
	}
	span {
		font-weight: 400;
	}
</style>
