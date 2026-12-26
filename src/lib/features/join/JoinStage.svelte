<script lang="ts">
	// The parts coming together in 3D, for the finishing step on screen.
	import { untrack } from 'svelte';
	import type { JoinPlan } from '#lib/core/crochet/join.ts';
	import type { Words } from '../finished/draw.ts';
	import type { Joining } from './scene.ts';

	let {
		words,
		plan,
		full,
		step,
		runs
	}: {
		words: Words;
		plan: JoinPlan;
		/** Parts that are stuffed while they're made. */
		full: ReadonlySet<number>;
		step: number;
		/** Goes up each time it's to be played again. */
		runs: number;
	} = $props();

	let box = $state<HTMLElement>();
	let scene = $state.raw<Joining>();
	let failed = $state(false);

	$effect(() => {
		if (!box) return;
		const holder = box;
		const canvas = document.createElement('canvas');
		let gone = false;
		let mine: Joining | undefined;
		import('./scene.ts')
			.then(({ joinScene }) => {
				if (gone) return;
				holder.append(canvas);
				scene = mine = untrack(() => joinScene(canvas, words, plan, full));
			})
			.catch((error) => {
				console.warn(error);
				canvas.remove();
				failed = true;
			});
		return () => {
			gone = true;
			mine?.stop();
			scene = undefined;
			canvas.remove();
		};
	});
	$effect(() => {
		void runs;
		scene?.show(step, true);
	});
	$effect(() => scene?.paint(words.colors));
	$effect(() => {
		const says = `Step ${step + 1} of putting it together, in 3D. Drag it to turn it.`;
		if (!scene) return;
		const canvas = box?.querySelector('canvas');
		canvas?.setAttribute('role', 'img');
		canvas?.setAttribute('aria-label', says);
	});
</script>

<div bind:this={box}>
	{#if failed}<p>This device can't show it in 3D. The steps below still work.</p>{/if}
</div>

<style>
	div {
		height: 100%;
		display: grid;
		place-items: center;
	}
	div :global(canvas) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: grab;
	}
	p {
		padding: 1rem;
		text-align: center;
	}
</style>
