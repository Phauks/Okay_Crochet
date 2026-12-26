<script lang="ts">
	import { untrack } from 'svelte';
	import { GROUPS } from '#lib/core/library/entry.ts';
	import { search } from '#lib/core/library/search.ts';
	import Finished from '../finished/Finished.svelte';
	import InstallApp from '../install/InstallApp.svelte';
	import { offeredCards, savedCard, type Card } from './cards.ts';
	import { finding } from './finding.svelte.ts';
	import Heart from './Heart.svelte';
	import { library } from './library.svelte.ts';
	import Photos from './Photos.svelte';
	import { PLACES } from './places.ts';
	import { saveFile } from './save-file.ts';

	let said = $state('');
	const saved = $derived(library.all.map(savedCard));
	const groups = $derived([...new Set([...GROUPS, ...library.all.flatMap((p) => p.groups ?? [])])]);
	const group = $derived(groups.includes(finding.group) ? finding.group : '');

	/**
	 * What was saved when this list was laid out. Something saved since keeps its place, so the
	 * card under your finger doesn't move when you press its heart.
	 */
	let settled = $state.raw<ReadonlySet<string>>(new Set());
	$effect.pre(() => {
		void [finding.typed, finding.show, group, library.ready];
		settled = new Set(untrack(() => library.all).map((p) => p.id));
	});

	const found = (cards: Card[]) =>
		search(group ? cards.filter((c) => c.groups.includes(group)) : cards, finding.typed);
	const offered = $derived(
		finding.show !== 'all'
			? []
			: offeredCards().flatMap((card) => {
					const mine = library.savedFrom(card.key);
					return mine && settled.has(mine.id) ? [] : [{ ...card, saved: mine }];
				})
	);
	const sections = $derived(
		[
			{
				title: finding.show === 'favorites' ? 'Your favorites' : 'Saved on this device',
				cards: found(
					finding.show === 'all'
						? saved.filter((c) => settled.has(c.key))
						: saved.filter((c) => finding.show === 'saved' || c.saved?.favorite)
				)
			},
			{ title: 'Ready to make', cards: found(offered.filter((c) => !c.entry?.link)) },
			{ title: 'Free on other sites', cards: found(offered.filter((c) => c.entry?.link)) }
		].filter((s) => s.cards.length)
	);
	const total = $derived(sections.reduce((n, s) => n + s.cards.length, 0));
	/** What to look for elsewhere: the words typed, or else the category. */
	const wanted = $derived(finding.typed.trim() || group);
	function clear() {
		finding.typed = finding.group = '';
		finding.show = 'all';
	}

	const shows = [
		{ id: 'all', label: 'All' },
		{ id: 'saved', label: 'Saved' },
		{ id: 'favorites', label: 'Favorites' }
	] as const;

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
		settled = new Set(library.all.map((p) => p.id));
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
		<h1>Patterns</h1>
		<a class="button main" href="/add">Add a pattern</a>
	</header>

	{#if library.failing}
		<p class="warn">
			This browser isn't letting the app save. Your patterns may be gone when you close it.
		</p>
	{/if}

	<div class="find" role="search">
		<input
			type="search"
			bind:value={finding.typed}
			aria-label="Search patterns"
			placeholder="Search for a hat, a bear, a stitch"
			autocomplete="off"
			enterkeyhint="search"
			onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
		/>
		<div class="shows" role="group" aria-label="Show">
			{#each shows as { id, label } (id)}
				<button aria-pressed={finding.show === id} onclick={() => (finding.show = id)}>
					{label}
				</button>
			{/each}
		</div>
		<select aria-label="Category" bind:value={() => group, (g) => (finding.group = g)}>
			<option value="">Every category</option>
			{#each groups as g (g)}<option>{g}</option>{/each}
		</select>
	</div>
	<p class="count" role="status">
		{library.ready ? `${total} ${total === 1 ? 'pattern' : 'patterns'}` : ''}
	</p>

	{#if library.ready}
		{#each sections as { title, cards } (title)}
			<section aria-label={title}>
				<h2>{title}</h2>
				<ul>
					{#each cards as { key, saved, entry, href, name, note, share } (key)}
						<li>
							<a {href}>
								<Finished {saved} {entry} />
								<b>{name}</b>
								<span>{note}</span>
								{#if share > 0}
									<i aria-hidden="true"><i style:width="{share * 100}%"></i></i>
								{/if}
							</a>
							<div class="heart"><Heart {saved} {entry} /></div>
						</li>
					{/each}
				</ul>
			</section>
		{:else}
			<section class="empty">
				{#if finding.show !== 'all' && !finding.typed.trim() && !group}
					<h2>{finding.show === 'saved' ? 'Nothing saved yet' : 'No favorites yet'}</h2>
					<p>Press the heart on any pattern to save it here as a favorite.</p>
				{:else}
					<h2>Nothing here matches that</h2>
					<p>Try fewer words, or look in every category.</p>
				{/if}
				<div class="row"><button class="main" onclick={clear}>Show every pattern</button></div>
			</section>
		{/each}
		{#if finding.show === 'all'}
			{#key wanted}<Photos {wanted} />{/key}
			<section aria-label="More places to look">
				<h2>More places to look</h2>
				<p class="lead">
					{wanted
						? `Each one opens a search for "${wanted}" on its own site.`
						: 'Type something above and each one opens a search for it.'}
				</p>
				<ul class="places">
					{#each PLACES as { name, what, home, find } (name)}
						<li>
							<a href={wanted && find ? find(wanted) : home} target="_blank" rel="noreferrer">
								<b>{name}</b>
								<span>{what}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}

	<footer>
		<InstallApp />
		<p>Patterns are saved on this device only. Keep a copy in case the browser clears them.</p>
		<div class="row">
			<button onclick={keep} disabled={!library.all.length}>Save a copy of everything</button>
			<label class="open">
				Open a copy<input type="file" accept="application/json,.json" onchange={bring} />
			</label>
		</div>
		<p role="status">{said}</p>
	</footer>
</main>

<style>
	main {
		min-height: var(--tall);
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
	footer .row button,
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
	.warn {
		background: var(--warn);
		color: #2b0f1c;
		border-radius: 0.75rem;
		padding: 0.75rem;
		font-weight: 700;
	}
	.find {
		display: grid;
		grid-template-columns: 1fr;
		gap: 0.5rem;
	}
	.find input,
	.find select {
		width: 100%;
		min-height: 3rem;
		padding: 0 1rem;
		border: 0;
		border-radius: 0.75rem;
		background: var(--ground);
	}
	.shows {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.5rem;
	}
	.shows button:not([aria-pressed='true']) {
		background: var(--ground);
	}
	.count {
		min-height: 1.5em;
		margin-block: -0.35rem;
	}
	section h2 {
		margin-bottom: 0.6rem;
	}
	ul {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, max(9.5rem, 14vw)), 1fr));
		gap: 0.75rem;
	}
	li {
		position: relative;
		display: grid;
	}
	li a {
		display: grid;
		grid-template-rows: auto auto 1fr;
		border-radius: 1.25rem;
		background: var(--ground);
		text-decoration: none;
		overflow: hidden;
		padding-bottom: 0.9rem;
	}
	li b {
		font: 800 1.15rem/1.2 var(--title);
		overflow-wrap: anywhere;
		padding: 0.7rem 0.9rem 0.15rem;
	}
	li span {
		color: var(--soft);
		font-size: 0.98rem;
		line-height: 1.35;
		padding: 0 0.9rem;
	}
	li i {
		display: block;
		height: 0.5rem;
		margin: 0.5rem 0.9rem 0;
		border-radius: 1rem;
		background: var(--raised);
		overflow: hidden;
	}
	li i i {
		margin: 0;
		background: var(--yarn);
	}
	.heart {
		position: absolute;
		top: 0.4rem;
		right: 0.4rem;
	}
	.lead {
		margin-bottom: 0.6rem;
	}
	.places {
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
	}
	@media (min-width: 48rem) {
		.find {
			grid-template-columns: 1fr 20rem 13rem;
		}
	}
	footer {
		margin-top: auto;
		padding-top: 2rem;
		display: grid;
		gap: 0.5rem;
		font-size: 0.95rem;
	}
	footer > p {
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
