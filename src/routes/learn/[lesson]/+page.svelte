<script lang="ts">
	import { page } from '$app/state';
	import { LESSONS } from '#lib/core/crochet/lessons.ts';
	import LessonScreen from '#lib/features/learn/LessonScreen.svelte';
	import NotHere from '#lib/features/library/NotHere.svelte';

	const lesson = $derived(LESSONS.find((l) => l.id === page.params.lesson));
</script>

{#if lesson}
	{#key lesson.id}<LessonScreen {lesson} />{/key}
{:else}
	<NotHere what="That lesson" href="/learn" label="All stitches" />
{/if}
