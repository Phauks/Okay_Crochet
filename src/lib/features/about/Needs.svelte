<script lang="ts">
	import type { Snippet } from 'svelte';
	import { sayNote } from '#lib/core/crochet/exact.ts';
	import type { Facts } from '#lib/core/crochet/facts.ts';
	import type { About } from '#lib/core/crochet/pattern.ts';
	import type { Terms } from '#lib/core/crochet/parse.ts';
	import { yarnColour } from '#lib/core/crochet/yarn.ts';
	import type { Entry } from '#lib/core/library/entry.ts';
	import { wording } from '../wording/wording.svelte.ts';

	let {
		facts,
		colors,
		chosen,
		entry,
		about,
		notes,
		terms
	}: {
		colors?: Snippet;
		chosen?: Record<string, string>;
		facts: Facts;
		entry?: Entry;
		/** Gauge, yarn, hook and measurements as the pattern gives them, for the size chosen. */
		about: readonly About[];
		notes: readonly string[];
		terms: Terms;
	} = $props();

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
{#if colors && facts.stitches}{@render colors()}{/if}
{#if facts.yarns.length}
	<h2>{colors ? 'Where each yarn goes' : 'Yarn colors'}</h2>
	<ul class="yarns">
		{#each facts.yarns as { code, colour, stitches, parts } (code)}
			<li>
				<i style:background={chosen?.[code] ?? yarnColour(colour)} aria-hidden="true"></i>
				<div>
					<b>{colour ? `${colour.charAt(0).toUpperCase()}${colour.slice(1)} (${code})` : code}</b>
					<p>{parts.join(', ')}</p>
					<p class="soft">{share(stitches)}% of the stitches</p>
				</div>
			</li>
		{/each}
	</ul>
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
	.soft {
		color: var(--soft);
	}
</style>
