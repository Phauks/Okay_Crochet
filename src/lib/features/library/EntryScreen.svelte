<script lang="ts">
	// Everything about one of the app's own patterns, to look through before starting it.
	import type { Entry } from '#lib/core/library/entry.ts';
	import type { Choices, SavedPattern } from '#lib/core/library/saved.ts';
	import PatternPage from '../about/PatternPage.svelte';
	import { begin, beginning } from './begin.ts';
	import Categories from './Categories.svelte';
	import Heart from './Heart.svelte';
	import { library } from './library.svelte.ts';
	import { showChoices, toChoose } from '../sizes/choosing.ts';
	import Picker from '../sizes/Picker.svelte';
	import { changed, readPattern } from './read-pattern.ts';

	let { entry }: { entry: Entry } = $props();

	const saved = $derived(library.savedFrom(entry.id));
	/** Chosen here before it's saved. A saved copy holds its own. */
	let picked = $state.raw<Choices & Pick<SavedPattern, 'swatch'>>({});
	const { size, options } = $derived<Choices>(saved ?? picked);
	const read = $derived(readPattern({ ...entry, size, options }));
	const first = $derived(toChoose(read.pattern));
	function choose(to: Choices) {
		if (saved) library.change(saved.id, changed(saved, to));
		else picked = { ...picked, ...to };
	}
	const swatch = $derived((saved ?? picked).swatch);
	function measured(now: typeof swatch) {
		if (saved) library.change(saved.id, { swatch: now });
		else picked = { ...picked, swatch: now };
	}
	let sorting = $state(false);

	const make = async () => (first ? showChoices() : begin(await library.keep(entry, picked)));
	/** Choosing categories saves it, so there's something to file. */
	async function sort() {
		await library.keep(entry, picked);
		sorting = true;
	}
</script>

<svelte:head><title>{entry.name} · Okay Crochet</title></svelte:head>

<PatternPage words={{ ...entry, size, options }} {read} {entry} {swatch} {measured}>
	{#snippet top()}
		<h1>{entry.name}</h1>
		<p class="what">{entry.what}</p>
		<div class="row">
			<button class="save" disabled={!!saved} onclick={() => library.keep(entry, picked)}>
				{saved ? 'Saved' : 'Save'}
			</button>
			<Heart {saved} {entry} {picked} words />
			<button onclick={sort}>Categories</button>
		</div>
		<Picker pattern={read.pattern} {options} {choose} />
	{/snippet}
	{#snippet foot()}
		<button class="main" onclick={make}>{first ?? beginning(saved)}</button>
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
