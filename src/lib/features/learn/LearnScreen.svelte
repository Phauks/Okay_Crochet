<script lang="ts">
	import { LESSONS, type Lesson } from '#lib/core/crochet/lessons.ts';

	const groups: { title: string; kind: Lesson['kind'] }[] = [
		{ title: 'Stitches', kind: 'stitch' },
		{ title: 'Simple fabrics and shapes', kind: 'fabric' }
	];
</script>

<svelte:head><title>Learn stitches · Okay Crochet</title></svelte:head>

<main>
	<a class="button" href="/">My patterns</a>
	<h1>Learn stitches</h1>
	{#each groups as { title, kind } (kind)}
		<section>
			<h2>{title}</h2>
			<ul>
				{#each LESSONS.filter((l) => l.kind === kind) as l (l.id)}
					<li>
						<a href="/learn/{l.id}">
							<b>{l.name}</b>
							{#if l.short}<small>
									{l.short.us}{l.short.uk !== l.short.us ? `, or ${l.short.uk} in the UK` : ''}
								</small>{/if}
							<span>{l.what}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</main>

<style>
	main {
		min-height: 100dvh;
		padding: 1rem max(1rem, 5vw) 3rem;
		background: var(--stage);
	}
	main > a {
		background: var(--ground);
	}
	h1 {
		font-size: clamp(2.2rem, 7vw, 3.4rem);
		margin: 1.25rem 0 0;
	}
	h2 {
		font-size: 1.5rem;
		margin: 1.5rem 0 0.75rem;
	}
	ul {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
		gap: 0.75rem;
	}
	li a {
		display: grid;
		align-content: start;
		gap: 0.2rem;
		height: 100%;
		padding: 1rem 1.25rem;
		border-radius: 1.25rem;
		background: var(--ground);
		text-decoration: none;
	}
	b {
		font: 800 1.25rem/1.2 var(--title);
	}
	small {
		font-size: 0.95rem;
		font-weight: 600;
	}
	span {
		color: var(--soft);
	}
</style>
