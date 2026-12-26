<script lang="ts">
	import type { Lesson } from '#lib/core/crochet/lessons.ts';
	import LessonPiece from './LessonPiece.svelte';
	import LessonWords from './LessonWords.svelte';

	let { lesson }: { lesson: Lesson } = $props();
</script>

<svelte:head><title>{lesson.name} · Okay Crochet</title></svelte:head>

<main>
	<div class="stage">
		<LessonPiece {lesson} />
		<a class="button" href="/learn">All stitches</a>
	</div>
	<section>
		<h1>{lesson.name}</h1>
		<LessonWords {lesson} />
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
	}
	.stage > a {
		position: absolute;
		top: 0.75rem;
		left: 0.75rem;
		background: var(--ground);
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
