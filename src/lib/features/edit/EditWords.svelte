<script lang="ts">
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { library } from '../library/library.svelte.ts';
	import { changed } from '../library/read-pattern.ts';

	let { saved, close }: { saved: SavedPattern; close: () => void } = $props();

	// Opened afresh each time.
	// svelte-ignore state_referenced_locally
	let typed = $state(saved.text);
	let box = $state<HTMLDialogElement>();
	$effect(() => box?.showModal());

	function save() {
		if (typed !== saved.text) library.change(saved.id, changed(saved, { text: typed }));
		close();
	}
</script>

<dialog bind:this={box} aria-labelledby="words" oncancel={(e) => (e.preventDefault(), close())}>
	<h2 id="words">Edit all the words</h2>
	<p>Add, remove or reorder lines. Your place is kept where it can be.</p>
	<textarea bind:value={typed} aria-label="All the words of the pattern"></textarea>
	<div class="row">
		<button onclick={close}>Cancel</button>
		<button onclick={() => (typed = saved.original)} disabled={typed === saved.original}>
			Put back the original
		</button>
		<button class="main" onclick={save} disabled={!typed.trim()}>Save the changes</button>
	</div>
</dialog>

<style>
	dialog {
		width: 46rem;
		max-width: calc(100vw - 2rem);
	}
	p {
		color: var(--soft);
		margin: 0.35rem 0 0.75rem;
	}
	textarea {
		width: 100%;
		height: 55dvh;
		margin-bottom: 0.75rem;
		padding: 0.75rem;
		border: 2px solid var(--raised);
		border-radius: 0.75rem;
		background: var(--ground);
		resize: none;
	}
</style>
