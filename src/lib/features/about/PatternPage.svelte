<script lang="ts">
	// A pattern's own page: the piece to turn on one side, and tabs with everything about it on the
	// other. The library's patterns and the ones you've saved both use it.
	import type { Snippet } from 'svelte';
	import { factsOf } from '#lib/core/crochet/facts.ts';
	import type { Entry } from '#lib/core/library/entry.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import type { Swatch } from '#lib/core/library/swatch.ts';
	import Turn from '../finished/Turn.svelte';
	import { lessonsOf } from '../library/cards.ts';
	import type { ReadPattern } from '../library/read-pattern.ts';
	import Needs from './Needs.svelte';
	import Overview from './Overview.svelte';
	import Steps, { type Shown } from './Steps.svelte';
	import Stitches from './Stitches.svelte';
	import { openPart, openTab, type Tab } from './tabs.ts';
	import Tabs from './Tabs.svelte';

	let {
		words,
		read,
		entry,
		saved,
		photo,
		first = 'overview',
		top,
		colors,
		swatch,
		measured,
		after,
		foot,
		...shown
	}: {
		words: Pick<SavedPattern, 'text' | 'terms' | 'size' | 'options'>;
		read: ReadPattern;
		entry?: Entry;
		saved?: SavedPattern;
		/** The page it was read from, to compare with. */
		photo?: string;
		/** The tab that's open until another is chosen. */
		first?: Tab;
		top: Snippet;
		/** Choosing the yarn's colors, among the materials. */
		colors?: Snippet;
		/** The swatch measured for it, and what to do with a new one. */
		swatch?: Swatch;
		measured: (now: Swatch | undefined) => void;
		/** What comes after whichever tab is open. */
		after?: Snippet;
		foot: Snippet;
	} & Shown = $props();

	const facts = $derived(factsOf(read.pattern, read.worked));
	const finishing = $derived(read.pattern.finishing.length);
	const tab = $derived(openTab(first));
	const on = $derived(openPart(facts.parts.length + (finishing ? 1 : 0)));
	/** The part to show on its own, while its instructions are open. */
	const part = $derived(
		tab === 'steps' && facts.parts.length > 1 && facts.parts[on]?.stitches
			? facts.parts[on]
			: undefined
	);

	/** A page with lines to check is most use beside its photo, and otherwise the piece is. */
	const wrong = $derived(read.worked.some((w) => w.problems.length));
	let chosen = $state<'piece' | 'photo'>();
	const looking = $derived(
		!photo ? 'piece' : !facts.stitches ? 'photo' : (chosen ?? (wrong ? 'photo' : 'piece'))
	);
</script>

<main class={{ bare: !facts.stitches && !photo }}>
	<div class="stage">
		{#if looking === 'photo'}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="photo" tabindex="0" role="region" aria-label="The page it was read from">
				<img src={photo} alt="The photographed pattern page this was read from" />
			</div>
		{:else if facts.stitches}
			<Turn {entry} {saved} chosen={words} fill part={part?.at} label={part?.name} />
		{/if}
		<div class="over">
			{#if photo && facts.stitches}
				<button onclick={() => (chosen = looking === 'photo' ? 'piece' : 'photo')}>
					{looking === 'photo' ? 'Show the piece' : 'Show the photo'}
				</button>
			{/if}
		</div>
	</div>
	<section>
		<header>{@render top()}</header>
		<Tabs on={tab} />
		<div class="panel" id="about" role="tabpanel" aria-labelledby="tab-{tab}">
			{#if tab === 'overview'}
				<Overview {facts} {read} {entry} />
			{:else if tab === 'needs'}
				<Needs
					{facts}
					{entry}
					{colors}
					chosen={saved?.colors?.yarns}
					{read}
					terms={words.terms}
					{swatch}
					{measured}
				/>
			{:else if tab === 'steps'}
				<Steps {read} {facts} {on} terms={words.terms} {...shown} />
			{:else}
				<Stitches {facts} lessons={lessonsOf(words.text, words.terms)} terms={words.terms} />
			{/if}
		</div>
		{#if after}<div class="after">{@render after()}</div>{/if}
		<footer>{@render foot()}</footer>
	</section>
</main>

<style>
	/* The piece stays put, and everything about it scrolls on its own beside or below. */
	main {
		height: var(--tall);
		display: grid;
		grid-template: 37% minmax(0, 1fr) / 100%;
	}
	main.bare {
		grid-template-rows: 4.25rem minmax(0, 1fr);
	}
	.stage {
		position: relative;
		overflow: hidden;
		background: var(--raised);
	}
	.photo {
		height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 4.25rem 0.75rem 0.75rem;
	}
	.photo:focus-visible {
		outline-offset: -3px;
	}
	img {
		display: block;
		width: 100%;
		max-width: 40rem;
		margin: auto;
		border-radius: 0.5rem;
	}
	.over {
		position: absolute;
		inset: 0.75rem 0.75rem auto;
		display: flex;
		justify-content: end;
		pointer-events: none;
	}
	.over > * {
		background: var(--ground);
		pointer-events: auto;
	}
	section {
		overflow-y: auto;
		overscroll-behavior: contain;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 50rem;
		margin-inline: auto;
	}
	header,
	.panel,
	.after {
		padding: 1rem max(1rem, 3vw);
		display: grid;
		align-content: start;
		gap: 0.75rem;
	}
	.panel {
		flex: 1;
	}
	.panel :global(h2) {
		font-size: 1.25rem;
		margin-top: 0.75rem;
	}
	.panel > :global(h2:first-child) {
		margin-top: 0;
	}
	footer {
		position: sticky;
		bottom: 0;
		display: flex;
		gap: 0.5rem;
		padding: 0.6rem max(1rem, 3vw);
		background: var(--ground);
		border-top: 2px solid var(--line);
	}
	footer > :global(button) {
		flex: 1;
		min-height: 3.25rem;
	}
	footer > :global(button.main) {
		flex: 2.4;
	}
	@media (min-width: 64rem), (orientation: landscape) and (max-height: 34rem) {
		main {
			grid-template: 100% / 1fr 1.1fr;
		}
	}
</style>
