<script lang="ts">
	// The piece in 3D: one V of yarn per stitch, drawn in one call per stitch part.
	import { T, useTask, useThrelte } from '@threlte/core';
	import {
		Color,
		DirectionalLight,
		InstancedMesh,
		Matrix4,
		MeshStandardMaterial,
		Object3D,
		PerspectiveCamera,
		Vector3
	} from 'three';
	import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
	import type { Shape } from '#lib/core/crochet/shape.ts';
	import { PLAIN_YARN } from '#lib/core/crochet/yarn.ts';
	import { poseOf, stitchShape } from './stitch.ts';

	let {
		shape,
		made,
		follow,
		marks,
		colors,
		lower = 0,
		takeOver
	}: {
		shape: Shape;
		/** The yarn each row is made in. Without any, it's all one plain yarn. */
		colors?: readonly string[];
		made: number;
		follow: boolean;
		marks: boolean;
		/** How far down to draw it, as a share of the height, to clear buttons along the top. */
		lower?: number;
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

	const vee = stitchShape();
	const yarn = new MeshStandardMaterial({ roughness: 0.85 });

	// svelte-ignore state_referenced_locally
	const stitches = shape.stitches;
	// svelte-ignore state_referenced_locally
	const round = shape.round;
	const mesh = new InstancedMesh(vee, yarn, stitches.length);
	mesh.frustumCulled = false;
	const poses = stitches.map(poseOf);
	const small = new Matrix4();

	// The hook, pointing into the next stitch.
	const hook = new Object3D();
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
		vee.dispose();
		yarn.dispose();
		mesh.dispose();
	});

	$effect(() => {
		mesh.count = Math.max(0, made);
		const row = stitches[Math.min(made, stitches.length - 1)].row;
		for (let i = 0; i < made; i++) {
			const m = stitches[i].made;
			const ink = inkOf(stitches[i].row);
			mesh.setMatrixAt(i, poses[i]);
			mesh.setColorAt(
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
				if (goesInto(made, i)) mesh.setColorAt(i, inkOf(next.row - 1).next);
		}
		mesh.instanceMatrix.needsUpdate = true;
		if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
		if (made !== last) grown = made > last ? 0 : 1;
		last = made;
		invalidate();
	});

	function goesInto(i: number, below: number): boolean {
		return shape.into[i].includes(below);
	}

	const want = new Vector3();
	const centre = new Vector3();
	const heights = stitches.map((s) => s.top[1]);
	const tall =
		heights.reduce((a, b) => Math.max(a, b), -Infinity) -
		heights.reduce((a, b) => Math.min(a, b), Infinity);
	const across =
		2 * stitches.reduce((most, s) => Math.max(most, Math.hypot(s.top[0], s.top[2])), 0);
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
	controls.minDistance = long || reach.length > 1 ? Math.min(far * 0.45, 12) : far * 0.45;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask((dt) => {
		const s = stitches[Math.min(made, stitches.length - 1)];
		const top = new Vector3(...s.top);
		const out = new Vector3(...s.out);
		const ease = still ? 1 : 1 - Math.exp(-dt * 9);
		const tip = made < stitches.length ? new Vector3(...s.foot) : top;
		hook.visible = made < stitches.length;
		hook.position.lerp(tip.addScaledVector(out, 0.35), ease);
		hook.quaternion.setFromUnitVectors(
			new Vector3(0, 1, 0),
			out
				.clone()
				.add(new Vector3(0.5, 0.35, 0))
				.normalize()
		);
		if (made > 0) {
			grown = still ? 1 : Math.min(1, grown + dt * 6);
			small.copy(poses[made - 1]).scale(new Vector3(1, 0.25 + 0.75 * grown, 1));
			mesh.setMatrixAt(made - 1, small);
			mesh.instanceMatrix.needsUpdate = true;
		}
		if (follow) {
			// Round the piece with the hook, then back to look at the whole of it once it's done.
			if (made >= stitches.length) want.set(0.35, round ? 0.55 : 0.2, 0.8);
			else {
				want.copy(out).multiplyScalar(0.8);
				want.add(new Vector3(0, round ? 0.42 : 0, round ? 0 : 0.6));
			}
			const distance = farNow();
			want.setLength(distance);
			const whole = !long || made >= stitches.length;
			if (whole) centre.set(0, 0, 0);
			else if (round) centre.set(0, top.y, 0);
			else centre.copy(top);
			controls.target.lerp(centre, ease);
			if (long) want.setLength(whole ? far : 30).add(controls.target);
			// Round pieces are circled, not cut through, and any zoom eases back out.
			const away = camera.position.length();
			const turn = still ? 1 : 1 - Math.exp(-dt * 1.6);
			camera.position.lerp(want, turn);
			if (!long) camera.position.setLength(away + (distance - away) * turn);
		}
		lamp.position.copy(camera.position);
		controls.update();
		const { width, height } = size.current;
		if (height && camera.aspect !== width / height) {
			camera.aspect = width / height;
			if (lower) camera.setViewOffset(width, height, 0, -height * lower, width, height);
			camera.updateProjectionMatrix();
		}
	});
</script>

<T is={camera} makeDefault manual />
<T.HemisphereLight args={['#ffffff', '#c98a94', 1.7]} />
<T.DirectionalLight position={[6, 14, 9]} intensity={1.8} />
<T is={lamp} />
<T is={mesh} />
<T is={hook}>
	<T.Mesh position.y={4.2}>
		<T.CylinderGeometry args={[0.24, 0.17, 8, 16]} />
		<T.MeshStandardMaterial color="#1f3fd6" roughness={0.3} metalness={0.2} />
	</T.Mesh>
	<T.Mesh position.y={0.15}>
		<T.SphereGeometry args={[0.27, 16, 12]} />
		<T.MeshStandardMaterial color="#1f3fd6" roughness={0.3} metalness={0.2} />
	</T.Mesh>
</T>
