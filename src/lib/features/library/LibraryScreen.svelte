<script lang="ts">
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { library } from './library.svelte.ts';
	import { progress, readPattern } from './read-pattern.ts';
	import { saveFile } from './save-file.ts';

	let said = $state('');
	const cards = $derived(
		library.all.map((saved) => ({ saved, ...progress(saved, readPattern(saved)) }))
	);

	const where = (saved: SavedPattern, made: number, of: number) =>
		of === 0
			? 'Needs a look'
			: made === 0
				? 'Not started'
				: made >= of
					? 'Finished'
					: `${Math.min(99, Math.max(1, Math.round((made / of) * 100)))}% made`;

	async function keep() {
		const day = new Date().toLocaleDateString('en-CA');
		saveFile(`Okay Crochet ${day}.json`, await library.copy(), 'application/json');
	}
	async function bring(e: Event & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		const got = await library.bringIn(await file.text());
		input.value = '';
		said =
			got === undefined
				? "That file isn't an Okay Crochet copy."
				: got === 0
					? 'Everything in that copy is already here.'
					: `Brought in ${got} ${got === 1 ? 'pattern' : 'patterns'}.`;
	}
</script>

<svelte:head><title>Okay Crochet</title></svelte:head>

<main>
	<header>
		<h1>Okay Crochet</h1>
		<nav class="row">
			<a class="button" href="/learn">Learn stitches</a>
			<a class="button main" href="/add">Add a pattern</a>
		</nav>
	</header>

	{#if library.failing}
		<p class="warn">
			This browser isn't letting the app save. Your patterns may be gone when you close it.
		</p>
	{/if}

	{#if library.ready && cards.length === 0}
		<section class="empty">
			<h2>Crochet patterns in plain English, one stitch at a time</h2>
			<p>
				Add a photo, a PDF or the words of a pattern. You'll get it back in whole sentences, with
				the stitch counts checked and the piece growing in 3D as you go.
			</p>
			<div class="row">
				<a class="button main" href="/add">Add your first pattern</a>
				<a class="button" href="/learn">Start with the stitches</a>
			</div>
		</section>
	{:else}
		<h2>Your patterns</h2>
		<ul>
			{#each cards as { saved, made, of } (saved.id)}
				<li>
					<a href={made > 0 && made < of ? `/pattern/${saved.id}/make` : `/pattern/${saved.id}`}>
						<b>{saved.name}</b>
						<span>{where(saved, made, of)}</span>
						<i aria-hidden="true"><i style:width="{of ? (made / of) * 100 : 0}%"></i></i>
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	<footer>
		<p>Patterns are saved on this device only. Keep a copy in case the browser clears them.</p>
		<div class="row">
			<button onclick={keep} disabled={!cards.length}>Save a copy of everything</button>
			<label class="open">
				Open a copy<input type="file" accept="application/json,.json" onchange={bring} />
			</label>
		</div>
		<p role="status">{said}</p>
	</footer>
</main>

<style>
	main {
		min-height: 100dvh;
		padding: 1rem max(1rem, 5vw) 2rem;
		background: var(--stage);
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}
	h1 {
		font-size: clamp(1.9rem, 6vw, 2.75rem);
	}
	h2 {
		font-size: 1.5rem;
	}
	nav a:not(.main),
	footer button,
	.open {
		background: var(--ground);
	}
	.empty {
		background: var(--ground);
		border-radius: 1.25rem;
		padding: clamp(1.25rem, 4vw, 2.5rem);
		max-width: 44rem;
		display: grid;
		gap: 1rem;
		align-self: start;
	}
	.empty h2 {
		font-size: clamp(1.7rem, 5vw, 2.4rem);
	}
	.warn {
		background: var(--warn);
		color: #2b0f1c;
		border-radius: 0.75rem;
		padding: 0.75rem;
		font-weight: 700;
	}
	ul {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
		gap: 0.75rem;
		align-content: start;
	}
	li a {
		display: grid;
		gap: 0.25rem;
		padding: 1rem 1.25rem 1.25rem;
		border-radius: 1.25rem;
		background: var(--ground);
		text-decoration: none;
	}
	li b {
		font: 800 1.25rem/1.2 var(--title);
		overflow-wrap: anywhere;
	}
	li span,
	footer p {
		color: var(--soft);
	}
	li i {
		display: block;
		height: 0.5rem;
		border-radius: 1rem;
		background: var(--raised);
		overflow: hidden;
	}
	li i {
		margin-top: 0.35rem;
	}
	li i i {
		margin: 0;
		background: var(--yarn);
	}
	footer {
		margin-top: auto;
		padding-top: 2rem;
		display: grid;
		gap: 0.5rem;
		font-size: 0.95rem;
	}
	footer p {
		color: var(--ink);
		min-height: 1.5em;
	}
	.open {
		position: relative;
		display: grid;
		place-items: center;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border-radius: 0.75rem;
		font-weight: 600;
	}
	.open input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	.open:focus-within {
		outline: 3px solid var(--now);
		outline-offset: 2px;
	}
</style>
