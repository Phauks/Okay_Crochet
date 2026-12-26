<script lang="ts">
	// A link saved when the library still listed patterns on other sites. There's no design to draw.
	import { goto } from '$app/navigation';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { siteOf } from './cards.ts';
	import Categories from './Categories.svelte';
	import Heart from './Heart.svelte';
	import { library } from './library.svelte.ts';

	let { saved }: { saved: SavedPattern & { link: string } } = $props();
	/** This maker asks people not to copy patterns into other apps. */
	const askedNot = $derived(siteOf(saved.link) === 'sweetsofties.com');
	let sorting = $state(false);

	async function remove() {
		await goto('/');
		await library.remove(saved.id);
	}
</script>

<svelte:head><title>{saved.name} · Okay Crochet</title></svelte:head>

<main>
	<a class="button" href="/">All patterns</a>
	<section>
		<h1>{saved.name}</h1>
		<p>
			This is a link to {siteOf(saved.link)}.{askedNot
				? ''
				: ' Read it in this app to see its steps and its finished piece.'}
		</p>
		<div class="row">
			{#if !askedNot}
				<a class="button main" href="/add?url={encodeURIComponent(saved.link)}">
					Read it in this app
				</a>
			{/if}
			<a class="button" href={saved.link} target="_blank" rel="noreferrer">Open their page</a>
		</div>
		<div class="row">
			<Heart {saved} words />
			<button onclick={() => (sorting = true)}>Categories</button>
			<button onclick={remove}>Delete it</button>
		</div>
	</section>
</main>

{#if sorting}<Categories {saved} close={() => (sorting = false)} />{/if}

<style>
	main {
		min-height: var(--tall);
		padding: 1rem max(1rem, 5vw) 3rem;
		background: var(--stage);
		display: grid;
		align-content: start;
		justify-items: start;
		gap: 1rem;
	}
	main > a {
		background: var(--ground);
	}
	section {
		background: var(--ground);
		border-radius: 1.25rem;
		padding: 1.25rem;
		max-width: 44rem;
		display: grid;
		gap: 0.75rem;
	}
	h1 {
		font-size: clamp(1.9rem, 6vw, 2.75rem);
	}
</style>
