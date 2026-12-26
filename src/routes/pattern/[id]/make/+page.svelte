<script lang="ts">
	import { page } from '$app/state';
	import { library } from '#lib/features/library/library.svelte.ts';
	import NotHere from '#lib/features/library/NotHere.svelte';
	import { readPattern } from '#lib/features/library/read-pattern.ts';
	import MakeScreen from '#lib/features/make/MakeScreen.svelte';

	const id = $derived(page.params.id ?? '');
	const saved = $derived(library.get(id));
	const text = $derived(saved?.text);
	const terms = $derived(saved?.terms);
	// Read again only when the words change, not at every stitch.
	const read = $derived(text !== undefined && terms ? readPattern({ text, terms }) : undefined);

	function reach(at: number) {
		if (!saved) return;
		const places = Array.from({ length: Math.max(saved.places.length, saved.part + 1) }, (_, i) =>
			i === saved.part ? at : (saved.places[i] ?? 0)
		);
		library.change(id, { places, opened: Date.now() });
	}
</script>

<svelte:head><title>{saved?.name ?? 'Pattern'} · Okay Crochet</title></svelte:head>

{#if saved && read?.worked[saved.part]?.rows.length}
	{#key `${id}|${saved.part}|${terms}|${text}`}
		<MakeScreen
			pattern={read.pattern}
			worked={read.worked}
			part={saved.part}
			bind:at={() => saved.places[saved.part] ?? 0, reach}
			choose={(part) => library.change(id, { part })}
			back={{ href: `/pattern/${id}`, label: 'Whole pattern' }}
			{saved}
		/>
	{/key}
{:else if saved}
	<NotHere what="That piece" href="/pattern/{id}" label="Whole pattern" />
{:else if library.ready}
	<NotHere what="That pattern" href="/" label="My patterns" />
{/if}
