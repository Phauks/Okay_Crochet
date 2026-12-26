<script lang="ts">
	import { page } from '$app/state';
	import { entryOf } from '#lib/core/crochet/catalogue/catalogue.ts';
	import EntryScreen from '#lib/features/library/EntryScreen.svelte';
	import NotHere from '#lib/features/library/NotHere.svelte';

	const entry = $derived(entryOf(page.params.id));
</script>

{#if entry}
	{#key entry.id}<EntryScreen {entry} />{/key}
{:else}
	<NotHere what="That pattern" href="/" label="All patterns" />
{/if}
