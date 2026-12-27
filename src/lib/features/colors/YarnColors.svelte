<script lang="ts">
	// Every yarn in a pattern, and the color it's being made in.
	import { shadeName, type RowYarn } from '#lib/core/crochet/yarn.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { library } from '../library/library.svelte.ts';
	import type { ReadPattern } from '../library/read-pattern.ts';
	import Dot from './Dot.svelte';
	import { printedYarns, withYarn, yarnsIn } from './my-colors.ts';
	import PickColor from './PickColor.svelte';

	let { saved, read }: { saved: SavedPattern; read: ReadPattern } = $props();

	const yarns = $derived(yarnsIn(printedYarns(read)));
	const colors = $derived(saved.colors);
	const mixed = $derived(Object.keys(colors?.rows ?? {}).length > 0);
	let picking = $state.raw<RowYarn>();

	const nowOf = (yarn: RowYarn) => colors?.yarns[yarn.code] ?? yarn.hex;
	const say = (yarn: RowYarn) => {
		const mine = colors?.yarns[yarn.code];
		const printed = yarn.said ?? (yarn.code ? `yarn ${yarn.code}` : 'the yarn');
		const code = yarn.said && yarn.code && yarn.said !== yarn.code ? ` (${yarn.code})` : '';
		const words = mine
			? `${shadeName(mine) ?? 'your own color'} ${yarn.said ? 'instead of' : 'for'} ${printed}${code}`
			: `${printed}${code}`;
		return words.charAt(0).toUpperCase() + words.slice(1);
	};
	function swap(hex: string) {
		if (picking) library.change(saved.id, { colors: withYarn(colors, picking, hex) });
	}
</script>

<h2>Yarn colors</h2>
<p>Use any color you like, whatever the pattern says.</p>
<div class="row">
	{#each yarns as yarn (yarn.code)}
		<button onclick={() => (picking = yarn)}><Dot hex={nowOf(yarn)} />{say(yarn)}</button>
	{/each}
	<button disabled={!colors} onclick={() => library.change(saved.id, { colors: undefined })}>
		Back to the pattern's colors
	</button>
</div>
{#if mixed}<p>Some rounds or rows have a color of their own, chosen while making.</p>{/if}

{#if picking}
	<PickColor
		yarn={picking}
		now={nowOf(picking)}
		places={[]}
		choose={swap}
		close={() => (picking = undefined)}
	/>
{/if}

<style>
	h2 {
		font-size: 1.4rem;
		margin: 1.75rem 0 0.25rem;
	}
	p {
		color: var(--soft);
	}
	.row {
		margin: 0.6rem 0;
	}
	button {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		text-align: start;
	}
</style>
