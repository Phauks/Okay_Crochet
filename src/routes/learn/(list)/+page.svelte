<script lang="ts">
	import { LESSONS } from '#lib/core/crochet/lessons.ts';
	import LessonScreen from '#lib/features/learn/LessonScreen.svelte';
	import { wide } from '#lib/features/learn/wide.ts';
</script>

<svelte:head><title>Learn stitches · Okay Crochet</title></svelte:head>

{#if wide.current}<LessonScreen lesson={LESSONS[0]} />{/if}
