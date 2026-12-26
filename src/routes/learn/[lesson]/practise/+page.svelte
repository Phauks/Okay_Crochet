<script lang="ts">
	import { page } from '$app/state';
	import { LESSONS } from '#lib/core/crochet/lessons.ts';
	import NotHere from '#lib/features/library/NotHere.svelte';
	import { readPattern } from '#lib/features/library/read-pattern.ts';
	import MakeScreen from '#lib/features/make/MakeScreen.svelte';

	const lesson = $derived(LESSONS.find((l) => l.id === page.params.lesson));
	const read = $derived(lesson && readPattern({ text: lesson.practice, terms: 'US' }));
	let at = $state(0);
</script>

<svelte:head><title>Practise · Okay Crochet</title></svelte:head>

{#if lesson && read}
	<MakeScreen
		pattern={read.pattern}
		worked={read.worked}
		part={0}
		bind:at
		choose={() => {}}
		back={{ href: `/learn/${lesson.id}`, label: lesson.name }}
	/>
{:else}
	<NotHere what="That lesson" href="/learn" label="All stitches" />
{/if}
