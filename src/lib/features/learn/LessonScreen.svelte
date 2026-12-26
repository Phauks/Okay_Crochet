<script lang="ts">
	import { Canvas } from '@threlte/core';
	import type { Lesson } from '#lib/core/crochet/lessons.ts';
	import { layOut } from '#lib/core/crochet/shape.ts';
	import { PLAIN_YARN } from '#lib/core/crochet/yarn.ts';
	import { readPattern } from '../library/read-pattern.ts';
	import Piece from '../make/Piece.svelte';

	let { lesson }: { lesson: Lesson } = $props();

	// The screen is made afresh for each lesson.
	// svelte-ignore state_referenced_locally
	const { rows } = readPattern({ text: lesson.practice, terms: 'US' }).worked[0];
	const shape = layOut(rows);
	const total = shape.stitches.length;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let made = $state(still ? total : 1);
	let follow = $state(true);

	$effect(() => {
		if (made >= total) return;
		const timer = setTimeout(() => made++, 90);
		return () => clearTimeout(timer);
	});
</script>

<svelte:head><title>{lesson.name} · Okay Crochet</title></svelte:head>

<main>
	<div class="stage">
		<Canvas>
			<Piece
				{shape}
				{made}
				{follow}
				marks={false}
				yarn={PLAIN_YARN}
				takeOver={() => (follow = false)}
			/>
		</Canvas>
		<a class="button" href="/learn">All stitches</a>
		<div class="view">
			<button onclick={() => ((made = 0), (follow = true))} disabled={made < total}>
				Watch it again
			</button>
			<button onclick={() => (follow = true)} disabled={follow}>Reset the view</button>
		</div>
	</div>
	<section>
		<h1>{lesson.name}</h1>
		<p class="what">{lesson.what}</p>
		{#if lesson.short}
			<p>
				Patterns write it as <b>{lesson.short.us}</b>{#if lesson.short.uk !== lesson.short.us}. UK
					patterns write it as <b>{lesson.short.uk}</b>{#if lesson.short.ukName}&nbsp;and call it {lesson
							.short.ukName}{/if}{/if}.
			</p>
		{/if}
		<ol>
			{#each lesson.steps as step (step)}<li>{step}</li>{/each}
		</ol>
		<a class="button main" href="/learn/{lesson.id}/practise">Practise it, one stitch at a time</a>
		<h2>The practice piece, as a pattern would write it</h2>
		<pre>{lesson.practice}</pre>
	</section>
</main>

<style>
	/* The piece stays put, and everything about it scrolls on its own beside or below. */
	main {
		height: var(--tall);
		display: grid;
		grid-template: 40% minmax(0, 1fr) / 100%;
	}
	.stage {
		position: relative;
		background: var(--stage);
		overflow: hidden;
		touch-action: none;
	}
	.stage > a,
	.view {
		position: absolute;
		left: 0.75rem;
	}
	.stage > a,
	.view button {
		background: var(--ground);
	}
	.stage > a {
		top: 0.75rem;
	}
	.view {
		display: flex;
		gap: 0.5rem;
		bottom: 0.75rem;
	}
	.view button:disabled {
		opacity: 1;
		color: var(--soft);
	}
	section {
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 1.25rem max(1rem, 3vw) 2rem;
		max-width: 46rem;
		width: 100%;
		margin-inline: auto;
	}
	h1 {
		font-size: clamp(2rem, 6vw, 2.75rem);
	}
	.what {
		font-size: 1.2rem;
		margin: 0.5rem 0 0.75rem;
	}
	ol {
		padding-inline-start: 1.4rem;
		margin: 1.25rem 0;
		display: grid;
		gap: 0.6rem;
		font-size: 1.15rem;
	}
	.button.main {
		min-height: 3.75rem;
		width: 100%;
		font-size: 1.15rem;
	}
	h2 {
		font-size: 1.1rem;
		margin: 1.75rem 0 0.5rem;
	}
	pre {
		margin: 0;
		white-space: pre-wrap;
		font: inherit;
		color: var(--soft);
	}
	@media (min-width: 64rem), (orientation: landscape) and (max-height: 34rem) {
		main {
			grid-template: 100% / 1.25fr 1fr;
		}
		section {
			padding: 2rem;
		}
	}
</style>
