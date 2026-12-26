<script lang="ts">
	import type { Entry } from '#lib/core/library/entry.ts';
	import type { Choices, SavedPattern } from '#lib/core/library/saved.ts';
	import { library } from './library.svelte.ts';

	let {
		saved,
		entry,
		picked,
		words = false
	}: {
		saved?: SavedPattern;
		entry?: Entry;
		/** The size and options chosen before it's saved. */
		picked?: Choices;
		words?: boolean;
	} = $props();
	const on = $derived(saved?.favorite === true);
	const name = $derived(saved?.name ?? entry?.name ?? '');

	/** Making something a favorite saves it too. */
	function press() {
		if (saved) library.change(saved.id, { favorite: !on });
		else if (entry) void library.keep(entry, { ...picked, favorite: true });
	}
</script>

<button
	class={{ words }}
	aria-pressed={on}
	aria-label={words ? undefined : `Favorite ${name}`}
	onclick={press}
>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path d="M12 20.5 4 12.6a5 5 0 0 1 7-7.2l1 1 1-1a5 5 0 0 1 7 7.2z" />
	</svg>
	{#if words}Favorite{/if}
</button>

<style>
	button {
		display: grid;
		place-items: center;
		width: 2.9rem;
		min-height: 2.9rem;
		padding: 0;
		border-radius: 50%;
		background: var(--ground);
	}
	.words {
		grid-template-columns: auto auto;
		gap: 0.5rem;
		width: auto;
		padding: 0.5rem 1rem;
		border-radius: 0.75rem;
		background: var(--raised);
	}
	svg {
		width: 1.5rem;
		height: 1.5rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}
	button[aria-pressed='true'] {
		background: var(--ground);
		color: inherit;
	}
	.words[aria-pressed='true'] {
		background: var(--raised);
	}
	button[aria-pressed='true'] svg {
		fill: var(--yarn);
		stroke: var(--yarn);
	}
</style>
