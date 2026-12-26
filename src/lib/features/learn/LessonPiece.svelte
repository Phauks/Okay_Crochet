<script lang="ts">
	// A lesson's practice piece, growing on its own, to watch again or turn round.
	import { Canvas } from '@threlte/core';
	import type { Lesson } from '#lib/core/crochet/lessons.ts';
	import { layOut } from '#lib/core/crochet/shape.ts';
	import { PLAIN_YARN } from '#lib/core/crochet/yarn.ts';
	import { readPattern } from '../library/read-pattern.ts';
	import Piece from '../make/Piece.svelte';

	let { lesson }: { lesson: Lesson } = $props();

	// The screen is made afresh for each lesson.
	// svelte-ignore state_referenced_locally
	const { rows } = readPattern({ text: lesson.practice, terms: 'US' }).worked[0];
	const shape = layOut(rows);
	const total = shape.stitches.length;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let made = $state(still ? total : 1);
	let follow = $state(true);

	$effect(() => {
		if (made >= total) return;
		const timer = setTimeout(() => made++, 90);
		return () => clearTimeout(timer);
	});
</script>

<div class="stage">
	<Canvas>
		<Piece
			{shape}
			{made}
			{follow}
			marks={false}
			yarn={PLAIN_YARN}
			takeOver={() => (follow = false)}
		/>
	</Canvas>
	<div class="view">
		<button onclick={() => ((made = 0), (follow = true))} disabled={made < total}>
			Watch it again
		</button>
		<button onclick={() => (follow = true)} disabled={follow}>Reset the view</button>
	</div>
</div>

<style>
	.stage {
		position: relative;
		height: 100%;
		background: var(--stage);
		overflow: hidden;
		touch-action: none;
	}
	.view {
		position: absolute;
		left: 0.75rem;
		bottom: 0.75rem;
		display: flex;
		gap: 0.5rem;
	}
	button {
		background: var(--ground);
	}
	button:disabled {
		opacity: 1;
		color: var(--soft);
	}
</style>
