<script lang="ts">
	// Where you are, on every page under a main one: Patterns, then the pattern, then making it.
	// The layout shows it, so a page has nothing to add. Its height comes out of --tall.
	import { page } from '$app/state';
	import { entryOf } from '#lib/core/crochet/catalogue/catalogue.ts';
	import { LESSONS } from '#lib/core/crochet/lessons.ts';
	import { wide } from '../learn/wide.ts';
	import { library } from '../library/library.svelte.ts';
	import { goBackTo } from './go-back.ts';

	const PATTERNS = { href: '/', label: 'Patterns' };
	const LEARN = { href: '/learn', label: 'Learn' };

	const steps = $derived.by(() => {
		const { id = '', lesson = '' } = page.params;
		const pattern = { href: `/pattern/${id}`, label: library.get(id)?.name ?? 'Pattern' };
		const stitch = {
			href: `/learn/${lesson}`,
			label: LESSONS.find((l) => l.id === lesson)?.name ?? 'Stitch'
		};
		switch (page.route.id) {
			case '/library/[id]':
				return [PATTERNS, { href: '', label: entryOf(id)?.name ?? 'Pattern' }];
			case '/pattern/[id]':
				return [PATTERNS, pattern];
			case '/pattern/[id]/make':
				return [PATTERNS, pattern, { href: '', label: 'Making' }];
			case '/learn/(list)/[lesson]':
				// On a wide screen the list is right there beside it.
				return wide.current ? [] : [LEARN, stitch];
			case '/learn/[lesson]/practise':
				return [LEARN, stitch, { href: '', label: 'Practise' }];
			default:
				return [];
		}
	});
	const parent = $derived(steps.at(-2));

	/** Returns to the page as it was left, if you came from it, and otherwise just opens it. */
	function press(e: MouseEvent, href: string) {
		if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		if (goBackTo(href)) e.preventDefault();
	}
</script>

{#if parent}
	<nav class="trail" aria-label="Where you are">
		<a
			class="back"
			href={parent.href}
			aria-label="Back to {parent.label}"
			onclick={(e) => press(e, parent.href)}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
		</a>
		<ol>
			{#each steps as { href, label }, i (i)}
				<li>
					{#if i === steps.length - 1}
						<span aria-current="page">{label}</span>
					{:else}
						<a {href} onclick={(e) => press(e, href)}>{label}</a>
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 7 5 5-5 5" /></svg>
					{/if}
				</li>
			{/each}
		</ol>
	</nav>
{/if}

<style>
	nav {
		position: fixed;
		z-index: 4;
		inset: var(--head) env(safe-area-inset-right, 0px) auto var(--side);
		height: var(--trail);
		display: flex;
		align-items: stretch;
		padding-right: 0.75rem;
		background: var(--ground);
		border-bottom: 2px solid var(--raised);
	}
	ol {
		flex: 1;
		display: flex;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
	}
	/* Main sections and the page you're on are always whole; a long pattern name gives way. */
	li:first-child,
	li:nth-child(3) {
		flex: none;
	}
	a {
		display: grid;
		align-items: center;
		height: 100%;
		color: var(--soft);
		font-weight: 600;
		text-decoration: none;
	}
	li a {
		display: block;
		line-height: calc(var(--trail) - 2px);
		padding-inline: 0.35rem;
		min-width: 2.75rem;
	}
	li a,
	span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	span {
		padding-inline: 0.35rem;
		font-weight: 700;
	}
	a:hover {
		color: var(--ink);
		text-decoration: underline;
	}
	a:focus-visible {
		outline-offset: -3px;
	}
	.back {
		flex: none;
		width: 2.75rem;
		place-items: center;
		color: var(--ink);
	}
	svg {
		flex: none;
		width: 1.4rem;
		height: 1.4rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	li svg {
		width: 1rem;
		height: 1rem;
		color: var(--soft);
	}
</style>
