<script lang="ts">
	import { page } from '$app/state';
	import { library } from '#lib/features/library/library.svelte.ts';
	import NotHere from '#lib/features/library/NotHere.svelte';
	import { placed, readPattern } from '#lib/features/library/read-pattern.ts';
	import MakeScreen from '#lib/features/make/MakeScreen.svelte';

	const id = $derived(page.params.id ?? '');
	const saved = $derived(library.get(id));
	const text = $derived(saved?.text);
	const terms = $derived(saved?.terms);
	const size = $derived(saved?.size);
	const options = $derived(saved?.options);
	// Read again only when the words or choices change, not at every stitch.
	const read = $derived(
		text !== undefined && terms ? readPattern({ text, terms, size, options }) : undefined
	);

	/** The step being looked at, when it isn't the one you're on. It outlives a change of words. */
	let look = $state(page.state.look?.step);

	function reach(at: number) {
		if (!saved) return;
		const places = placed(saved, saved.part, at);
		library.change(id, { places, opened: Date.now() });
	}
</script>

<svelte:head><title>{saved?.name ?? 'Pattern'} · Okay Crochet</title></svelte:head>

{#if saved && read?.worked[saved.part]?.rows.length}
	{#key `${id}|${saved.part}|${terms}|${size}|${JSON.stringify(options)}|${text}`}
		<MakeScreen
			pattern={read.pattern}
			worked={read.worked}
			part={saved.part}
			bind:at={() => saved.places[saved.part] ?? 0, reach}
			bind:look
			choose={(part) => ((look = undefined), library.change(id, { part }))}
			back={{ href: `/pattern/${id}`, label: 'Whole pattern' }}
			{saved}
		/>
	{/key}
{:else if saved}
	<NotHere what="That piece" href="/pattern/{id}" label="Whole pattern" />
{:else if library.ready}
	<NotHere what="That pattern" href="/" label="My patterns" />
{/if}
