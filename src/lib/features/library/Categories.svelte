<script lang="ts">
	import { GROUPS } from '#lib/core/library/entry.ts';
	import { groupName, type SavedPattern } from '#lib/core/library/saved.ts';
	import { library } from './library.svelte.ts';

	let { saved, close }: { saved: SavedPattern; close: () => void } = $props();

	let dialog = $state<HTMLDialogElement>();
	let typed = $state('');
	/** Added here and unticked since, so it stays in the list until this closes. */
	let added = $state<string[]>([]);
	const on = $derived(saved.groups ?? []);
	const all = $derived([
		...new Set([...GROUPS, ...library.all.flatMap((p) => p.groups ?? []), ...added])
	]);
	$effect(() => dialog?.showModal());

	const set = (group: string, yes: boolean) =>
		library.change(saved.id, {
			groups: yes ? [...new Set([...on, group])] : on.filter((g) => g !== group)
		});
	function add(e: SubmitEvent) {
		e.preventDefault();
		const name = groupName(typed);
		if (!name) return;
		// "toys" is the "Toys" already there.
		const same = all.find((g) => g.toLowerCase() === name.toLowerCase());
		if (!same) added = [...added, name];
		set(same ?? name, true);
		typed = '';
	}
</script>

<dialog bind:this={dialog} aria-labelledby="categories" onclose={close}>
	<h2 id="categories">Categories</h2>
	<p>Choose as many as you like for {saved.name}.</p>
	<ul>
		{#each all as group (group)}
			<li>
				<label>
					<input
						type="checkbox"
						checked={on.includes(group)}
						onchange={(e) => set(group, e.currentTarget.checked)}
					/>
					{group}
				</label>
			</li>
		{/each}
	</ul>
	<form onsubmit={add}>
		<input
			bind:value={typed}
			maxlength="30"
			aria-label="New category"
			placeholder="New category"
			autocomplete="off"
		/>
		<button disabled={!groupName(typed)}>Add it</button>
	</form>
	<button class="main" onclick={() => dialog?.close()}>Done</button>
</dialog>

<style>
	dialog[open] {
		width: 28rem;
		max-height: calc(100dvh - 2rem);
		display: grid;
		grid-template-rows: auto auto minmax(6rem, 1fr) auto auto;
		gap: 0.75rem;
	}
	ul {
		list-style: none;
		overflow-y: auto;
		max-height: 22rem;
	}
	label {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 2.75rem;
		overflow-wrap: anywhere;
	}
	input[type='checkbox'] {
		flex: none;
		width: 1.5rem;
		height: 1.5rem;
		accent-color: var(--now);
	}
	form {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.5rem;
	}
	form input {
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 2px solid var(--raised);
		border-radius: 0.75rem;
		background: var(--ground);
	}
</style>
