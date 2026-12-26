<script lang="ts">
	// What a pattern makes: the app's own picture, one drawn from the words, or where to see a photo.
	import type { Entry } from '#lib/core/library/entry.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { pictureOf } from './pictures.ts';

	let { entry, saved }: { entry?: Entry; saved?: SavedPattern } = $props();

	const text = $derived(saved?.text ?? entry?.text ?? '');
	const own = $derived(entry?.text !== undefined && entry.text === text);
	const id = $derived(saved?.id);
	const terms = $derived(saved?.terms ?? 'US');
	const name = $derived(saved?.name ?? entry?.name ?? '');
	let frame = $state<HTMLElement>();
	let drawn = $state('');
	let failed = $state(false);

	$effect(() => {
		// Only new words need a new picture, not a stitch made or a heart pressed.
		if (own || !text || !id || !frame) return;
		const pattern = { id, text, terms };
		let url = '';
		let gone = false;
		const watch = new IntersectionObserver(
			(seen) => {
				if (!seen.some((s) => s.isIntersecting)) return;
				watch.disconnect();
				pictureOf(pattern, () => !gone)
					.then((blob) => {
						if (gone) return;
						if (blob) drawn = url = URL.createObjectURL(blob);
						else failed = true;
					})
					.catch((error) => {
						console.warn(error);
						failed = true;
					});
			},
			{ rootMargin: '200px' }
		);
		watch.observe(frame);
		return () => {
			gone = true;
			watch.disconnect();
			drawn = '';
			failed = false;
			if (url) URL.revokeObjectURL(url);
		};
	});
</script>

<div bind:this={frame}>
	{#if own}
		<img
			src="/finished/{entry!.id}.webp"
			alt="{name}, finished"
			width="480"
			height="480"
			loading="lazy"
		/>
	{:else if drawn}
		<img src={drawn} alt="{name}, finished" width="480" height="480" />
	{:else if !text && entry?.link}
		<p>
			Photo at<br /><b>{new URL(entry.link.href).hostname.replace(/^www\./, '')}</b>
		</p>
	{:else if failed}
		<p>No picture yet</p>
	{/if}
</div>

<style>
	div {
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		background: var(--raised);
		overflow: hidden;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		padding: 6%;
		object-fit: contain;
	}
	p {
		padding: 0.75rem;
		text-align: center;
		color: var(--soft);
		font-size: 0.95rem;
	}
	b {
		color: var(--ink);
		overflow-wrap: anywhere;
	}
</style>
