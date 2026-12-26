<script lang="ts">
	import { open, TABS, type Tab } from './tabs.ts';

	let { on }: { on: Tab } = $props();
	let list = $state<HTMLElement>();

	/** Arrow keys move along the tabs, as people using a keyboard expect. */
	function press(e: KeyboardEvent) {
		const at = TABS.findIndex((t) => t.id === on);
		const to = {
			ArrowRight: (at + 1) % TABS.length,
			ArrowLeft: (at + TABS.length - 1) % TABS.length,
			Home: 0,
			End: TABS.length - 1
		}[e.key];
		if (to === undefined) return;
		e.preventDefault();
		list?.querySelectorAll('button')[to].focus();
		void open(TABS[to].id);
	}
</script>

<div class="tabs" role="tablist" aria-label="About this pattern" bind:this={list}>
	{#each TABS as { id, label } (id)}
		<button
			id="tab-{id}"
			role="tab"
			aria-selected={on === id}
			aria-controls="about"
			tabindex={on === id ? 0 : -1}
			onkeydown={press}
			onclick={() => open(id)}
		>
			{label}
		</button>
	{/each}
</div>

<style>
	.tabs {
		position: sticky;
		z-index: 1;
		top: 0;
		display: flex;
		flex-wrap: wrap;
		background: var(--ground);
		border-bottom: 2px solid var(--line);
	}
	button {
		flex: 1 1 auto;
		padding-inline: 0.4rem;
		border-radius: 0;
		background: none;
		color: var(--soft);
		border-bottom: 4px solid transparent;
	}
	button[aria-selected='true'] {
		color: var(--ink);
		border-color: var(--now);
	}
	button:focus-visible {
		outline-offset: -3px;
	}
</style>
