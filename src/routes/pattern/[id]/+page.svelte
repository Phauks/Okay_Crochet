<script lang="ts">
	import { page } from '$app/state';
	import CheckScreen from '#lib/features/check/CheckScreen.svelte';
	import { library } from '#lib/features/library/library.svelte.ts';
	import NotHere from '#lib/features/library/NotHere.svelte';

	const saved = $derived(library.get(page.params.id ?? ''));
</script>

{#if saved}
	{#key saved.id}<CheckScreen {saved} />{/key}
{:else if library.ready}
	<NotHere what="That pattern" href="/" label="My patterns" />
{/if}
