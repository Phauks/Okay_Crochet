<script lang="ts">
	import { page } from '$app/state';
	import { LESSONS } from '#lib/core/crochet/lessons.ts';
	import LessonList from '#lib/features/learn/LessonList.svelte';
	import { wide } from '#lib/features/learn/wide.ts';

	let { children } = $props();
	/** Without room for both, it's the list until a how-to is chosen, and then the how-to. */
	const chosen = $derived(page.params.lesson);
</script>

<div class={{ both: wide.current }}>
	{#if wide.current || !chosen}<LessonList on={chosen ?? LESSONS[0].id} />{/if}
	{@render children()}
</div>

<style>
	div {
		min-height: var(--tall);
		background: var(--stage);
	}
	.both {
		height: var(--tall);
		display: grid;
		grid-template: 100% / 19rem minmax(0, 1fr);
	}
</style>
