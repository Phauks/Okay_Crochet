<script lang="ts">
	// The finishing steps to choose from, with what's worth knowing about the one on screen.
	import { sayPart } from '#lib/core/crochet/english.ts';
	import { sayNote } from '#lib/core/crochet/exact.ts';
	import type { Filling } from '#lib/core/crochet/filling.ts';
	import type { JoinPlan } from '#lib/core/crochet/join.ts';
	import type { Terms } from '#lib/core/crochet/parse.ts';
	import type { Pattern } from '#lib/core/crochet/pattern.ts';
	import { wording } from '../wording/wording.svelte.ts';

	let {
		pattern,
		plan,
		fillings,
		terms,
		on,
		done,
		choose
	}: {
		pattern: Pattern;
		plan: JoinPlan;
		/** What the pattern says about stuffing each part. */
		fillings: readonly (Filling | undefined)[];
		terms: Terms;
		on: number;
		/** How many are done. */
		done: number;
		choose: (step: number) => void;
	} = $props();

	const step = $derived(plan.steps[on]);
	const say = (text: string) => (wording.is === 'short' ? text : sayNote(text, terms));
	/** The stuffing each part that arrives should have by now, said once for all its copies. */
	const ready = $derived(
		step.moves.flatMap(({ part }, i) => {
			const nameOf = (k: number) => sayPart({ name: pattern.parts[k].name });
			const again = step.moves.findIndex((m) => nameOf(m.part) === nameOf(part)) < i;
			const filling = fillings[part];
			return filling && !again ? [[nameOf(part), say(filling.said)] as const] : [];
		})
	);
	const edge = $derived(step.moves.some((m) => m.edge));
</script>

<ol class="join">
	{#each pattern.finishing as text, i (i)}
		<li>
			<button aria-current={i === on ? 'step' : undefined} onclick={() => choose(i)}>
				<b>{i + 1}</b><span class={{ past: i < done && i !== on }}>{say(text)}</span>
				<small class={{ mine: i === done }}>
					{i < done ? 'Done' : i === done ? 'My place' : ''}
				</small>
			</button>
			{#if i === on && (edge || ready.length || step.notes.length || !step.moves.length)}
				<div>
					{#each ready as [name, said] (name)}
						<p><b>{name}, before you sew:</b> {said}</p>
					{/each}
					{#if step.stuffs.length}<p>The stuffing goes in during this step.</p>{/if}
					{#if edge}<p class="soft">The edge to sew around is marked in a bright color.</p>{/if}
					{#each step.notes as note (note)}<p class="soft">{note}</p>{/each}
					{#if !step.moves.length && !step.beads && !step.stuffs.length}
						<p class="soft">Nothing moves in this step, so there's only the words.</p>
					{/if}
				</div>
			{/if}
		</li>
	{/each}
</ol>

<style>
	ol {
		list-style: none;
		display: grid;
		gap: 0.4rem;
		margin-block: 0.75rem;
	}
	li:has([aria-current]) {
		border-radius: 1rem;
		background: var(--raised);
	}
	button {
		width: 100%;
		display: grid;
		grid-template-columns: 1.6rem minmax(0, 1fr) 4.4rem;
		gap: 0.6rem;
		align-items: baseline;
		padding: 0.6rem 0.9rem;
		background: none;
		text-align: start;
		font-weight: 400;
	}
	[aria-current] {
		scroll-margin-top: 0.5rem;
		font-size: 1.2rem;
		line-height: 1.4;
	}
	button b {
		font: 800 1.15rem/1 var(--title);
	}
	small {
		font-size: 0.95rem;
		color: var(--soft);
		text-align: end;
	}
	.mine {
		color: var(--now);
		font-weight: 700;
	}
	.past {
		color: var(--soft);
	}
	div {
		display: grid;
		gap: 0.4rem;
		padding: 0 0.9rem 0.8rem 3.1rem;
	}
	.soft {
		color: var(--soft);
		font-size: 0.95rem;
	}
</style>
