<script lang="ts">
	import { LESSONS, type Lesson } from '#lib/core/crochet/lessons.ts';
	import LessonPiece from './LessonPiece.svelte';
	import LessonWords from './LessonWords.svelte';
	import { wide } from './wide.ts';

	let { lesson }: { lesson: Lesson } = $props();
	const at = $derived(LESSONS.indexOf(lesson));
	const near = $derived([
		{ way: 'Back', to: LESSONS[at - 1] },
		{ way: 'Next', to: LESSONS[at + 1] }
	]);
</script>

<svelte:head><title>{lesson.name} · Okay Crochet</title></svelte:head>

<main>
	<div class="lesson">
		<div class="stage">
			{#key lesson.id}<LessonPiece {lesson} />{/key}
			{#if !wide.current}<a class="button" href="/learn">All stitches</a>{/if}
		</div>
		<section>
			<h1>{lesson.name}</h1>
			<LessonWords {lesson} />
			<a class="button main" href="/learn/{lesson.id}/practise">
				Practise it, one stitch at a time
			</a>
			<h2>The practice piece, as a pattern would write it</h2>
			<pre>{lesson.practice}</pre>
			{#if !wide.current}
				<div class="near">
					{#each near as { way, to } (way)}
						{#if to}
							<a class="button" href="/learn/{to.id}" aria-label="{way}: {to.name}">
								<small>{way}</small>{to.name}
							</a>
						{:else}<span></span>{/if}
					{/each}
				</div>
			{/if}
		</section>
	</div>
</main>

<style>
	/* The piece stays put, and everything about it scrolls on its own beside or below. */
	main {
		height: var(--tall);
		container: lesson / size;
	}
	.lesson {
		height: 100%;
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
		background: var(--ground);
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 1.25rem max(1rem, 3vw) 2rem;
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
	.near {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
		margin-top: 1.75rem;
	}
	.near a {
		min-height: 3.75rem;
	}
	small {
		font-weight: 400;
		color: var(--soft);
	}
	pre {
		margin: 0;
		white-space: pre-wrap;
		font: inherit;
		color: var(--soft);
	}
	@container lesson (min-width: 48rem) or ((orientation: landscape) and (max-height: 34rem)) {
		.lesson {
			grid-template: 100% / 1.15fr 1fr;
		}
		section {
			padding: 2rem;
		}
	}
</style>
