<script lang="ts">
	// Everything about one of the app's own patterns, to look through before starting it.
	import { goto } from '$app/navigation';
	import { factsOf } from '#lib/core/crochet/facts.ts';
	import type { Entry } from '#lib/core/library/entry.ts';
	import Needs from '../about/Needs.svelte';
	import Overview from '../about/Overview.svelte';
	import Steps from '../about/Steps.svelte';
	import Stitches from '../about/Stitches.svelte';
	import { openPart, openTab } from '../about/tabs.ts';
	import Tabs from '../about/Tabs.svelte';
	import Turn from '../finished/Turn.svelte';
	import Categories from './Categories.svelte';
	import { lessonsOf } from './cards.ts';
	import Heart from './Heart.svelte';
	import { library } from './library.svelte.ts';
	import { readPattern } from './read-pattern.ts';

	let { entry }: { entry: Entry } = $props();

	const saved = $derived(library.savedFrom(entry.id));
	const read = $derived(readPattern(entry));
	const facts = $derived(factsOf(read.pattern, read.worked));
	const finishing = $derived(read.pattern.finishing.length);
	const tab = $derived(openTab('overview'));
	const on = $derived(openPart(facts.parts.length + (finishing ? 1 : 0)));
	/** The part to show on its own, while its instructions are open. */
	const part = $derived(tab === 'steps' && facts.parts.length > 1 ? facts.parts[on] : undefined);
	let sorting = $state(false);

	async function make() {
		const { id } = await library.keep(entry);
		await goto(`/pattern/${id}`);
	}
	/** Choosing categories saves it, so there's something to file. */
	async function sort() {
		await library.keep(entry);
		sorting = true;
	}
</script>

<svelte:head><title>{entry.name} · Okay Crochet</title></svelte:head>

<main>
	<div class="stage">
		<Turn {entry} fill part={part?.at} label={part?.name} />
		<a class="button" href="/">All patterns</a>
	</div>
	<section>
		<header>
			<h1>{entry.name}</h1>
			<p class="what">{entry.what}</p>
			<div class="row">
				<button class="save" disabled={!!saved} onclick={() => library.keep(entry)}>
					{saved ? 'Saved' : 'Save'}
				</button>
				<Heart {saved} {entry} words />
				<button onclick={sort}>Categories</button>
			</div>
		</header>
		<Tabs on={tab} />
		<div class="panel" id="about" role="tabpanel" aria-labelledby="tab-{tab}">
			{#if tab === 'overview'}
				<Overview {facts} {entry} {finishing} />
			{:else if tab === 'needs'}
				<Needs {facts} {entry} notes={read.pattern.notes} terms={entry.terms} />
			{:else if tab === 'steps'}
				<Steps {read} {facts} {on} terms={entry.terms} />
			{:else}
				<Stitches {facts} lessons={lessonsOf(entry.text, entry.terms)} terms={entry.terms} />
			{/if}
		</div>
		<footer>
			<button class="main" onclick={make}>{saved ? 'Open my copy' : 'Make this'}</button>
		</footer>
	</section>
</main>

{#if sorting && saved}<Categories {saved} close={() => (sorting = false)} />{/if}

<style>
	/* The piece stays put, and everything about it scrolls on its own beside or below. */
	main {
		height: var(--tall);
		display: grid;
		grid-template: 40% minmax(0, 1fr) / 100%;
	}
	.stage {
		position: relative;
		overflow: hidden;
	}
	.stage > a {
		position: absolute;
		left: 0.75rem;
		top: 0.75rem;
		background: var(--ground);
	}
	section {
		overflow-y: auto;
		overscroll-behavior: contain;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 50rem;
		margin-inline: auto;
	}
	header,
	.panel {
		padding: 1rem max(1rem, 3vw);
		display: grid;
		align-content: start;
		gap: 0.75rem;
	}
	.panel {
		flex: 1;
	}
	h1 {
		font-size: clamp(1.7rem, 6vw, 2.75rem);
	}
	.what {
		font-size: 1.1rem;
	}
	.save {
		min-width: 5.5rem;
	}
	.panel :global(h2) {
		font-size: 1.25rem;
		margin-top: 0.75rem;
	}
	.panel > :global(h2:first-child) {
		margin-top: 0;
	}
	footer {
		position: sticky;
		bottom: 0;
		padding: 0.6rem max(1rem, 3vw);
		background: var(--ground);
		border-top: 2px solid var(--line);
	}
	footer button {
		width: 100%;
		min-height: 3.25rem;
	}
	@media (min-width: 64rem), (orientation: landscape) and (max-height: 34rem) {
		main {
			grid-template: 100% / 1fr 1.1fr;
		}
	}
</style>
