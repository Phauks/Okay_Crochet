<script lang="ts">
	import { Canvas } from '@threlte/core';
	import {
		HOW_TO,
		sayAfter,
		sayBefore,
		sayPart,
		sayStitch,
		STITCH_NAMES,
		TOGETHER
	} from '#lib/core/crochet/english.ts';
	import { yarnColour } from '#lib/core/crochet/yarn.ts';
	import type { Pattern } from '#lib/core/crochet/pattern.ts';
	import { layOut } from '#lib/core/crochet/shape.ts';
	import { shortBefore, shortStitch } from '#lib/core/crochet/short.ts';
	import type { Worked } from '#lib/core/crochet/work.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import EditLine from '../edit/EditLine.svelte';
	import { sayIn, wording } from '../wording/wording.svelte.ts';
	import WordingSwitch from '../wording/WordingSwitch.svelte';
	import Piece from './Piece.svelte';

	let {
		pattern,
		worked,
		part,
		at = $bindable(),
		choose,
		back,
		saved
	}: {
		pattern: Pattern;
		worked: Worked[];
		part: number;
		at: number;
		choose: (part: number) => void;
		back: { href: string; label: string };
		/** The pattern as kept, when its words can be changed from here. */
		saved?: SavedPattern;
	} = $props();

	// The screen is made afresh for each part, so its shape is worked out once.
	// svelte-ignore state_referenced_locally
	const rows = worked[part].rows;
	// svelte-ignore state_referenced_locally
	const making = pattern.parts[part];
	const yarn = yarnColour(making.lines.find((l) => l.yarn)?.yarn?.colour);
	/** Showing how the parts go together, rather than this part. */
	let sewing = $state(false);
	let names = $state<HTMLElement>();
	const shape = layOut(rows);
	const total = shape.stitches.length;
	let playing = $state(false);
	let follow = $state(true);
	let marks = $state(false);
	/** The line being changed, or -1. */
	let editing = $state(-1);
	const short = $derived(wording.is === 'short');
	const terms = $derived(saved?.terms ?? 'US');

	const now = $derived(Math.min(at, total));
	const done = $derived(now >= total);
	const next = $derived(shape.stitches[Math.min(now, total - 1)]);
	const row = $derived(rows[next.row]);
	const line = $derived(pattern.parts[part].lines[row.line]);
	const word = $derived(
		row.kind === 'chain'
			? 'Starting chain'
			: `${row.kind === 'round' ? 'Round' : 'Row'} ${row.number}`
	);
	const how = $derived(next.made.kind === 'decrease' ? TOGETHER : HOW_TO[next.made.stitch]);
	const lineRows = $derived(rows.filter((r) => r.line === row.line));
	/** The next part with anything to make, or -1 after the last. */
	const after = $derived(worked.findIndex((w, i) => i > part && w.rows.length > 0));
	const before = $derived(
		next.at !== 0 || done ? '' : (short ? shortBefore : sayBefore)(making, rows, next.row)
	);
	const lastNumber = $derived(rows.at(-1)!.number);

	$effect(() => {
		if (!playing) return;
		const timer = setInterval(() => {
			if (at >= total) playing = false;
			else at++;
		}, 110);
		return () => clearInterval(timer);
	});

	// With many parts, the one being made may be off the end of the row of names.
	$effect(() => {
		void sewing;
		names
			?.querySelector('[aria-pressed="true"]')
			?.scrollIntoView({ block: 'nearest', inline: 'center' });
	});

	const go = (to: number) => {
		playing = false;
		at = Math.max(0, Math.min(total, to));
	};
	const rowEnd = $derived(shape.rowStart[next.row] + row.made.length);
	function keys(e: KeyboardEvent) {
		if (editing >= 0) return;
		if (
			e.target instanceof HTMLElement &&
			/BUTTON|INPUT|SELECT/.test(e.target.tagName) &&
			e.key === ' '
		)
			return;
		if (e.key === 'ArrowRight' || e.key === ' ') go(now + 1);
		else if (e.key === 'ArrowLeft') go(now - 1);
		else return;
		e.preventDefault();
	}
</script>

<svelte:window onkeydown={keys} />

<main>
	<div class="stage">
		<Canvas>
			<Piece {shape} made={now} {follow} {marks} {yarn} takeOver={() => (follow = false)} />
		</Canvas>
		<div class="top">
			<a class="button" href={back.href}>{back.label}</a>
		</div>
		<div class="view">
			<button aria-pressed={follow} onclick={() => (follow = !follow)}>Follow the hook</button>
			<button aria-pressed={marks} onclick={() => (marks = !marks)}>Show shaping</button>
		</div>
	</div>

	<section>
		{#if pattern.parts.length > 1 || pattern.finishing.length}
			<div class="parts" bind:this={names}>
				{#each pattern.parts as p, i (i)}
					<button
						aria-pressed={i === part && !sewing}
						disabled={!worked[i].rows.length}
						onclick={() => ((sewing = false), i !== part && choose(i))}
					>
						{sayPart(p)}
					</button>
				{/each}
				{#if pattern.finishing.length}
					<button aria-pressed={sewing} onclick={() => ((sewing = true), (playing = false))}>
						Put it together
					</button>
				{/if}
			</div>
		{/if}
		{#if sewing}
			<h1 class="sew">Put it together</h1>
			<ol class="sew">
				{#each pattern.finishing as step, i (i)}<li>{step}</li>{/each}
			</ol>
		{:else}
			<div class="where">
				<h2>{word}</h2>
				<span>{done ? 'Finished' : `Stitch ${next.at + 1} of ${row.made.length}`}</span>
			</div>
			<div class="bar" aria-hidden="true">
				<i style:width="{((done ? row.made.length : next.at) / row.made.length) * 100}%"></i>
			</div>

			<h1>
				{done
					? `${sayPart(making)}: all done`
					: short
						? shortStitch(next.made, row, terms)
						: sayStitch(next.made, row)}
			</h1>
			<p class="repeat">
				{done
					? sayAfter(making, rows)
					: before
						? before
						: next.made.repeat
							? `Repeat ${next.made.repeat.at} of ${next.made.repeat.of} this ${row.kind}`
							: ''}
			</p>

			<div class="steps">
				<button onclick={() => go(now - 1)} disabled={now === 0}>Undo</button>
				{#if done && after >= 0}
					<button class="main" onclick={() => choose(after)}>
						Next: {sayPart(pattern.parts[after])}
					</button>
				{:else if done && pattern.finishing.length}
					<button class="main" onclick={() => (sewing = true)}>Put it together</button>
				{:else}
					<button class="main" onclick={() => go(now + 1)} disabled={done}>
						I did that stitch
					</button>
				{/if}
			</div>
			<div class="steps three">
				<button onclick={() => go(rowEnd)} disabled={done}>
					Finish this {row.kind === 'round' ? 'round' : 'row'}
				</button>
				<button onclick={() => (done ? ((at = 0), (playing = true)) : (playing = !playing))}>
					{playing ? 'Pause' : 'Watch it grow'}
				</button>
				<button onclick={() => go(0)} disabled={now === 0}>Start over</button>
			</div>

			<div class="wording"><WordingSwitch /></div>
			<div class="text">
				<div>
					<h3>This {row.kind === 'round' ? 'round' : 'row'}</h3>
					<p class="said">{sayIn(wording.is, line, lineRows, terms)}</p>
					<p class="source">Pattern: {line.source}</p>
					{#if saved}
						<button onclick={() => ((playing = false), (editing = row.line))}>
							Change this line
						</button>
					{/if}
				</div>
				<div>
					<h3>
						{next.made.kind === 'decrease'
							? 'How to join two stitches'
							: `How to ${next.made.stitch === 'ch' ? 'chain' : `make a ${STITCH_NAMES[next.made.stitch][0]}`}`}
					</h3>
					<ol>
						{#each how as h (h)}<li>{h}</li>{/each}
					</ol>
				</div>
			</div>

			<label for="scrub">
				{sayPart(making)}: {now} of {total} stitches, {rows[0].kind === 'round' ? 'round' : 'row'}
				{row.number} of {lastNumber}
			</label>
			<input
				id="scrub"
				type="range"
				min="0"
				max={total}
				value={now}
				oninput={(e) => go(+e.currentTarget.value)}
			/>
		{/if}
	</section>
</main>

{#if saved && editing >= 0}
	<EditLine {saved} {part} line={editing} close={() => (editing = -1)} />
{/if}

<style>
	main {
		min-height: var(--tall);
		display: grid;
		grid-template-rows: 38dvh auto;
		background: var(--ground);
	}
	.stage {
		position: relative;
		background: var(--stage);
		overflow: hidden;
		touch-action: none;
	}
	.top,
	.view {
		position: absolute;
		inset-inline: 0.75rem;
		display: flex;
		gap: 0.5rem;
		pointer-events: none;
	}
	.top {
		top: 0.75rem;
	}
	.view {
		bottom: 0.75rem;
	}
	.top a,
	.view button {
		pointer-events: auto;
	}
	.top a,
	.view button:not([aria-pressed='true']) {
		background: var(--ground);
	}
	section {
		padding: 1rem max(1rem, 3vw) 1.5rem;
		max-width: 46rem;
		width: 100%;
		margin-inline: auto;
	}
	.parts {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 1rem;
		overflow-x: auto;
		scrollbar-width: thin;
		padding-bottom: 0.25rem;
	}
	.parts button {
		flex: none;
	}
	ol.sew {
		display: grid;
		gap: 0.75rem;
		margin-top: 1rem;
		font-size: 1.1rem;
	}
	h1.sew {
		min-height: 0;
	}
	.where {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.where h2 {
		font-size: 1.25rem;
	}
	.where span {
		color: var(--soft);
		font-variant-numeric: tabular-nums;
	}
	.bar {
		height: 0.5rem;
		border-radius: 1rem;
		background: var(--raised);
		margin: 0.5rem 0 1.1rem;
		overflow: hidden;
	}
	.bar i {
		display: block;
		height: 100%;
		background: var(--yarn);
		border-radius: inherit;
	}
	h1 {
		font-size: clamp(1.7rem, 5.5vw, 2.4rem);
		min-height: 2.2em;
	}
	.repeat {
		min-height: 3em;
		color: var(--soft);
		margin: 0.25rem 0 1rem;
	}
	.steps {
		display: grid;
		grid-template-columns: 1fr 2.4fr;
		gap: 0.5rem;
	}
	.steps .main {
		min-height: 3.75rem;
		font-size: 1.2rem;
	}
	.three {
		grid-template-columns: repeat(3, 1fr);
		margin-top: 0.5rem;
	}
	.three button {
		padding-inline: 0.4rem;
		font-size: 0.95rem;
	}
	.text {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
		gap: 1.25rem;
		margin: 1rem 0 1.5rem;
	}
	h3 {
		font-size: 1.1rem;
		margin-bottom: 0.35rem;
	}
	.wording {
		margin-top: 1.5rem;
	}
	.source {
		color: var(--soft);
		font-size: 0.95rem;
		margin: 0.5rem 0 0.75rem;
	}
	ol {
		padding-inline-start: 1.3rem;
	}
	label {
		font-size: 0.95rem;
		color: var(--soft);
	}
	input {
		width: 100%;
		height: 2.75rem;
		accent-color: var(--now);
	}
	@media (min-width: 64rem) {
		main {
			height: var(--tall);
			grid-template: 100% / 1.25fr 1fr;
		}
		section {
			overflow-y: auto;
			padding: 1.5rem 2rem;
		}
	}
	@media (max-width: 24rem) {
		.view button {
			padding-inline: 0.7rem;
		}
	}
</style>
