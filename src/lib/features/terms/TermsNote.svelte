<script lang="ts">
	// US and UK patterns use the same letters for different stitches. Nothing shows when it makes no
	// difference, and it only asks when the pattern doesn't settle it.
	import type { Terms } from '#lib/core/crochet/parse.ts';
	import { findTerms, termsMatter } from '#lib/core/crochet/terms.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { library } from '../library/library.svelte.ts';
	import { changed } from '../library/read-pattern.ts';

	let { saved }: { saved: SavedPattern } = $props();

	const other = $derived<Terms>(saved.terms === 'US' ? 'UK' : 'US');
	const known = $derived(Boolean(saved.termsChosen || saved.from));
	const found = $derived(findTerms(saved.text));
	const matter = $derived(termsMatter(saved.text) || saved.terms === 'UK');
	const choose = (terms: Terms) => library.change(saved.id, changed(saved, { terms }));
</script>

{#if matter && !known && found !== saved.terms}
	<div class="ask">
		<p id="which"><b>Is this a US or a UK pattern?</b></p>
		<p>It doesn't make it clear, and "dc" is a taller stitch in the US than in the UK.</p>
		<div class="row" role="group" aria-labelledby="which">
			<button onclick={() => choose('US')}>US</button>
			<button onclick={() => choose('UK')}>UK</button>
		</div>
	</div>
{:else if matter}
	<p class="quiet">
		Read as a {saved.terms} pattern.
		<button onclick={() => choose(other)}>It's {other}</button>
	</p>
{/if}

<style>
	.ask {
		margin-top: 0.75rem;
		padding: 0.75rem 1rem;
		border-radius: 0.75rem;
		background: var(--raised);
	}
	.ask button {
		background: var(--ground);
		min-width: 5rem;
	}
	.row {
		margin-top: 0.5rem;
	}
	.quiet {
		color: var(--soft);
	}
	.quiet button {
		padding-inline: 0.25rem;
		background: none;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
