<script lang="ts">
	// Names of stitches to press. How to make one opens over the screen you're on, so you never
	// lose your place to look something up.
	import type { Lesson } from '#lib/core/crochet/lessons.ts';
	import Cross from '../close/Cross.svelte';
	import LessonPiece from './LessonPiece.svelte';
	import LessonWords from './LessonWords.svelte';

	let { lessons, opened }: { lessons: readonly Lesson[]; opened?: () => void } = $props();

	let showing = $state<Lesson>();
	let box = $state<HTMLDialogElement>();
	$effect(() => {
		if (showing) box?.showModal();
	});
	function show(lesson: Lesson) {
		opened?.();
		showing = lesson;
	}
</script>

<div class="row stitches">
	{#each lessons as l (l.id)}
		<button aria-haspopup="dialog" onclick={() => show(l)}>{l.name}</button>
	{/each}
</div>

{#if showing}
	<dialog
		bind:this={box}
		aria-labelledby="stitch-name"
		onclose={() => (showing = undefined)}
		onclick={(e) => e.target === e.currentTarget && box?.close()}
		onkeydown={(e) => e.stopPropagation()}
	>
		<div class="help">
			<header>
				<h2 id="stitch-name">{showing.name}</h2>
				<Cross press={() => box?.close()} />
			</header>
			<div class="piece"><LessonPiece lesson={showing} /></div>
			<div class="words"><LessonWords lesson={showing} /></div>
		</div>
	</dialog>
{/if}

<style>
	dialog {
		width: 60rem;
		max-width: min(60rem, calc(100vw - 2rem));
		padding: 0;
		overflow: hidden;
	}
	/* The stitch on the left and how to make it on the right, always the same size. */
	.help {
		display: grid;
		grid-template: auto minmax(0, 1fr) / 1.1fr 1fr;
		height: min(85dvh, 36rem);
	}
	header {
		grid-column: 1 / -1;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem 0.75rem 0.75rem 1.25rem;
	}
	h2 {
		font-size: 1.5rem;
	}
	.words {
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0.5rem 1.25rem 0.5rem;
	}
	/* A phone held upright has no room for two sides, so the stitch goes above the words. */
	@media (max-width: 40rem) and (orientation: portrait) {
		.help {
			grid-template: auto minmax(8rem, 14rem) minmax(0, 1fr) / 100%;
			height: auto;
			max-height: min(85dvh, 42rem);
		}
	}
</style>
