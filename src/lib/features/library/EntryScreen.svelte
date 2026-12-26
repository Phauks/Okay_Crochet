<script lang="ts">
	// Everything about one of the app's own patterns, to look through before starting it.
	import type { Entry } from '#lib/core/library/entry.ts';
	import PatternPage from '../about/PatternPage.svelte';
	import { begin, beginning } from './begin.ts';
	import Categories from './Categories.svelte';
	import Heart from './Heart.svelte';
	import { library } from './library.svelte.ts';
	import { readPattern } from './read-pattern.ts';

	let { entry }: { entry: Entry } = $props();

	const saved = $derived(library.savedFrom(entry.id));
	const read = $derived(readPattern(entry));
	let sorting = $state(false);

	const make = async () => begin(await library.keep(entry));
	/** Choosing categories saves it, so there's something to file. */
	async function sort() {
		await library.keep(entry);
		sorting = true;
	}
</script>

<svelte:head><title>{entry.name} · Okay Crochet</title></svelte:head>

<PatternPage words={entry} {read} {entry}>
	{#snippet top()}
		<h1>{entry.name}</h1>
		<p class="what">{entry.what}</p>
		<div class="row">
			<button class="save" disabled={!!saved} onclick={() => library.keep(entry)}>
				{saved ? 'Saved' : 'Save'}
			</button>
			<Heart {saved} {entry} words />
			<button onclick={sort}>Categories</button>
		</div>
	{/snippet}
	{#snippet foot()}
		<button class="main" onclick={make}>{beginning(saved)}</button>
	{/snippet}
</PatternPage>

{#if sorting && saved}<Categories {saved} close={() => (sorting = false)} />{/if}

<style>
	h1 {
		font-size: clamp(1.7rem, 6vw, 2.75rem);
	}
	.what {
		font-size: 1.1rem;
	}
	.save {
		min-width: 5.5rem;
	}
</style>
