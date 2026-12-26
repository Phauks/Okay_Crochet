<script lang="ts">
	// A stitch being made once, close up, and the lesson's practice piece growing on its own.
	import { Canvas } from '@threlte/core';
	import type { Lesson } from '#lib/core/crochet/lessons.ts';
	import { oneStitch } from '#lib/core/crochet/one-stitch.ts';
	import { layOut } from '#lib/core/crochet/shape.ts';
	import { readPattern } from '../library/read-pattern.ts';
	import Piece from '../make/Piece.svelte';
	import Warmth from '../make/Warmth.svelte';
	import OneStitch from './OneStitch.svelte';

	let { lesson }: { lesson: Lesson } = $props();

	// The screen is made afresh for each lesson.
	// svelte-ignore state_referenced_locally
	const { rows } = readPattern({ text: lesson.practice, terms: 'US' }).worked[0];
	const shape = layOut(rows);
	const total = shape.stitches.length;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	// svelte-ignore state_referenced_locally
	const one = oneStitch(lesson.id);
	const end = one ? one.moments.length - 1 : 0;

	/** Showing the one stitch rather than the whole practice piece. */
	let close = $state(one !== undefined);
	let made = $state(still ? total : 1);
	let follow = $state(true);
	/** Coloring the yarn from the first of it to the newest. */
	let thread = $state(false);
	/** The moment of the one stitch, and the one it's moving to. */
	let at = $state(still && one ? one.moments.findLastIndex((m) => m.step === 0) : 0);
	// svelte-ignore state_referenced_locally
	let to = $state(still ? at : end);

	$effect(() => {
		if (close || made >= total) return;
		const timer = setTimeout(() => made++, 90);
		return () => clearTimeout(timer);
	});

	const MOVE = 900;
	const REST = 450;
	$effect(() => {
		if (!close || !one) return;
		const goal = to;
		let frame = 0;
		let last = performance.now();
		/** Time spent on the way to the next moment, and then resting there. */
		let spent = 0;
		const tick = (now: number) => {
			spent += Math.min(now - last, 100);
			last = now;
			const from = Math.floor(at + 1e-6);
			const t = Math.min(1, spent / MOVE);
			if (spent >= MOVE + REST || (t === 1 && from + 1 >= goal)) {
				at = from + 1;
				spent = 0;
			} else at = from + Math.min(0.999, t * t * (3 - 2 * t));
			if (at < goal) frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame((now) => {
			if (at < goal) {
				// Picks up part way if it was stopped there.
				last = now;
				tick(now);
			}
		});
		return () => cancelAnimationFrame(frame);
	});

	const step = $derived(one ? one.moments[Math.min(end, Math.ceil(at - 1e-6))].step : 0);
	const steps = $derived(lesson.steps.length);
	/** Plays one written step on its own, or goes back to where it began. */
	function toStep(n: number) {
		if (!one) return;
		const first = one.moments.findIndex((m) => m.step === n);
		const last = one.moments.findLastIndex((m) => m.step === n);
		at = still ? last : Math.max(0, first - 1);
		to = last;
		follow = true;
	}
	function again() {
		follow = true;
		if (!close) made = 0;
		else {
			at = 0;
			to = end;
		}
	}
	const playing = $derived(close ? at < to : made < total);
</script>

<div class="stage">
	<div class="view">
		<Canvas>
			{#if close && one}
				<OneStitch stitch={one} {at} {follow} {thread} takeOver={() => (follow = false)} />
			{:else}
				<Piece {shape} {made} {follow} {thread} marks={false} takeOver={() => (follow = false)} />
			{/if}
		</Canvas>
		{#if thread}<div class="legend"><Warmth /></div>{/if}
		<button class="reset" onclick={() => (follow = true)} disabled={follow}>Reset the view</button>
	</div>
	{#if one}
		<div class="which" role="group" aria-label="What to show">
			<button aria-pressed={close} onclick={() => ((close = true), again())}>One stitch</button>
			<button aria-pressed={!close} onclick={() => ((close = false), (follow = true))}>
				Whole piece
			</button>
		</div>
	{/if}
	<div class="foot">
		{#if close}
			<p class="say">{lesson.steps[step]}</p>
			<div class="steps">
				<button aria-label="Step back" disabled={step === 0} onclick={() => toStep(step - 1)}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg>
				</button>
				<span>Step {step + 1} of {steps}</span>
				<button
					aria-label="Next step"
					disabled={step === steps - 1}
					onclick={() => toStep(step + 1)}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
				</button>
			</div>
		{/if}
		<button aria-pressed={thread} onclick={() => (thread = !thread)}>Yarn path</button>
		<button class="again" aria-label="Watch it again" onclick={again} disabled={playing}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4.6 10A8 8 0 1 1 4 14" /></svg>
		</button>
	</div>
</div>

<style>
	.stage {
		position: relative;
		height: 100%;
		background: var(--stage);
		container: stage / size;
		display: grid;
		grid-template: minmax(0, 1fr) auto / 100%;
	}
	.view {
		position: relative;
		overflow: hidden;
		touch-action: none;
	}
	.reset {
		position: absolute;
		right: 0.75rem;
		bottom: 0;
	}
	.legend {
		position: absolute;
		left: 0.75rem;
		bottom: 0.25rem;
	}
	/* Out of the way until there's something to put back. */
	.reset:disabled {
		opacity: 0;
	}
	.which {
		position: absolute;
		top: 0.75rem;
		right: 0.75rem;
		display: flex;
		gap: 0.25rem;
	}
	.foot {
		padding: 0.5rem 0.75rem 0.75rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.say {
		flex-basis: 100%;
		min-height: 3em;
		font-weight: 600;
		text-wrap: balance;
	}
	.steps {
		display: flex;
		align-items: center;
		border-radius: 0.75rem;
		background: var(--ground);
		font-variant-numeric: tabular-nums;
	}
	.steps button,
	.again {
		display: grid;
		place-items: center;
		width: 2.75rem;
		padding: 0;
	}
	svg {
		width: 1.4rem;
		height: 1.4rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	button:not([aria-pressed='true']) {
		background: var(--ground);
	}
	.foot button:disabled {
		opacity: 1;
		color: var(--soft);
	}
	/* The words are written out below, so a small space is kept for the stitch. */
	@container stage (max-height: 26rem) {
		.say {
			display: none;
		}
	}
</style>
