<script lang="ts">
	import type { Snippet } from 'svelte';
	import { hookIn, HOOKS, sayAmount, USUAL_HOOK, yarnNeeded } from '#lib/core/crochet/amount.ts';
	import { sayNote } from '#lib/core/crochet/exact.ts';
	import type { Facts } from '#lib/core/crochet/facts.ts';
	import type { Terms } from '#lib/core/crochet/parse.ts';
	import { yarnColour } from '#lib/core/crochet/yarn.ts';
	import type { Entry } from '#lib/core/library/entry.ts';
	import type { ReadPattern } from '../library/read-pattern.ts';
	import type { Swatch } from '#lib/core/library/swatch.ts';
	import Gauge from './Gauge.svelte';
	import { wording } from '../wording/wording.svelte.ts';

	let {
		facts,
		colors,
		chosen,
		entry,
		read,
		terms,
		swatch,
		measured
	}: {
		colors?: Snippet;
		chosen?: Record<string, string>;
		facts: Facts;
		entry?: Entry;
		read: ReadPattern;
		terms: Terms;
		swatch?: Swatch;
		measured: (now: Swatch | undefined) => void;
	} = $props();

	/** Gauge, yarn, hook and measurements as the pattern gives them, for the size chosen. */
	const about = $derived(read.pattern.about);
	const notes = $derived(read.pattern.notes);
	/** The hook the pattern asks for. Without one, a common size stands in until another is picked. */
	const asked = $derived(
		hookIn([...about.map(({ text }) => text), ...(entry?.needs ?? []), ...notes])
	);
	let picked = $state<number>();
	const hook = $derived(picked ?? asked ?? USUAL_HOOK);
	const sizes = $derived([...new Set([...HOOKS, hook])].sort((a, b) => a - b));
	const need = $derived(yarnNeeded(read.pattern, read.worked, hook));
	const total = $derived([...need.values()].reduce((a, b) => a + b, 0));

	const share = (n: number) => Math.max(1, Math.round((n / facts.stitches) * 100));
</script>

{#if about.length}
	<h2>What the pattern asks for</h2>
	<ul class="needs">
		{#each about as { text, at } (at)}
			<li>{wording.is === 'short' ? text : sayNote(text, terms)}</li>
		{/each}
	</ul>
{/if}
{#if entry?.needs}
	<h2>Have ready</h2>
	<ul class="needs">
		{#each entry.needs as need (need)}<li>{need}</li>{/each}
	</ul>
{/if}
{#if facts.stitches}
	<Gauge {read} {terms} size={entry?.size} {swatch} {measured} />
{/if}
{#if colors && facts.stitches}{@render colors()}{/if}
{#if facts.yarns.length}
	<h2>{colors ? 'Where each yarn goes' : 'Yarn colors'}</h2>
	<ul class="yarns">
		{#each facts.yarns as { code, colour, stitches, parts } (code)}
			<li>
				<i style:background={chosen?.[code] ?? yarnColour(colour)} aria-hidden="true"></i>
				<div>
					<b>{colour ? `${colour.charAt(0).toUpperCase()}${colour.slice(1)} (${code})` : code}</b>
					{#if need.has(code)}<p>About {sayAmount(need.get(code)!)}</p>{/if}
					<p>{parts.join(', ')}</p>
					<p class="soft">{share(stitches)}% of the stitches</p>
				</div>
			</li>
		{/each}
	</ul>
{/if}
{#if total}
	<h2>How much yarn</h2>
	<p class="total">About {sayAmount(total)}{need.size > 1 ? ' altogether' : ''}</p>
	<label>
		With a hook of
		<select value={hook} onchange={(e) => (picked = +e.currentTarget.value)}>
			{#each sizes as size (size)}<option value={size}>{size} mm</option>{/each}
		</select>
	</label>
	<p class="soft">
		This is an estimate, worked out from the path the yarn takes in each stitch.
		{asked ? `The pattern asks for a ${asked} mm hook.` : "The pattern doesn't say which hook."}
		It assumes yarn that suits the hook, and 15% to spare. If you work loosely, get a little more.
	</p>
{/if}
{#if notes.length}
	<h2>What the pattern says first</h2>
	{#each notes as note, i (i)}
		<p>{wording.is === 'short' ? note : sayNote(note, terms)}</p>
	{/each}
{/if}
{#if !entry?.needs && !about.length && !facts.yarns.length && !notes.length}
	<p>The pattern doesn't say. Check the original for the yarn and hook.</p>
{/if}

<style>
	.needs {
		padding-left: 1.2rem;
	}
	.yarns {
		list-style: none;
		display: grid;
		gap: 0.5rem;
	}
	.yarns li {
		display: flex;
		gap: 0.9rem;
		padding: 0.8rem 0.9rem;
		border-radius: 0.75rem;
		background: var(--raised);
	}
	i {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		border: 2px solid var(--line);
	}
	.total {
		font-weight: 700;
		font-size: 1.15rem;
	}
	label {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin: 0.4rem 0;
	}
	select {
		min-height: 2.75rem;
		padding: 0.4rem 0.75rem;
		border: 2px solid var(--line);
		border-radius: 0.75rem;
		background: var(--ground);
	}
	.soft {
		color: var(--soft);
	}
</style>
