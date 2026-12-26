<script lang="ts" module>
	export interface PartRow {
		name: string;
		/** How far along it is, in a few words. */
		status: string;
		/** From 0 to 1. Left out when there's nothing to measure. */
		full?: number;
		off?: boolean;
	}
</script>

<script lang="ts">
	// Every part of a piece and how far along it is: a list down the side where there's room,
	// or one button that opens the same list.
	import { tick } from 'svelte';
	import Cross from '../close/Cross.svelte';

	let {
		rows,
		on,
		choose,
		title,
		side
	}: {
		rows: PartRow[];
		on: number;
		choose: (row: number) => void;
		title: string;
		side: boolean;
	} = $props();

	let sheet = $state<HTMLDialogElement>();
	let list = $state<HTMLElement>();

	/** Brings the part you're on into the list's own view, without moving the page. */
	function find() {
		const row = list?.querySelector<HTMLElement>('[aria-current]');
		if (!list || !row) return;
		const top = row.offsetTop - list.offsetTop;
		if (top < list.scrollTop) list.scrollTop = top;
		else if (top + row.offsetHeight > list.scrollTop + list.clientHeight)
			list.scrollTop = top + row.offsetHeight - list.clientHeight;
	}
	$effect(() => {
		void on;
		find();
	});
	async function open() {
		sheet?.showModal();
		await tick();
		find();
	}
	function press(i: number) {
		sheet?.close();
		choose(i);
	}
</script>

{#snippet all()}
	<ol bind:this={list}>
		{#each rows as row, i (i)}
			<li>
				<button
					class="part"
					aria-current={i === on ? 'true' : undefined}
					disabled={row.off}
					onclick={() => press(i)}
				>
					<b>{row.name}</b>
					<span>{row.status}</span>
					{#if row.full !== undefined}
						<i aria-hidden="true" style:--full="{row.full * 100}%"></i>
					{/if}
				</button>
			</li>
		{/each}
	</ol>
{/snippet}

{#if side}
	<nav aria-label={title}>
		<h2>Parts</h2>
		{@render all()}
	</nav>
{:else}
	<button class="open" aria-haspopup="dialog" onclick={open}>
		<b>{rows[on].name}</b>
		<span>All parts</span>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
	</button>
	<dialog
		bind:this={sheet}
		aria-label={title}
		onkeydown={(e) => e.stopPropagation()}
		onclick={(e) => e.target === e.currentTarget && sheet?.close()}
	>
		<div>
			<header>
				<h2>{title}</h2>
				<Cross press={() => sheet?.close()} />
			</header>
			{@render all()}
		</div>
	</dialog>
{/if}

<style>
	nav,
	dialog > div {
		display: flex;
		flex-direction: column;
		max-height: 100%;
	}
	nav h2 {
		padding: 1.1rem 0.9rem 0.5rem;
		font-size: 1.2rem;
	}
	ol {
		list-style: none;
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
		display: grid;
		gap: 0.25rem;
		align-content: start;
		padding: 0.25rem;
	}
	.part {
		width: 100%;
		min-height: 3.25rem;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.3rem 0.75rem;
		align-items: baseline;
		padding: 0.55rem 0.75rem;
		background: none;
		text-align: start;
		line-height: 1.25;
	}
	.part b,
	.open b {
		font-weight: 700;
	}
	.part span {
		color: var(--soft);
		font-size: 0.95rem;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	.part i {
		grid-column: 1 / -1;
		height: 0.3rem;
		border-radius: 0.15rem;
		background: linear-gradient(var(--yarn) 0 0) 0 / var(--full) 100% no-repeat var(--line);
	}
	.part[aria-current] {
		background: var(--raised);
		box-shadow: inset 0 0 0 2px var(--ink);
	}
	nav .part {
		grid-template-columns: minmax(0, 1fr);
	}
	.part:focus-visible {
		outline-offset: -3px;
	}

	.open {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		background: var(--ground);
		text-align: start;
	}
	.open b {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.open span {
		flex: none;
		color: var(--soft);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	svg {
		flex: none;
		width: 1.4rem;
		height: 1.4rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	dialog {
		width: 28rem;
		padding: 0;
		overflow: hidden;
	}
	dialog > div {
		max-height: min(80dvh, 40rem);
		padding: 0.75rem;
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding: 0 0 0.5rem 0.75rem;
	}
	header h2 {
		font-size: 1.3rem;
	}
</style>
