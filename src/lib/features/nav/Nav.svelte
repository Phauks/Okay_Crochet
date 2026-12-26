<script lang="ts">
	import { page } from '$app/state';
	import { library } from '../library/library.svelte.ts';

	/** The pattern you were last making. */
	const making = $derived(library.all.find((p) => p.places.some((n) => n > 0)));
	const at = $derived(page.url.pathname);

	const links = $derived([
		{
			href: '/',
			label: 'Patterns',
			on:
				at === '/' ||
				at.startsWith('/library/') ||
				(at.startsWith('/pattern/') && !at.endsWith('/make')),
			icon: 'M4 5h7v14H4zM13 5h7v14h-7z'
		},
		{
			href: making ? `/pattern/${making.id}/make` : undefined,
			label: 'Making',
			on: at.startsWith('/pattern/') && at.endsWith('/make'),
			icon: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M5 9c5 0 9 4 10 10M9 5c5 1 9 5 10 10'
		},
		{ href: '/add', label: 'Add', on: at === '/add', icon: 'M12 5v14M5 12h14' },
		{
			href: '/learn',
			label: 'Learn',
			on: at.startsWith('/learn'),
			icon: 'M7 20 15 8a3 3 0 1 1 3 4'
		}
	]);
</script>

<nav aria-label="Main">
	<b>Okay Crochet</b>
	{#each links as { href, label, on, icon } (label)}
		<a {href} aria-current={on ? 'page' : undefined} aria-disabled={!href || undefined}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
			{label}
		</a>
	{/each}
</nav>

<style>
	nav {
		position: fixed;
		z-index: 5;
		inset: auto 0 0;
		height: var(--bar);
		padding-bottom: var(--foot);
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		background: var(--ground);
		border-top: 2px solid var(--raised);
	}
	b {
		display: none;
	}
	a {
		display: grid;
		place-content: center;
		justify-items: center;
		font-size: 0.9rem;
		line-height: 1.2;
		font-weight: 600;
		text-decoration: none;
	}
	a[aria-disabled] {
		opacity: 0.4;
	}
	a:focus-visible {
		outline-offset: -3px;
	}
	a[aria-current] {
		color: var(--now);
	}
	svg {
		width: 1.6rem;
		height: 1.6rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (min-width: 60rem) {
		nav {
			inset: 0 auto 0 0;
			width: var(--side);
			height: auto;
			grid-auto-flow: row;
			grid-auto-columns: auto;
			align-content: start;
			gap: 0.25rem;
			padding: calc(1.25rem + var(--head)) 0.75rem 1.25rem
				calc(0.75rem + env(safe-area-inset-left, 0px));
			border-top: 0;
			border-right: 2px solid var(--raised);
		}
		b {
			display: block;
			font: 800 1.35rem/1.1 var(--title);
			padding: 0 0.75rem 1rem;
		}
		a {
			grid-template-columns: auto 1fr;
			place-content: center stretch;
			justify-items: start;
			align-items: center;
			gap: 0.75rem;
			min-height: 2.9rem;
			padding: 0 0.75rem;
			border-radius: 0.75rem;
			font-size: 1.0625rem;
		}
		a[aria-current] {
			background: var(--now);
			color: var(--on-now);
		}
		a:not([aria-current])[href]:hover {
			background: var(--raised);
		}
	}
</style>
