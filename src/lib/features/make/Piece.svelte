<script lang="ts">
	// The piece in 3D: one strand of yarn, laid down as the stitches are made, and the hook.
	import { T, useTask, useThrelte } from '@threlte/core';
	import {
		Color,
		DirectionalLight,
		Matrix4,
		Object3D,
		PerspectiveCamera,
		Quaternion,
		Vector3
	} from 'three';
	import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
	import type { Shape } from '#lib/core/crochet/shape.ts';
	import { PLAIN_YARN } from '#lib/core/crochet/yarn.ts';
	import { frameOf, strandOf } from '#lib/core/crochet/strand.ts';
	import { fluffIn } from './fluff.ts';
	import { hookShape } from './hook.ts';
	import { yarnMesh } from './yarn-mesh.ts';

	let {
		shape,
		made,
		follow,
		marks,
		thread = false,
		colors,
		lower = 0,
		stuffedAt,
		peek = false,
		takeOver
	}: {
		shape: Shape;
		/** The yarn each row is made in. Without any, it's all one plain yarn. */
		colors?: readonly string[];
		made: number;
		follow: boolean;
		marks: boolean;
		/** Colors the yarn from the first of it to the newest, and goes in close, to follow the strand. */
		thread?: boolean;
		/** How far down to draw it, as a share of the height, to clear buttons along the top. */
		lower?: number;
		/** Stuffing goes in once this many stitches are made. */
		stuffedAt?: number;
		/** Looks in through the opening. */
		peek?: boolean;
		takeOver: () => void;
	} = $props();

	const { renderer, size, invalidate } = useThrelte();
	function inksOf(hex: string) {
		const yarn = new Color(hex);
		const pale = yarn.getHSL({ h: 0, s: 0, l: 0 }).l > 0.7;
		const blue = yarn.b > yarn.r * 1.5 && yarn.b > yarn.g;
		return {
			yarn,
			/** The row being worked is a little lighter, or darker where the yarn is already pale. */
			row: yarn.clone().offsetHSL(0, 0, pale ? -0.1 : 0.1),
			next: new Color(blue ? '#ffd23e' : '#1f3fd6')
		};
	}
	const inks = $derived(new Map([PLAIN_YARN, ...(colors ?? [])].map((hex) => [hex, inksOf(hex)])));
	const inkOf = (row: number) => inks.get(colors?.[row] ?? PLAIN_YARN)!;
	const MORE = new Color('#ffb400');
	const FEWER = new Color('#7a2bd1');

	// svelte-ignore state_referenced_locally
	const stitches = shape.stitches;
	// svelte-ignore state_referenced_locally
	const round = shape.round;
	// svelte-ignore state_referenced_locally
	const strand = strandOf(shape);
	const yarn = yarnMesh(strand, stitches.length, stitches.length > 400 ? 1 : 2);

	// svelte-ignore state_referenced_locally
	const fluff = stuffedAt === undefined ? undefined : fluffIn(shape);

	// The hook, held in the loop that's still open.
	const hook = new Object3D();
	const steel = hookShape();
	/** Where the throat goes and how the hook is held, for each number of stitches made. */
	const holds = stitches.map((s, i) => {
		const { u, v, w } = frameOf(s);
		const [along, up, near] = [u, v, w].map((a) => new Vector3(...a));
		const p = strand.tips[i];
		const handle = up
			.clone()
			.multiplyScalar(0.75)
			.addScaledVector(near, 0.62)
			.addScaledVector(along, -0.25)
			.normalize();
		const open = along.clone().addScaledVector(handle, -along.dot(handle)).normalize();
		return {
			at: new Vector3().fromArray(strand.points, 3 * p).addScaledVector(open, -0.13),
			turn: new Quaternion().setFromRotationMatrix(
				new Matrix4().makeBasis(open, handle, open.clone().cross(handle))
			)
		};
	});
	let grown = 1;
	let last = -1;

	/** Lights whatever is in view, so the underside isn't lost in shadow. */
	const lamp = new DirectionalLight('#ffffff', 1.1);

	const camera = new PerspectiveCamera(35, 1, 0.1, 400);
	// svelte-ignore state_referenced_locally
	const far = Math.max(shape.radius, 4) * 3.9;
	camera.position.set(far * 0.35, far * 0.62, far * 0.72);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
	controls.enablePan = false;
	// Close enough to see one stitch, but never in among the yarn.
	controls.maxDistance = far * 2;
	controls.addEventListener('start', () => takeOver());
	$effect(() => () => {
		controls.dispose();
		yarn.dispose();
		steel.dispose();
		fluff?.dispose();
	});

	$effect(() => {
		const row = stitches[Math.min(made, stitches.length - 1)].row;
		for (let i = 0; i < stitches.length; i++) {
			const m = stitches[i].made;
			const ink = inkOf(stitches[i].row);
			yarn.ink(
				i,
				marks && m.kind === 'increase'
					? MORE
					: marks && m.kind === 'decrease'
						? FEWER
						: stitches[i].row === row && made < stitches.length
							? ink.row
							: ink.yarn
			);
		}
		// What the next stitch goes into is marked, so there's no counting along the row.
		const next = stitches[made];
		if (next && next.row > 0) {
			const start = shape.rowStart[next.row - 1];
			for (let i = start; i < shape.rowStart[next.row]; i++)
				if (goesInto(made, i)) yarn.ink(i, inkOf(next.row - 1).next);
		}
		yarn.inked();
		yarn.warm(thread);
		if (made !== last) grown = made > last ? 0 : 1;
		last = made;
		invalidate();
	});

	$effect(() => {
		if (!fluff) return;
		// Up to the last whole round, and just short of the edge while there's still an opening.
		const row = made >= stitches.length ? Infinity : stitches[made].row - 1;
		fluff.upTo(made >= (stuffedAt ?? Infinity) ? row : -1);
		void peek;
		invalidate();
	});

	function goesInto(i: number, below: number): boolean {
		return shape.into[i].includes(below);
	}

	let lowered = 0;
	const want = new Vector3();
	const centre = new Vector3();
	const heights = stitches.map((s) => s.top[1]);
	const tall =
		heights.reduce((a, b) => Math.max(a, b), -Infinity) -
		heights.reduce((a, b) => Math.min(a, b), Infinity);
	const across =
		2 * stitches.reduce((most, s) => Math.max(most, Math.hypot(s.top[0], s.top[2])), 0);
	const hold = new Vector3();
	const foot = new Vector3();
	/** How far off to stand to follow one strand. */
	const NEAR = 8;
	// svelte-ignore state_referenced_locally
	const big = shape.radius > 14;
	/** A long, thin piece can't be seen whole while it's made, so the view travels along it. */
	const long = big && (!round || tall > across * 2.5);
	/** The start of a wide, flat round would be a speck, so the view moves out as it grows. */
	const reach: number[] = [0];
	if (big && round && tall < across * 0.2)
		for (const s of stitches) reach.push(Math.max(reach.at(-1)!, Math.hypot(...s.top)));
	const farNow = () =>
		reach.length > 1 && made < stitches.length
			? Math.min(far, Math.max(reach[made] + 1, 5) * 3.9)
			: far;
	// svelte-ignore state_referenced_locally
	const nearest = Math.min(far * 0.45, long || reach.length > 1 ? 12 : shape.radius + 4);
	$effect(() => {
		controls.minDistance = thread ? Math.min(NEAR, nearest) : nearest;
	});
	const lastHold = new Vector3();
	const lastTurn = new Quaternion();
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		(dt) => {
			const s = stitches[Math.min(made, stitches.length - 1)];
			const top = new Vector3(...s.top);
			const out = new Vector3(...s.out);
			const ease = still ? 1 : 1 - Math.exp(-dt * 9);
			const from = strand.ends[Math.max(0, made - 1)];
			// Only drawn again when something moved, which is easy on a slow device and on the battery.
			let moved = grown < 1;
			if (grown < 1) grown = still ? 1 : Math.min(1, grown + dt * 3.5);
			yarn.upTo(from + (strand.ends[made] - from) * (made ? grown : 1));
			hook.visible = made < stitches.length && !peek;
			if (hook.visible) {
				// In through the stitch below and out again with the yarn.
				const { at, turn } = holds[made];
				hold.copy(at);
				if (made && grown < 1)
					hold.lerp(foot.set(...stitches[made - 1].foot), Math.sin(Math.PI * grown) * 0.8);
				hook.position.lerp(hold, still ? 1 : 1 - Math.exp(-dt * 16));
				hook.quaternion.slerp(turn, ease);
				if (hook.position.distanceTo(lastHold) > 1e-3 || hook.quaternion.angleTo(lastTurn) > 1e-3) {
					lastHold.copy(hook.position);
					lastTurn.copy(hook.quaternion);
					moved = true;
				}
			}
			if (follow) {
				if (peek) want.set(0.3, -0.8, 0.6);
				// Round the piece with the hook, then back to look at the whole of it once it's done.
				else if (made >= stitches.length) want.set(0.35, round ? 0.55 : 0.2, 0.8);
				else {
					want.copy(out).multiplyScalar(0.8);
					want.add(new Vector3(0, round ? 0.42 : 0, round ? 0 : 0.6));
				}
				// Close in on the stitch being made, or back to all of it.
				const close = thread && !peek && made < stitches.length;
				const distance = farNow();
				want.setLength(distance);
				const whole = !close && (peek || !long || made >= stitches.length);
				if (whole) centre.set(0, 0, 0);
				else if (round && !close) centre.set(0, top.y, 0);
				else centre.copy(top);
				controls.target.lerp(centre, ease);
				if (long || close) want.setLength(whole ? far : close ? NEAR : 30).add(controls.target);
				// Round pieces are circled, not cut through, and any zoom eases back out.
				const away = camera.position.length();
				const turn = still ? 1 : 1 - Math.exp(-dt * 1.6);
				camera.position.lerp(want, turn);
				if (!long && !close) camera.position.setLength(away + (distance - away) * turn);
			}
			lamp.position.copy(camera.position);
			if (controls.update()) moved = true;
			const { width, height } = size.current;
			if (height && (camera.aspect !== width / height || lowered !== lower)) {
				camera.aspect = width / height;
				lowered = lower;
				camera.setViewOffset(width, height, 0, -height * lower, width, height);
				camera.updateProjectionMatrix();
				moved = true;
			}
			if (moved) invalidate();
		},
		{ autoInvalidate: false }
	);
</script>

<T is={camera} makeDefault manual />
<T.HemisphereLight args={['#ffffff', '#c98a94', 1.7]} />
<T.DirectionalLight position={[6, 14, 9]} intensity={1.8} />
<T is={lamp} />
<T is={yarn.mesh} />
{#if fluff}<T is={fluff.mesh} />{/if}
<T is={hook}>
	<T.Mesh geometry={steel}>
		<T.MeshStandardMaterial color="#5b76e8" roughness={0.28} metalness={0.35} />
	</T.Mesh>
</T>
