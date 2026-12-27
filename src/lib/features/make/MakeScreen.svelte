<script lang="ts">
	// A player for a piece: play shows a round being made, and one press says you've made it.
	import { tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { Canvas } from '@threlte/core';
	import { howTo, sayAfter, sayBefore, sayPart, sayStitch } from '#lib/core/crochet/english.ts';
	import { sayNote } from '#lib/core/crochet/exact.ts';
	import { saysTotal, setOut } from '#lib/core/crochet/set-out.ts';
	import { nameOf } from '#lib/core/crochet/bunch.ts';
	import { shadeName } from '#lib/core/crochet/yarn.ts';
	import { howFar, nameOfStep, stepAt, stepsOf, type OneStep } from '#lib/core/crochet/steps.ts';
	import { fillingOf } from '#lib/core/crochet/filling.ts';
	import { beforeClosing, joinPlan } from '#lib/core/crochet/join.ts';
	import type { Pattern } from '#lib/core/crochet/pattern.ts';
	import { LESSONS } from '#lib/core/crochet/lessons.ts';
	import { layOut } from '#lib/core/crochet/shape.ts';
	import { shortBefore, shortStitch } from '#lib/core/crochet/short.ts';
	import { lessonsIn } from '#lib/core/crochet/stitches-in.ts';
	import type { Worked } from '#lib/core/crochet/work.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import Dot from '../colors/Dot.svelte';
	import { printedYarns, rowColors, withRows, withYarnEverywhere } from '../colors/my-colors.ts';
	import PickColor from '../colors/PickColor.svelte';
	import EditLine from '../edit/EditLine.svelte';
	import SetOut from '../instructions/SetOut.svelte';
	import SetOutShort from '../instructions/SetOutShort.svelte';
	import { library } from '../library/library.svelte.ts';
	import StitchButtons from '../learn/StitchButtons.svelte';
	import { entryOf } from '#lib/core/crochet/catalogue/catalogue.ts';
	import { planFor } from '../finished/pictures.ts';
	import JoinStage from '../join/JoinStage.svelte';
	import JoinSteps from '../join/JoinSteps.svelte';
	import Parts from '../parts/Parts.svelte';
	import { sayIn, wording } from '../wording/wording.svelte.ts';
	import WordingSwitch from '../wording/WordingSwitch.svelte';
	import Piece from './Piece.svelte';
	import Warmth from './Warmth.svelte';
	import { stayAwake } from './stay-awake.ts';

	let {
		pattern,
		worked,
		part,
		at = $bindable(),
		look = $bindable(),
		sewing = $bindable(),
		sew,
		again,
		choose,
		saved
	}: {
		pattern: Pattern;
		worked: Worked[];
		part: number;
		/** Your place: stitches made of this part. Looking around never changes it. */
		at: number;
		/** The step being looked at, when it isn't the one you're on. */
		look?: number;
		/** Showing how the parts go together, rather than this part. */
		sewing?: boolean;
		/** Keeps how many finishing steps are done. */
		sew?: (done: number) => void;
		/** Starts the whole thing over, to make another. */
		again?: () => void;
		choose: (part: number) => void;
		/** The pattern as kept, when its words can be changed from here. */
		saved?: SavedPattern;
	} = $props();

	// The screen is made afresh for each part, so its shape is worked out once.
	// svelte-ignore state_referenced_locally
	const rows = worked[part].rows;
	// svelte-ignore state_referenced_locally
	const making = pattern.parts[part];
	// svelte-ignore state_referenced_locally
	const printed = printedYarns({ pattern, worked });
	// svelte-ignore state_referenced_locally
	const yarns = printed[part];
	const colors = $derived(rowColors(yarns, saved?.colors, part));
	const shape = layOut(rows);
	const total = shape.stitches.length;
	const steps = stepsOf(making, rows);

	/** When the stuffing goes in, and what the pattern says to do before that. */
	// svelte-ignore state_referenced_locally
	const filling = fillingOf(making, rows, steps, pattern.notes);
	// svelte-ignore state_referenced_locally
	const beforeIt = beforeClosing(pattern, part);
	const fillAt =
		filling && !filling.empty ? steps[filling.step].start + steps[filling.step].count : undefined;

	// svelte-ignore state_referenced_locally
	const endings = pattern.finishing.length;
	/** Finishing steps done. */
	const sewn = $derived(Math.min(saved?.sewn ?? 0, endings));
	/** Whether a part has every stitch made. */
	const madeUp = (p: number) =>
		(p === part ? at : (saved?.places[p] ?? 0)) >=
		worked[p].rows.reduce((sum, r) => sum + r.made.length, 0);
	// Coming back when only the sewing is left opens there.
	// svelte-ignore state_referenced_locally
	sewing ??= !!saved && endings > 0 && worked.every((_, p) => madeUp(p));
	/** The finishing step on screen, and how many times it has been played again. */
	// svelte-ignore state_referenced_locally
	let joinAt = $state(Math.min(sewn, Math.max(0, endings - 1)));
	let runs = $state(0);
	/** Looking in at the stuffing. */
	let peek = $state(false);
	let info = $state<HTMLElement>();
	let card = $state<HTMLElement>();
	let playing = $state(false);
	let follow = $state(true);
	let marks = $state(false);
	/** Coloring the yarn along its length, to follow the one strand. */
	let thread = $state(false);
	/** The line being changed, or -1. */
	let editing = $state(-1);
	/** Choosing a yarn color for this step. */
	let picking = $state(false);
	/** Showing this step a stitch at a time. Practising a stitch starts that way. */
	// svelte-ignore state_referenced_locally
	let open = $state(!saved);
	/** Whether the steps before and after this one are listed, or folded into a line each. */
	let unfolded = $state({ before: false, after: false });
	/** How much of the step is drawn, when it's being watched rather than made. */
	let watched = $state<number>();

	const short = $derived(wording.is === 'short');
	const terms = $derived(saved?.terms ?? 'US');
	const now = $derived(Math.min(at, total));
	const done = $derived(now >= total);
	/** The step you're on, and the one on screen. */
	const mine = $derived(stepAt(steps, now));
	const on = $derived(Math.min(look ?? mine, steps.length - 1));
	const away = $derived(look !== undefined && (on !== mine || done));
	const step = $derived(steps[on]);
	const into = $derived(watched ?? (away ? 0 : now - step.start));
	const full = $derived(into >= step.count);
	const next = $derived(shape.stitches[step.start + Math.min(into, step.count - 1)]);
	const row = $derived(rows[next.row]);
	const how = $derived(howTo(next.made));
	const repeat = $derived(next.made.repeat);
	const count = $derived(
		full
			? `All ${step.count} stitches made`
			: `${repeat ? `Repeat ${repeat.at} of ${repeat.of}, stitch` : 'Stitch'} ${into + 1} of ${step.count}`
	);
	const before = $derived(
		next.at !== 0 || full ? '' : (short ? shortBefore : sayBefore)(making, rows, next.row)
	);
	/** A piece of the stitch bar for each repeat, when the whole step is made of repeats. */
	const repeats = $derived(
		step.rows.length === 1 && row.made[0].repeat ? (row.made.at(-1)!.repeat?.of ?? 1) : 1
	);
	/** The next part that isn't made yet, going back to any that were passed over, or -1. */
	const after = $derived.by(() => {
		const left = worked.flatMap((_, i) => (i !== part && !madeUp(i) ? [i] : []));
		return left.find((i) => i > part) ?? left[0] ?? -1;
	});
	/** Nothing is left to do. */
	const over = $derived(!!saved && done && after < 0 && sewn >= endings);
	const name = $derived(sayPart(making));

	/** This step's yarn, as the pattern has it and as it's being made. */
	const yarn = $derived(yarns[step.rows.at(-1)!]);
	const color = $derived(colors[step.rows.at(-1)!]);
	const shade = $derived(color === yarn.hex && yarn.said ? yarn.said : shadeName(color));
	/** Someone's own colors meet here, so the pattern won't have said to change. */
	const swap = $derived.by(() => {
		const r = step.rows[0];
		return (
			r > 0 &&
			colors[r] !== colors[r - 1] &&
			(colors[r] !== yarns[r].hex || colors[r - 1] !== yarns[r - 1].hex)
		);
	});
	/** A joined round changes yarn at the join, and anything else in its last stitch. */
	const joined = $derived.by(() => {
		const last = rows[step.rows[0] - 1];
		return last?.kind === 'round' && making.lines[last.line].join;
	});
	/** Where a new color can go, from here on first, because yarn stays the same until it's changed. */
	const places = $derived.by(() => {
		const span = (from: number, to?: number) => steps.slice(from, to).flatMap((s) => s.rows);
		const here = nameOfStep(step).toLowerCase();
		const last = on === steps.length - 1;
		const inRows = (rows: number[]) => (hex: string) =>
			withRows(saved?.colors, printed, part, rows, hex);
		return [
			...(on > 0 && !last
				? [{ words: `From ${here} to the end of this part`, colored: inRows(span(on)) }]
				: []),
			...(steps.length > 1 ? [{ words: `Only ${here}`, colored: inRows(span(on, on + 1)) }] : []),
			{ words: `All of ${name}`, colored: inRows(span(0)) },
			...(printed.some((p, i) => i !== part && p.some((y) => y.code === yarn.code))
				? [
						{
							words: yarn.code
								? `Everywhere the pattern uses ${yarn.said && yarn.said !== yarn.code ? `${yarn.said} (${yarn.code})` : yarn.code}`
								: "Everywhere the pattern doesn't name a yarn",
							colored: (hex: string) => withYarnEverywhere(saved?.colors, printed, yarn, hex)
						}
					]
				: [])
		];
	});

	function recolor(hex: string, place: number) {
		if (saved) library.change(saved.id, { colors: places[place].colored(hex) });
	}
	/** Every part and how far along it is, with putting them together last. */
	const many = $derived(pattern.parts.length > 1 || pattern.finishing.length > 0);
	const roomy = new MediaQuery('min-width: 75rem');
	const allSteps = $derived(pattern.parts.map((p, i) => stepsOf(p, worked[i].rows)));
	const parts = $derived([
		...pattern.parts.map((p, i) => ({
			name: sayPart(p),
			...howFar(allSteps[i], i === part ? now : (saved?.places[i] ?? 0)),
			off: !worked[i].rows.length
		})),
		...(pattern.finishing.length
			? [
					{
						name: 'Put it together',
						status:
							sewn >= endings
								? 'Done'
								: sewn
									? `${sewn} of ${endings} done`
									: `${endings} ${endings === 1 ? 'step' : 'steps'}`
					}
				]
			: [])
	]);
	/** Every part's stuffing, for putting them together. */
	const fillings = $derived(
		pattern.parts.map((p, i) => fillingOf(p, worked[i].rows, allSteps[i], pattern.notes))
	);
	const plan = $derived.by(() => {
		if (!sewing) return undefined;
		// A copy of one of the app's own patterns goes together the way its picture shows.
		const own = saved?.from ? entryOf(saved.from) : undefined;
		const same = own?.text === saved?.text ? own?.id : undefined;
		return joinPlan(pattern, worked, planFor(same, !!(saved?.size || saved?.options)));
	});
	const filled = $derived(new Set(fillings.flatMap((f, i) => (f && !f.empty ? [i] : []))));
	function joinTo(i: number) {
		joinAt = Math.max(0, Math.min(pattern.finishing.length - 1, i));
		runs++;
	}
	/** Says a finishing step is done, or that you're at one. Looking around never does. */
	function sewTo(count: number) {
		sew?.(count);
		if (count < endings) joinTo(count);
	}
	function goTo(i: number) {
		rest();
		sewing = i === pattern.parts.length;
		if (!sewing && i !== part) choose(i);
	}
	/** The line whose words say how to make a step: its own, or the one it repeats. */
	const wordsOf = (s: OneStep) => making.lines[s.sameAs?.line ?? s.line];
	/** How to make the stitches in the step on screen. */
	const lessons = $derived(
		lessonsIn([wordsOf(step)]).flatMap((id) => LESSONS.find((l) => l.id === id) ?? [])
	);

	const past = (i: number) => i < mine || done;
	const sayOf = (l: number, of?: readonly number[]) =>
		sayIn(
			wording.is,
			making.lines[l],
			of ? of.map((r) => rows[r]) : rows.filter((r) => r.line === l),
			terms
		);
	/** The words after "Round 3:", which is already said beside them. */
	const saidOf = (s: OneStep) => {
		const said = sayOf(s.sameAs?.line ?? s.line, s.sameAs && s.rows);
		const rest = said.replace(/^(?:rounds?|rows?|rnds?) [\d\s–-]+(?:(?:to|and) \d+)?: /i, '');
		return rest.charAt(0).toUpperCase() + rest.slice(1);
	};

	const onward = $derived(
		after >= 0
			? `${saved?.places[after] ? 'go on with' : 'start'} ${sayPart(pattern.parts[after])}`
			: endings
				? 'put it together'
				: ''
	);
	const doneLabel = $derived(
		done
			? onward
				? onward.charAt(0).toUpperCase() + onward.slice(1)
				: 'All done'
			: mine < steps.length - 1
				? `${nameOfStep(step)} done${filling && !filling.empty && filling.step === mine ? ', now stuff it' : ''}`
				: `${name} done${onward ? `, ${onward}` : ''}`
	);

	$effect(stayAwake);

	/** About five seconds a round, whatever its size, and slow enough to follow a small one. */
	$effect(() => {
		if (!playing) return;
		const timer = setInterval(
			() => {
				if (into >= step.count) playing = false;
				else watched = into + 1;
			},
			Math.max(40, Math.min(400, 5000 / step.count))
		);
		return () => clearInterval(timer);
	});

	/** The name of the stretch a step is in, such as "Legs". */
	const stretchOf = (s: OneStep) =>
		making.lines.slice(0, s.line).findLast((l) => l.section)?.source;

	/** "Rounds 1 to 10", or "Starting chain to row 2". */
	function spanOf(first: OneStep, last: OneStep): string {
		if (first === last) return nameOfStep(first);
		return first.kind === last.kind && first.number
			? `${nameOfStep(first).replace(' ', 's ')} to ${last.number}`
			: `${nameOfStep(first)} to ${nameOfStep(last).toLowerCase()}`;
	}

	// A new step folds the others away. It opens at the top, under the line for the steps before it
	// when there's room for both.
	$effect(() => {
		void on;
		unfolded = { before: false, after: false };
		void tick().then(() => {
			if (!card || !info) return;
			const roomForBoth = card.offsetTop + card.offsetHeight <= info.clientHeight;
			info.scrollTop = roomForBoth ? 0 : card.offsetTop - 8;
		});
	});

	// The step being sewn is brought into view, wherever it is in the list.
	$effect(() => {
		void joinAt;
		if (sewing)
			void tick().then(() =>
				info?.querySelector('.join [aria-current]')?.scrollIntoView({ block: 'start' })
			);
	});

	function rest() {
		playing = peek = false;
		watched = undefined;
		follow = true;
	}
	function lookAt(to: number) {
		rest();
		const s = Math.max(0, Math.min(steps.length - 1, to));
		look = s === mine && !done ? undefined : s;
	}
	function home() {
		rest();
		look = undefined;
	}
	function go(to: number) {
		home();
		at = Math.max(0, Math.min(total, to));
	}
	function finish() {
		const over = done || mine === steps.length - 1;
		if (done) home();
		else go(step.start + step.count);
		if (!over) return;
		if (after >= 0) choose(after);
		else if (endings) openSewing();
	}
	function openSewing() {
		sewing = true;
		joinAt = Math.min(sewn, endings - 1);
	}
	/** One stitch on or back. On your own step that's your place; anywhere else it's only looking. */
	function stitch(to: number) {
		if (!away) return go(step.start + to);
		rest();
		watched = Math.max(0, Math.min(step.count, to));
	}
	/** Opens the stitches where they can be seen, or goes back to the words. */
	async function unfold(e: MouseEvent & { currentTarget: HTMLElement }) {
		const { offsetTop } = e.currentTarget;
		open = !open;
		await tick();
		if (info && card) info.scrollTop = (open ? offsetTop : card.offsetTop) - 8;
	}
	const beside = $derived(away ? into : now - step.start);
	function play() {
		if (playing) return (playing = false);
		follow = true;
		watched = full ? 0 : into;
		playing = true;
	}
	/** Shows the round finished, from underneath, with the stuffing in. */
	function showStuffing() {
		rest();
		watched = step.count;
		peek = true;
	}
	function keys(e: KeyboardEvent) {
		if (editing >= 0 || picking) return;
		const { target } = e;
		if (target instanceof HTMLElement && /INPUT|SELECT|TEXTAREA/.test(target.tagName)) return;
		if (e.key === ' ' && target instanceof HTMLElement && /^(BUTTON|A)$/.test(target.tagName))
			return;
		if (sewing) {
			if (e.key === 'ArrowRight') joinTo(joinAt + 1);
			else if (e.key === 'ArrowLeft') joinTo(joinAt - 1);
			else if (e.key === ' ') runs++;
			else return;
		} else if (e.key === 'ArrowRight') lookAt(on + 1);
		else if (e.key === 'ArrowLeft') lookAt(on - 1);
		else if (e.key === ' ') play();
		else return;
		e.preventDefault();
	}
</script>

<svelte:window onkeydown={keys} />

{#snippet every(side: boolean)}
	<Parts
		rows={parts}
		on={sewing ? pattern.parts.length : part}
		choose={goTo}
		title={saved ? `Parts of ${saved.name}` : 'Parts'}
		{side}
	/>
{/snippet}

{#snippet one(s: OneStep, i: number)}
	<button
		class={{ step: true, past: past(i) }}
		aria-label="{nameOfStep(s)}: {saidOf(s)}"
		onclick={() => lookAt(i)}
	>
		<b>{s.kind === 'chain' ? 'Ch' : s.number || 'Ring'}</b>
		{#if short}
			<span class="words">{saidOf(s)}</span>
		{:else}
			<SetOutShort blocks={setOut(wordsOf(s), terms).filter((b) => !('is' in b))} />
		{/if}
		<span class={{ mine: i === mine && !done }}>
			{i === mine && !done ? 'My place' : past(i) ? 'Done' : s.count}
		</span>
	</button>
{/snippet}

{#snippet ending()}
	<div class="ending" role="status">
		<h2>You made it!</h2>
		<p>
			{saved?.name} is finished{saved?.finished
				? `, ${new Date(saved.finished).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`
				: ''}. It stays in your projects.
		</p>
		<button onclick={again}>Make another</button>
	</div>
{/snippet}

<!-- The steps you're not on take one line, and open to press any of them. -->
{#snippet fold(side: 'before' | 'after', from: number, to: number)}
	{#if to > from}
		{const mineHere = $derived(!done && mine >= from && mine < to)}
		<li>
			<button
				class="fold"
				aria-expanded={unfolded[side]}
				onclick={() => (unfolded[side] = !unfolded[side])}
			>
				<b>{spanOf(steps[from], steps[to - 1])}</b>
				<span class={{ mine: mineHere }}>
					{mineHere ? 'My place is here' : `${to - from} ${side} this`}
				</span>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
			</button>
			{#if unfolded[side]}
				<ol class="queue">
					{#each steps.slice(from, to) as s, n (from + n)}
						<li>
							{#each s.notes.filter((l) => making.lines[l].section) as l (l)}
								<h2 class="stretch">{sayOf(l)}</h2>
							{/each}
							{#if s.sameAs && s.nth === 1}<p class="note">{sayOf(s.line)}</p>{/if}
							{@render one(s, from + n)}
						</li>
					{/each}
				</ol>
			{/if}
		</li>
	{/if}
{/snippet}

<main class={{ sewing, sided: many && roomy.current }}>
	{#if many && roomy.current}
		<div class="side">{@render every(true)}</div>
	{/if}
	<div class="stage">
		{#if sewing && plan && saved}
			<JoinStage words={saved} {plan} full={filled} step={joinAt} {runs} />
		{:else}<Canvas>
				<Piece
					{shape}
					made={step.start + into}
					{follow}
					{marks}
					{thread}
					{colors}
					lower={thread ? -0.12 : peek ? 0.1 : 0.08}
					stuffedAt={fillAt}
					{peek}
					takeOver={() => (follow = false)}
				/>
			</Canvas>{/if}
		<div class="top">
			{#if many && !roomy.current}<div class="parts">{@render every(false)}</div>{/if}
		</div>
		{#if !sewing && !peek}<div class="view">
				<div class="says">
					{#if !follow}<button onclick={() => (follow = true)}>Follow the hook</button>{/if}
					{#if !open && !sewing && (playing || into > 0)}<p>{count}</p>{/if}
					{#if thread}<Warmth />{/if}
				</div>
				<div class="shows">
					<button aria-pressed={thread} onclick={() => ((thread = !thread), (follow = true))}>
						Yarn path
					</button>
					<button aria-pressed={marks} onclick={() => (marks = !marks)}>Show shaping</button>
				</div>
			</div>{/if}
	</div>

	<section bind:this={info}>
		{#if sewing}
			{#if over}{@render ending()}{/if}
			<h1>Put it together</h1>
			{#if sewn >= endings && !over}
				<p class="note">
					Every step here is done. Still to make: {parts
						.filter((_, i) => i < pattern.parts.length && !madeUp(i))
						.map((p) => p.name)
						.join(', ')}.
				</p>
			{/if}
			{#if plan}
				<JoinSteps {pattern} {plan} {fillings} {terms} on={joinAt} done={sewn} choose={joinTo} />
			{/if}
			<WordingSwitch />
		{:else}
			{#if over && !away}{@render ending()}{/if}
			<ol class="queue" aria-label="All the steps of {name}">
				{@render fold('before', 0, on)}
				<li>
					{const s = $derived(step)}
					{const i = $derived(on)}
					{const blocks = $derived(short ? undefined : setOut(wordsOf(s), terms))}
					{const stretch = $derived(stretchOf(s))}
					<article bind:this={card} aria-current="step">
						{#if stretch}<p class="stretch">{stretch}</p>{/if}
						{#if s.sameAs}<p class="note">{sayOf(s.line)}</p>{/if}
						{#each s.notes.filter((l) => !making.lines[l].section) as l (l)}
							<p class="note">{sayOf(l)}</p>
						{/each}
						<header>
							<h1>{nameOfStep(s)}</h1>
							<span>
								{s.sameAs
									? `Same as ${nameOfStep({ ...s, number: s.sameAs.number }).toLowerCase()}`
									: s.of > 1
										? `${s.nth} of ${s.of} the same`
										: blocks && saysTotal(blocks)
											? ''
											: `${s.count} ${s.count === 1 ? 'stitch' : 'stitches'}`}
							</span>
						</header>
						{#if blocks}
							<SetOut {blocks} />
						{:else}
							<p class="said">{s.of > 1 && !s.sameAs ? sayOf(s.line) : saidOf(s)}</p>
						{/if}
						{#each s.after as l (l)}<p class="note">{sayOf(l)}</p>{/each}
						{#if i === steps.length - 1 && !s.after.length && !making.lines[s.line].notes.length}
							<p class="soft">{sayAfter(making, rows)}</p>
						{/if}
						<p class="soft">Pattern: {wordsOf(s).source}</p>
						{#if filling && fillAt !== undefined && i === filling.step}
							<div class="fill">
								<h2>Stuff it after this</h2>
								{#each beforeIt as f (f)}<p>First: {short ? f : sayNote(f, terms)}</p>{/each}
								<p>
									{filling.closes
										? `The opening is ${filling.open} stitches around now, and it gets smaller from here. Add a little more just before you close it.`
										: 'Do it before you sew it to anything.'}
								</p>
								<p class="soft">Pattern: {filling.said}</p>
								<button aria-pressed={peek} onclick={() => (peek ? rest() : showStuffing())}>
									{peek ? 'Back to the round' : 'Show the stuffing'}
								</button>
							</div>
						{/if}
						{#if color !== yarn.hex}
							<p class="mine">
								Your yarn: {shade ?? 'your own color'}{yarn.said
									? `, where the pattern says ${yarn.said}`
									: ''}
							</p>
						{/if}
						{#if swap}
							<p class="soft">
								{joined
									? 'To change color, finish the round before in the old yarn, then join it by pulling the new yarn through.'
									: 'To change color, stop before the last pull through of the stitch before this, and do that pull with the new yarn.'}
							</p>
						{/if}
						{#if lessons.length}
							<div class="learn">
								<p class="soft">Show me how to make a stitch</p>
								<StitchButtons {lessons} opened={() => (playing = false)} />
							</div>
						{/if}
						<div class="row">
							<button aria-expanded={open} onclick={unfold}>
								{open ? 'Hide the stitches' : 'Stitch by stitch'}
							</button>
							{#if saved}
								<button onclick={() => ((playing = false), (editing = s.line))}>
									Change this line
								</button>
								<button class="color" onclick={() => ((playing = false), (picking = true))}>
									<Dot hex={color} />Yarn color
								</button>
							{/if}
						</div>
						{#if open}
							<div class="stitch">
								<h2>
									{full
										? 'Every stitch is made'
										: short
											? shortStitch(next.made, row, terms)
											: sayStitch(next.made, row)}
								</h2>
								<p class="soft before">{before}</p>
								<div class="by">
									<button
										aria-label="Back one stitch"
										disabled={away ? into === 0 : now === 0}
										onclick={() => stitch(beside - 1)}
									>
										<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
									</button>
									<div class="slide">
										<div class="track" aria-hidden="true">
											{#each { length: repeats }, r (r)}
												<i
													style:--full="{Math.max(
														0,
														Math.min(1, (into / step.count) * repeats - r)
													) * 100}%"
												></i>
											{/each}
										</div>
										<input
											type="range"
											aria-label="Stitch in this {s.kind === 'round' ? 'round' : 'row'}"
											aria-valuetext={count}
											min="0"
											max={step.count - 1}
											value={Math.min(into, step.count - 1)}
											oninput={(e) => stitch(+e.currentTarget.value)}
										/>
									</div>
									<button
										aria-label="Forward one stitch"
										disabled={away ? full : done}
										onclick={() => stitch(beside + 1)}
									>
										<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
									</button>
								</div>
								<p class="soft count">{count}</p>
								<h2>
									{next.made.kind === 'decrease'
										? 'How to join two stitches'
										: `How to ${next.made.stitch === 'ch' ? 'chain' : `make a ${nameOf(next.made)[0]}`}`}
								</h2>
								<ol class="how">
									{#each how as h (h)}<li>{h}</li>{/each}
								</ol>
							</div>
						{/if}
						<WordingSwitch />
					</article>
				</li>
				{@render fold('after', on + 1, steps.length)}
			</ol>
		{/if}
	</section>

	{#if sewing}
		<div class="player" role="group" aria-label="Player">
			<div class="ends">
				<span>Step {joinAt + 1} of {pattern.finishing.length}</span>
				<span>
					{joinAt === pattern.finishing.length - 1
						? 'The last one'
						: `${pattern.finishing.length - 1 - joinAt} to go after this`}
				</span>
			</div>
			<div class="controls">
				<div class="buttons">
					<button
						aria-label="The one before"
						disabled={joinAt === 0}
						onclick={() => joinTo(joinAt - 1)}
					>
						<svg class="solid" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M18 6v12l-9-6zM6 6v12" />
						</svg>
					</button>
					<button class="play" aria-label="Watch step {joinAt + 1}" onclick={() => runs++}>
						<svg class="solid" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M8 5v14l11-7z" />
						</svg>
					</button>
					<button
						aria-label="The one after"
						disabled={joinAt === pattern.finishing.length - 1}
						onclick={() => joinTo(joinAt + 1)}
					>
						<svg class="solid" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 6v12l9-6zM18 6v12" />
						</svg>
					</button>
				</div>
				<div class="press">
					{#if over}
						<a class="button main" href="/">All patterns</a>
					{:else if sewn >= endings}
						<button
							class="main"
							disabled={after < 0 && done}
							onclick={() => goTo(done ? after : part)}
						>
							Go to {sayPart(pattern.parts[done ? Math.max(0, after) : part])}
						</button>
					{:else if joinAt !== sewn}
						<button class="main" onclick={() => joinTo(sewn)}>Back to step {sewn + 1}</button>
						<button onclick={() => sewTo(joinAt)}>I'm here</button>
					{:else}
						<button class="main" onclick={() => sewTo(joinAt + 1)}>
							Step {joinAt + 1} done{joinAt === endings - 1 ? ', all finished' : ''}
						</button>
					{/if}
				</div>
			</div>
		</div>
	{:else}
		<div class="player" role="group" aria-label="Player">
			<div class="slide whole" style:--n={steps.length}>
				<div class={{ track: true, close: steps.length > 30 }} aria-hidden="true">
					{#each steps as _, i (i)}
						<i class={{ made: past(i), here: i === mine && !done }}></i>
					{/each}
				</div>
				<input
					type="range"
					aria-label="Step"
					aria-valuetext={nameOfStep(step)}
					min="0"
					max={steps.length - 1}
					value={on}
					disabled={steps.length < 2}
					oninput={(e) => lookAt(+e.currentTarget.value)}
				/>
			</div>
			<div class="ends">
				<span>
					{step.kind === 'chain' || !step.number
						? nameOfStep(step)
						: `${nameOfStep(step)} of ${steps.at(-1)!.number}`}
				</span>
				<span>
					{on === steps.length - 1 ? 'The last one' : `${steps.length - 1 - on} to go after this`}
				</span>
			</div>
			<div class="controls">
				<div class="buttons">
					<button aria-label="The one before" disabled={on === 0} onclick={() => lookAt(on - 1)}>
						<svg class="solid" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M18 6v12l-9-6zM6 6v12" />
						</svg>
					</button>
					<button
						class="play"
						aria-label={playing ? 'Pause' : `Watch ${nameOfStep(step).toLowerCase()}`}
						onclick={play}
					>
						<svg class="solid" viewBox="0 0 24 24" aria-hidden="true">
							<path d={playing ? 'M8 5v14M16 5v14' : 'M8 5v14l11-7z'} />
						</svg>
					</button>
					<button
						aria-label="The one after"
						disabled={on === steps.length - 1}
						onclick={() => lookAt(on + 1)}
					>
						<svg class="solid" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 6v12l9-6zM18 6v12" />
						</svg>
					</button>
				</div>
				<div class="press">
					{#if away}
						<button class="main" onclick={home}>
							Back to {done ? 'the end' : nameOfStep(steps[mine]).toLowerCase()}
						</button>
						<button onclick={() => go(step.start)}>I'm here</button>
					{:else if over && !endings}
						<a class="button main" href="/">All patterns</a>
					{:else}
						<button class="main" disabled={done && !onward} onclick={finish}>{doneLabel}</button>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</main>

{#if saved && editing >= 0}
	<EditLine {saved} {part} line={editing} close={() => (editing = -1)} />
{/if}

{#if saved && picking}
	<PickColor
		{yarn}
		now={color}
		places={places.map((p) => p.words)}
		choose={recolor}
		close={() => (picking = false)}
	/>
{/if}

<style>
	/* The piece and the player stay put, and the steps scroll on their own between them. */
	main {
		height: var(--tall);
		display: grid;
		grid-template: 34% minmax(0, 1fr) auto / 100%;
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
		flex-direction: column;
	}
	.says,
	.shows {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.says {
		flex-wrap: wrap;
	}
	.shows {
		justify-content: end;
	}
	@media (min-width: 34rem) {
		.view {
			flex-direction: row;
			align-items: end;
			justify-content: space-between;
		}
	}
	.says > p {
		padding: 0.35rem 0.75rem;
		border-radius: 0.75rem;
		background: var(--ground);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.view button,
	.parts {
		pointer-events: auto;
	}
	.view button {
		flex: none;
		padding-inline: 0.85rem;
	}
	.view button:not([aria-pressed='true']) {
		background: var(--ground);
	}
	.side {
		grid-row: 1 / -1;
		border-right: 2px solid var(--raised);
	}
	.side > :global(nav) {
		height: 100%;
	}
	.learn {
		margin-top: 0.75rem;
	}
	.learn > :global(.stitches button) {
		background: var(--ground);
	}
	.learn p {
		margin-bottom: 0.35rem;
	}
	svg {
		display: block;
		width: 1.6rem;
		height: 1.6rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.solid {
		fill: currentColor;
	}

	section {
		position: relative;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0.5rem max(0.75rem, 2vw) 2rem;
	}
	section > :global(*) {
		max-width: 46rem;
		margin-inline: auto;
	}
	.fill {
		display: grid;
		justify-items: start;
		gap: 0.35rem;
		margin-top: 0.75rem;
		padding: 0.7rem 0.8rem 0.8rem;
		border-radius: 0.75rem;
		border: 2px solid var(--line);
	}
	.ending {
		display: grid;
		justify-items: start;
		gap: 0.4rem;
		margin-block: 0.15rem 1rem;
		padding: 0.9rem;
		border-radius: 1rem;
		border: 3px solid var(--yarn);
	}
	.ending h2 {
		font-size: 1.5rem;
	}
	.queue {
		list-style: none;
	}
	.fold {
		width: 100%;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto 1.4rem;
		gap: 0.6rem;
		align-items: center;
		padding: 0.35rem 0.9rem;
		background: none;
		text-align: start;
	}
	.fold span {
		font-size: 0.95rem;
		font-weight: 400;
		color: var(--soft);
	}
	.fold .mine {
		color: var(--now);
		font-weight: 700;
	}
	.fold svg {
		width: 1.4rem;
		height: 1.4rem;
	}
	.fold[aria-expanded='true'] svg {
		transform: rotate(180deg);
	}
	.step {
		width: 100%;
		min-height: 3.25rem;
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr) auto;
		gap: 0.6rem;
		align-items: center;
		padding: 0.35rem 0.9rem;
		background: none;
		text-align: start;
		font-weight: 400;
		line-height: 1.3;
	}
	.step b {
		font: 800 1.15rem/1 var(--title);
	}
	.step > :last-child {
		font-size: 0.95rem;
		color: var(--soft);
		font-variant-numeric: tabular-nums;
	}
	.step > .mine {
		color: var(--now);
		font-weight: 700;
	}
	.past {
		color: var(--soft);
	}
	.words {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
	}
	article {
		margin: 0.15rem 0 0.5rem;
		padding: 0.8rem 0.9rem 0.9rem;
		border-radius: 1rem;
		background: var(--raised);
	}
	article header {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.75rem;
	}
	h1 {
		font-size: 1.5rem;
	}
	article header span,
	.soft {
		color: var(--soft);
		font-size: 0.95rem;
	}
	.said {
		margin: 0.35rem 0 0.4rem;
		font-size: 1.25rem;
		line-height: 1.4;
	}
	.stretch {
		font: 700 1.05rem/1.3 var(--title);
		margin-bottom: 0.25rem;
	}
	.note {
		margin-bottom: 0.5rem;
		font-size: 1.1rem;
	}
	article button:not(:global([aria-pressed='true'])),
	article :global([role='group'] button:not([aria-pressed='true'])) {
		background: var(--ground);
	}
	article .mine {
		margin-top: 0.4rem;
		font-weight: 700;
	}
	.color {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.row {
		margin: 0.6rem 0 0.5rem;
	}
	.stitch {
		margin: 0.9rem 0;
	}
	h2 {
		font-size: 1.2rem;
	}
	.before {
		min-height: 1.5em;
	}
	.by {
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr) 3rem;
		gap: 0.5rem;
	}
	.by button {
		display: grid;
		place-items: center;
		min-height: 3rem;
		padding: 0;
	}
	.count {
		margin: 0.35rem 0 0.9rem;
		font-variant-numeric: tabular-nums;
	}
	.how {
		padding-inline-start: 1.3rem;
		margin-top: 0.25rem;
	}

	/* A real slider, so it can be dragged or used from a keyboard, over a bar drawn in pieces. */
	.slide {
		--thumb: 1.6rem;
		position: relative;
		height: 2.75rem;
		align-self: center;
	}
	.track {
		position: absolute;
		inset: 1.05rem calc(var(--thumb) / 2) auto;
		height: 0.6rem;
		display: flex;
		gap: 3px;
	}
	.close {
		gap: 1px;
	}
	.whole .track {
		inset-inline: 0;
	}
	.track i {
		flex: 1;
		border-radius: 0.25rem;
		background: linear-gradient(var(--yarn) 0 0) 0 / var(--full, 0%) 100% no-repeat var(--line);
	}
	.track .made {
		background: var(--yarn);
	}
	.track .here {
		background: light-dark(#f2a093, #8d2a1c);
	}
	.slide input {
		appearance: none;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		background: none;
		cursor: pointer;
		touch-action: none;
	}
	/* The knob rests on the middle of a piece of the bar, not on the joins between them. */
	.whole input {
		left: calc(50% / var(--n) - var(--thumb) / 2);
		width: calc(100% - 100% / var(--n) + var(--thumb));
	}
	.slide input::-webkit-slider-thumb {
		appearance: none;
		width: var(--thumb);
		height: var(--thumb);
		border: 4px solid var(--ground);
		border-radius: 50%;
		background: var(--now);
		box-shadow: 0 0 0 2px var(--now);
	}
	.slide input::-moz-range-thumb {
		box-sizing: border-box;
		width: var(--thumb);
		height: var(--thumb);
		border: 4px solid var(--ground);
		border-radius: 50%;
		background: var(--now);
		box-shadow: 0 0 0 2px var(--now);
	}

	.player {
		width: 100%;
		max-width: 46rem;
		margin-inline: auto;
		padding: 0.25rem 1rem 0.75rem;
		border-top: 2px solid var(--raised);
	}
	.ends {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		font-size: 0.95rem;
		color: var(--soft);
		font-variant-numeric: tabular-nums;
	}
	.buttons {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 2rem;
		margin: 0.15rem 0 0.6rem;
	}
	.buttons button {
		display: grid;
		place-items: center;
		width: 4rem;
		height: 4rem;
		padding: 0;
		border-radius: 50%;
		background: none;
	}
	.buttons svg {
		width: 2.2rem;
		height: 2.2rem;
	}
	.buttons .play {
		width: 4.5rem;
		height: 4.5rem;
		background: var(--ink);
		color: var(--ground);
	}
	.press {
		display: flex;
		gap: 0.5rem;
	}
	.press button,
	.press a {
		flex: 1;
		min-height: 4rem;
		border-radius: 1.1rem;
		font-size: 1.1rem;
		line-height: 1.2;
	}
	.press .main {
		flex: 1.7;
		font-size: 1.2rem;
	}

	/* On a short screen the buttons sit beside each other, to leave room for the words. */
	@media (max-height: 46rem) {
		.controls {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			gap: 0.5rem;
			align-items: center;
		}
		.buttons {
			gap: 0;
			margin: 0;
		}
		.buttons button {
			width: 2.75rem;
			height: 3.25rem;
		}
		.buttons .play {
			width: 3.25rem;
			height: 3.25rem;
		}
		.buttons svg {
			width: 1.7rem;
			height: 1.7rem;
		}
		.press button {
			min-height: 3.25rem;
			padding: 0.2rem 0.5rem;
			font-size: 1rem;
		}
	}
	@media (min-width: 64rem), (orientation: landscape) and (max-height: 34rem) {
		main {
			grid-template: minmax(0, 1fr) auto / 1.25fr 1fr;
		}
		.stage {
			grid-row: 1 / -1;
		}
	}
	@media (min-width: 75rem) {
		.sided {
			grid-template-columns: 13rem 1.1fr 1fr;
		}
	}
</style>
