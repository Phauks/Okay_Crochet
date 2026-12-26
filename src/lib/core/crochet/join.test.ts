import { describe, expect, it } from 'vitest';
import { FINISHED, OWN_ENTRIES } from './catalogue/own.ts';
import { rounds } from './catalogue/rounds.ts';
import { fillingOf } from './filling.ts';
import { beforeClosing, joinPlan } from './join.ts';
import { parsePattern } from './parse.ts';
import { nameOfStep, stepsOf } from './steps.ts';
import { workPart } from './work.ts';

const BALL = rounds([6, 12, 18, 24, 30, [30, 5], 24, 18, 12, 6]);
const BODY = rounds([6, 12, 18, 24, 30, [30, 5], 24, 18]);
const ARM = rounds([6, 12, [12, 5]]);
const EAR = rounds([6, 12, [12, 2]]);

function join(steps: string[], extra = '') {
	const pattern = parsePattern(
		`Head\n${BALL}\n\nBody\n${BODY}\n\nArms (make 2)\n${ARM}\n\nEars (make 2)\n${EAR}\n\n${extra}Assembly:\n${steps.map((s) => `• ${s}`).join('\n')}`
	);
	const plan = joinPlan(pattern, pattern.parts.map(workPart));
	const at = (i: number) => plan.puts[i].at!;
	return { ...plan, at, moves: plan.steps.map((s) => s.moves.map((m) => m.part)) };
}
const [HEAD, BODY_AT, ARM_1, ARM_2, EAR_1, EAR_2] = [0, 1, 2, 3, 4, 5];

describe('putting parts together from the words', () => {
	it('puts parts on the side, top, front and round that are named', () => {
		const { at, moves, steps } = join([
			'Sew the ears to the top of the head.',
			'Sew the arms to each side of the body between rounds 10 and 12.',
			'Sew the head to the body.'
		]);
		expect(moves[0]).toEqual([EAR_1, EAR_2]);
		expect(moves[1]).toEqual([ARM_1, ARM_2]);
		// The head brings its ears.
		expect(moves[2].toSorted()).toEqual([HEAD, EAR_1, EAR_2]);
		expect(at(HEAD)[1]).toBeGreaterThan(at(BODY_AT)[1] + 6);
		for (const ear of [EAR_1, EAR_2]) expect(at(ear)[1]).toBeGreaterThan(at(HEAD)[1] + 3);
		expect(Math.sign(at(ARM_1)[0])).toBe(-Math.sign(at(ARM_2)[0]));
		expect(Math.abs(at(ARM_1)[0])).toBeGreaterThan(5);
		expect(steps[2].notes.join()).toContain('over the opening in the body');
	});
	it('keeps the front at the front when the body is turned over', () => {
		const { at } = join([
			'Sew the open end of the body under the head.',
			'Sew the arms to the front of the body and the ears to the back.'
		]);
		expect(at(BODY_AT)[1]).toBeLessThan(at(HEAD)[1] - 6);
		for (const i of [ARM_1, ARM_2]) expect(at(i)[2]).toBeGreaterThan(3);
		for (const i of [EAR_1, EAR_2]) expect(at(i)[2]).toBeLessThan(-3);
	});
	it('says so, and guesses nothing, when no place is given', () => {
		const { at, steps } = join(['Sew the head to the body.', 'Sew on the ears.', 'Weave in ends.']);
		expect(steps[1].notes.join()).toContain("doesn't say what to sew the ears to");
		expect(at(EAR_1)[0]).toBeGreaterThan(6);
		expect(steps[2].notes.join()).toContain("doesn't say where the arms go");
		expect(steps[2].shown).toHaveLength(6);
	});
	it('puts eyes on the rounds given', () => {
		const { beads } = join(['Put the eyes on the head between rounds 7 and 8, 6 stitches apart.']);
		expect(beads).toHaveLength(2);
		expect(beads[0].at[2]).toBeGreaterThan(3);
		expect(beads[0].at[0]).toBeCloseTo(-beads[1].at[0], 0);
	});
	it('takes a tail of yarn for yarn, not a part', () => {
		const { moves } = join(
			['Using the long tail, sew the tail to the back of the body.'],
			`Tail\n${EAR}\n\n`
		);
		expect(moves[0][0]).toBe(6);
	});
});

describe("the app's own patterns", () => {
	const several = OWN_ENTRIES.filter((e) => (FINISHED[e.id]?.parts?.length ?? 1) > 1).flatMap(
		(e) => {
			const pattern = parsePattern(e.text, e.terms);
			return pattern.finishing.length ? [[e.id, pattern] as const] : [];
		}
	);
	it.each(several)('%s brings in every part once, leaving nothing out', (id, pattern) => {
		const { steps } = joinPlan(pattern, pattern.parts.map(workPart), FINISHED[id]);
		const moved = steps.flatMap((s) => s.moves.map((m) => m.part));
		expect(steps.flatMap((s) => s.notes)).toEqual([]);
		expect(steps.at(-1)!.shown).toHaveLength(pattern.parts.length);
		// Everything but the part the rest are sewn to.
		expect(new Set(moved).size).toBe(pattern.parts.length - 1);
		expect(steps.some((s) => s.beads)).toBe(!!FINISHED[id]?.beads?.length);
	});
});

describe('stuffing', () => {
	const fill = (words: string, advice: string[] = []) => {
		const [part] = parsePattern(`Ball\n${words}`).parts;
		const { rows } = workPart(part);
		const steps = stepsOf(part, rows);
		const f = fillingOf(part, rows, steps, advice);
		return f && { ...f, after: nameOfStep(steps[f.step]) };
	};
	it('goes in while the opening is still wide, even when the words come at the end', () => {
		expect(fill(`${BALL}. Stuff it firmly, then close the hole.`)).toMatchObject({
			said: 'Stuff it firmly, then close the hole.',
			after: 'Round 12',
			open: 18,
			closes: true,
			empty: false
		});
	});
	it('goes in at the end of a part that stays open', () => {
		expect(fill(`${BODY}. Stuff it firmly.`)).toMatchObject({ after: 'Round 12', closes: false });
	});
	it('goes in where the pattern says, when that comes sooner', () => {
		const early = BALL.replace(/\n(Rnd 11)/, '\nStart stuffing the ball.\n$1');
		expect(fill(early)).toMatchObject({ after: 'Round 10' });
	});
	it('stays out of parts that are left empty, or that nothing is said about', () => {
		expect(fill(`${EAR}. Don't stuff them.`)?.empty).toBe(true);
		expect(fill(`${EAR}. Leave unstuffed.`)?.empty).toBe(true);
		expect(fill(EAR)).toBeUndefined();
	});
	it('follows advice for the whole pattern in parts that close', () => {
		const advice = ['Note: Stuff firmly as you go.'];
		expect(fill(BALL, advice)?.after).toBe('Round 12');
		expect(fill(EAR, advice)).toBeUndefined();
	});
	it('gives what has to be done before a part is closed', () => {
		const pattern = parsePattern(OWN_ENTRIES.find((e) => e.id === 'chick')!.text);
		expect(beforeClosing(pattern, 0)).toEqual([pattern.finishing[0]]);
		expect(beforeClosing(pattern, 1)).toEqual([]);
	});
});
