<script lang="ts">
	// What a stitch is for, what patterns call it, and how to make it.
	import type { Lesson } from '#lib/core/crochet/lessons.ts';

	let { lesson }: { lesson: Lesson } = $props();
</script>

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

<style>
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
</style>
