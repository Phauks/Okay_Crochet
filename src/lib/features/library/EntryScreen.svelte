<script lang="ts">
	import { goto } from '$app/navigation';
	import type { Entry } from '#lib/core/library/entry.ts';
	import Finished from '../finished/Finished.svelte';
	import Categories from './Categories.svelte';
	import { lessonsOf } from './cards.ts';
	import Heart from './Heart.svelte';
	import { library } from './library.svelte.ts';

	let { entry }: { entry: Entry } = $props();

	const saved = $derived(library.savedFrom(entry.id));
	const lessons = $derived(entry.text ? lessonsOf(entry.text, entry.terms) : []);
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
	async function toggle() {
		if (!saved) await library.keep(entry);
		else await library.remove(saved.id);
	}
</script>

<svelte:head><title>{entry.name} · Okay Crochet</title></svelte:head>

<main>
	<a class="button back" href="/">All patterns</a>
	<div class="picture"><Finished {entry} /></div>
	<div class="words">
		<h1>{entry.name}</h1>
		<p class="what">{entry.what}</p>
		<div class="row">
			{#if entry.link}
				<a class="button main" href={entry.link.href} target="_blank" rel="noreferrer">
					Open their page
				</a>
				{#if !entry.link.unread}<a
						class="button"
						href="/add?url={encodeURIComponent(entry.link.href)}"
					>
						Read it in this app
					</a>{/if}
			{:else}
				<button class="main" onclick={make}>{saved ? 'Open my copy' : 'Make this'}</button>
			{/if}
		</div>
		<div class="row">
			{#if entry.link || !saved}
				<button class="save" aria-pressed={!!saved} onclick={toggle}>
					{saved ? 'Saved' : 'Save'}
				</button>
			{:else}
				<button class="save" disabled>Saved</button>
			{/if}
			<Heart {saved} {entry} words />
			<button onclick={sort}>Categories</button>
		</div>
		<dl>
			{#if entry.level}<dt>Level</dt>
				<dd>{entry.level}</dd>{/if}
			{#if entry.size}<dt>Size</dt>
				<dd>{entry.size}</dd>{/if}
			{#if entry.needs}<dt>You'll need</dt>
				<dd>
					<ul>
						{#each entry.needs as need (need)}<li>{need}</li>{/each}
					</ul>
				</dd>{/if}
			{#if lessons.length}<dt>Stitches</dt>
				<dd class="lessons">
					{#each lessons as l (l.id)}<a class="button" href="/learn/{l.id}">{l.name}</a>{/each}
				</dd>{/if}
			<dt>Where it's from</dt>
			<dd>{entry.source}</dd>
			{#if entry.text}<dt>The picture</dt>
				<dd>Drawn by the app from the pattern's own stitches. It isn't a photo.</dd>{/if}
		</dl>
	</div>
</main>

{#if sorting && saved}<Categories {saved} close={() => (sorting = false)} />{/if}

<style>
	main {
		min-height: var(--tall);
		padding: 1rem max(1rem, 5vw) 3rem;
		background: var(--stage);
		display: grid;
		align-content: start;
		gap: 1rem;
	}
	.back {
		justify-self: start;
		background: var(--ground);
	}
	.picture {
		border-radius: 1.25rem;
		overflow: hidden;
		width: 100%;
		max-width: min(32rem, 60vh);
		justify-self: center;
	}
	.words {
		background: var(--ground);
		border-radius: 1.25rem;
		padding: 1.25rem;
		display: grid;
		align-content: start;
		gap: 0.75rem;
	}
	h1 {
		font-size: clamp(1.9rem, 6vw, 2.75rem);
	}
	.what {
		font-size: 1.15rem;
	}
	.save {
		min-width: 5.5rem;
	}
	dt {
		font: 800 1.1rem/1.2 var(--title);
		margin-top: 1rem;
	}
	dd {
		margin: 0.25rem 0 0;
	}
	dd ul {
		padding-left: 1.2rem;
	}
	.lessons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	@media (min-width: 60rem) {
		main {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			align-items: start;
		}
		.back {
			grid-column: 1 / -1;
		}
	}
</style>
