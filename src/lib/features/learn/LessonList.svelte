<script lang="ts">
	import { LESSONS, type Lesson } from '#lib/core/crochet/lessons.ts';
	import { wide } from './wide.ts';

	let { on }: { on: string } = $props();

	const groups: { title: string; kind: Lesson['kind'] }[] = [
		{ title: 'Stitches', kind: 'stitch' },
		{ title: 'Simple fabrics and shapes', kind: 'fabric' }
	];
</script>

<svelte:element this={wide.current ? 'nav' : 'main'} class="list" aria-label="Stitches to learn">
	<svelte:element this={wide.current ? 'p' : 'h1'} class="title">Learn stitches</svelte:element>
	{#each groups as { title, kind } (kind)}
		<h2>{title}</h2>
		<ul>
			{#each LESSONS.filter((l) => l.kind === kind) as l (l.id)}
				<li>
					<a
						href="/learn/{l.id}"
						aria-current={wide.current && l.id === on ? 'page' : undefined}
						data-sveltekit-keepfocus
					>
						<b>{l.name}</b>
						{#if l.short}
							<small>
								{l.short.us}{l.short.uk !== l.short.us ? `, UK ${l.short.uk}` : ''}
							</small>
						{/if}
						{#if !wide.current}<span>{l.what}</span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/each}
</svelte:element>

<style>
	.list {
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 1rem 1rem 2rem;
		background: var(--ground);
	}
	.title {
		font: 800 1.75rem/1.08 var(--title);
		margin: 0.5rem 0.75rem 0;
	}
	h2 {
		font-size: 1.1rem;
		margin: 1.25rem 0.75rem 0.35rem;
		color: var(--soft);
	}
	ul {
		list-style: none;
	}
	a {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		column-gap: 0.75rem;
		min-height: 2.75rem;
		padding: 0.4rem 0.75rem;
		border-radius: 0.75rem;
		text-decoration: none;
	}
	a:hover {
		background: var(--raised);
	}
	a[aria-current] {
		background: var(--now);
		color: var(--on-now);
	}
	a:focus-visible {
		outline-offset: -3px;
	}
	b {
		font-weight: 600;
	}
	small {
		font-size: 0.95rem;
	}
	span {
		grid-column: 1 / -1;
		font-size: 0.95rem;
		line-height: 1.35;
		color: var(--soft);
	}
	@media (max-width: 59.99rem) {
		.list {
			min-height: var(--tall);
		}
		li + li {
			border-top: 1px solid var(--raised);
		}
		a {
			padding-block: 0.75rem;
		}
	}
</style>
