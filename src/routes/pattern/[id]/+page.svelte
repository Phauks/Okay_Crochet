<script lang="ts">
	import { page } from '$app/state';
	import CheckScreen from '#lib/features/check/CheckScreen.svelte';
	import { onlyLink } from '#lib/features/library/cards.ts';
	import LinkScreen from '#lib/features/library/LinkScreen.svelte';
	import { library } from '#lib/features/library/library.svelte.ts';
	import NotHere from '#lib/features/library/NotHere.svelte';

	const saved = $derived(library.get(page.params.id ?? ''));
</script>

{#if saved}
	{#key saved.id}
		{#if onlyLink(saved)}<LinkScreen {saved} />{:else}<CheckScreen {saved} />{/if}
	{/key}
{:else if library.ready}
	<NotHere what="That pattern" href="/" label="My patterns" />
{/if}
