<script lang="ts">
	// The finished piece, to turn and look at from any side. The still picture shows until it's
	// ready, and stays where the device can't draw in 3D.
	import { entryOf } from '#lib/core/crochet/catalogue/catalogue.ts';
	import { untrack } from 'svelte';
	import type { Entry } from '#lib/core/library/entry.ts';
	import type { Choices, SavedPattern } from '#lib/core/library/saved.ts';
	import { planFor } from './pictures.ts';
	import Finished from './Finished.svelte';
	import type { Turning } from './turn.ts';

	let {
		entry,
		saved,
		part,
		label,
		fill = false,
		chosen
	}: {
		entry?: Entry;
		saved?: SavedPattern;
		/** One part on its own, by its place in the pattern, rather than the whole piece. */
		part?: number;
		/** What's being shown, when it isn't the whole piece. */
		label?: string;
		/** Takes the height it's given, rather than being square. */
		fill?: boolean;
		/** The size and options to show, for a pattern that isn't saved. */
		chosen?: Choices;
	} = $props();

	// A saved copy whose words haven't changed is still put together the way the library shows it.
	const own = $derived.by(() => {
		const from = entry ?? (saved?.from ? entryOf(saved.from) : undefined);
		return from?.text && (!saved || saved.text === from.text) ? from : undefined;
	});
	const text = $derived(saved?.text ?? entry?.text ?? '');
	const terms = $derived(saved?.terms ?? entry?.terms ?? 'US');
	const name = $derived(saved?.name ?? entry?.name ?? '');
	const plan = $derived(own?.id);
	const size = $derived((saved ?? chosen)?.size);
	const options = $derived((saved ?? chosen)?.options);

	let box = $state<HTMLElement>();
	let live = $state(false);
	let moved = $state(false);
	let turning: Turning | undefined;

	$effect(() => {
		if (!text || !box) return;
		// New colors are painted on below, so the view stays as it was turned.
		const words = { text, terms, size, options, colors: untrack(() => saved?.colors) };
		const finished = planFor(plan, !!(size || options));
		const holder = box;
		// A fresh canvas each time, because one that has been let go can't be drawn on again.
		const canvas = document.createElement('canvas');
		canvas.tabIndex = 0;
		canvas.setAttribute('role', 'application');
		let gone = false;
		let mine: Turning | undefined;
		import('./turn.ts')
			.then(({ turnFinished }) => {
				if (gone) return;
				holder.append(canvas);
				turning = mine = turnFinished(
					canvas,
					words,
					finished,
					untrack(() => part),
					{
						drawn: (is) => {
							if (gone) return;
							live = true;
							moved = is;
						},
						lost: () => {
							if (!gone) live = false;
						}
					}
				);
				if (saved?.colors !== words.colors) mine.paint(saved?.colors);
			})
			.catch((error) => {
				console.warn(error);
				canvas.remove();
			});
		return () => {
			gone = true;
			live = moved = false;
			mine?.stop();
			turning = undefined;
			canvas.remove();
		};
	});
	const colors = $derived(saved?.colors);
	$effect(() => {
		void colors;
		untrack(() => turning?.paint(colors));
	});
	$effect(() => {
		// Reads `live` for the same reason as below.
		if (live) turning?.show(part);
	});
	$effect(() => {
		// Reads `live` so that a new canvas is named too.
		const words = `${label ? `${label} of ${name}` : `${name}, finished`}, in 3D. Drag it or press the arrow keys to turn it.`;
		if (live) box?.querySelector('canvas')?.setAttribute('aria-label', words);
	});
</script>

<div class={{ turn: true, fill }}>
	<div class={{ box: true, live }} bind:this={box}>
		<div class="still"><Finished entry={own ?? entry} {saved} /></div>
	</div>
	{#if text}
		<div class={{ under: true, live }}>
			<p>
				{#if label}<b>{label}</b>{/if} Drag to turn it
			</p>
			<button disabled={!moved} onclick={() => turning?.reset()}>Reset the view</button>
		</div>
	{/if}
</div>

<style>
	.turn {
		background: var(--raised);
	}
	.box {
		position: relative;
	}
	.fill {
		height: 100%;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
	}
	.fill .box {
		container-type: size;
		display: grid;
		place-items: center;
	}
	.fill .still {
		width: min(100cqw, 100cqh);
	}
	b {
		display: block;
		color: var(--ink);
	}
	.box.live .still {
		visibility: hidden;
	}
	.box :global(canvas) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: grab;
		visibility: hidden;
	}
	.box.live :global(canvas) {
		visibility: visible;
	}
	.box :global(canvas:active) {
		cursor: grabbing;
	}
	.box :global(canvas:focus-visible) {
		outline: 3px solid var(--ink);
		outline-offset: -4px;
		border-radius: 1.25rem;
	}
	/* Its room is kept from the start, so nothing below moves when it appears. */
	.under {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0 0.75rem 0.75rem 1.25rem;
		visibility: hidden;
	}
	.under.live {
		visibility: visible;
	}
	p {
		/* Two lines are no taller than the button, so naming a part doesn't move the piece. */
		line-height: 1.25;
		color: var(--soft);
	}
	button {
		background: var(--ground);
	}
	button:disabled {
		opacity: 1;
		color: var(--soft);
	}
</style>
