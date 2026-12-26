<script lang="ts">
	// The piece in 3D: one V of yarn per stitch, drawn in one call per stitch part.
	import { T, useTask, useThrelte } from '@threlte/core';
	import {
		CatmullRomCurve3,
		Color,
		DirectionalLight,
		InstancedMesh,
		Matrix4,
		MeshStandardMaterial,
		Object3D,
		PerspectiveCamera,
		Quaternion,
		SphereGeometry,
		TubeGeometry,
		Vector3
	} from 'three';
	import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
	import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
	import type { Shape } from '#lib/core/crochet/shape.ts';

	let {
		shape,
		made,
		follow,
		marks,
		yarn: yarnHex,
		takeOver
	}: {
		shape: Shape;
		yarn: string;
		made: number;
		follow: boolean;
		marks: boolean;
		takeOver: () => void;
	} = $props();

	const { renderer, size, invalidate } = useThrelte();
	// svelte-ignore state_referenced_locally
	const YARN = new Color(yarnHex);
	/** The row being worked is a little lighter, or darker where the yarn is already pale. */
	const pale = YARN.getHSL({ h: 0, s: 0, l: 0 }).l > 0.7;
	const ROW = YARN.clone().offsetHSL(0, 0, pale ? -0.1 : 0.1);
	const blue = YARN.b > YARN.r * 1.5 && YARN.b > YARN.g;
	const NEXT = new Color(blue ? '#ffd23e' : '#1f3fd6');
	const MORE = new Color('#ffb400');
	const FEWER = new Color('#7a2bd1');

	const THICK = 0.25;
	const SIDES = 8;
	/** A length of yarn. A tube is open at both ends, so each gets a rounded cap to look solid. */
	const strand = (side: number) => {
		const path = new CatmullRomCurve3([
			new Vector3(side * 0.05, -0.12, -0.05),
			new Vector3(side * 0.16, 0.3, 0.14),
			new Vector3(side * 0.36, 0.75, 0.16),
			new Vector3(side * 0.44, 1.08, -0.02)
		]);
		const cap = (end: 0 | 1) => {
			const out = path.getTangentAt(end).multiplyScalar(end ? 1 : -1);
			const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), out);
			return new SphereGeometry(THICK, SIDES * 2, 4, 0, Math.PI * 2, 0, Math.PI * 0.55)
				.applyQuaternion(turn)
				.translate(...path.getPointAt(end).toArray());
		};
		return [new TubeGeometry(path, 12, THICK, SIDES, false), cap(0), cap(1)];
	};
	const vee = mergeGeometries([...strand(-1), ...strand(1)])!;
	const yarn = new MeshStandardMaterial({ roughness: 0.85 });

	// svelte-ignore state_referenced_locally
	const stitches = shape.stitches;
	// svelte-ignore state_referenced_locally
	const round = shape.round;
	const mesh = new InstancedMesh(vee, yarn, stitches.length);
	mesh.frustumCulled = false;
	const poses = stitches.map((s) => {
		const top = new Vector3(...s.top);
		const foot = new Vector3(...s.foot);
		// A chain lies along the row; every other stitch stands up from the one it's worked into.
		const lies = s.made.stitch === 'ch';
		if (lies) foot.copy(top).addScaledVector(new Vector3(...s.along), -0.55);
		const up = lies ? new Vector3(...s.along) : top.clone().sub(foot);
		const tall = lies ? 1.05 : Math.max(up.length(), 0.35);
		up.normalize();
		const out = new Vector3(...s.out);
		// A row on its own has nothing above or below to say which way it faces.
		if (out.lengthSq() < 0.01 || out.clone().cross(up).lengthSq() < 0.01) out.set(0, 0.2, 1);
		const side = new Vector3().crossVectors(up, out).normalize();
		out.crossVectors(side, up);
		const wide = s.made.kind === 'decrease' ? 1.15 : s.made.stitch === 'ch' ? 0.75 : 1;
		return new Matrix4()
			.makeBasis(side.multiplyScalar(wide), up.multiplyScalar(tall), out)
			.setPosition(foot);
	});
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
	controls.minDistance = far * 0.45;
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
			mesh.setMatrixAt(i, poses[i]);
			mesh.setColorAt(
				i,
				marks && m.kind === 'increase'
					? MORE
					: marks && m.kind === 'decrease'
						? FEWER
						: stitches[i].row === row && made < stitches.length
							? ROW
							: YARN
			);
		}
		// What the next stitch goes into is marked, so there's no counting along the row.
		const next = stitches[made];
		if (next && next.row > 0) {
			const start = shape.rowStart[next.row - 1];
			for (let i = start; i < shape.rowStart[next.row]; i++)
				if (goesInto(made, i)) mesh.setColorAt(i, NEXT);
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
	/** A long, thin piece can't be seen whole while it's made, so the view travels along it. */
	// svelte-ignore state_referenced_locally
	const long = !round && shape.radius > 14;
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
			want.setLength(far);
			const whole = !long || made >= stitches.length;
			centre.copy(whole ? new Vector3() : top);
			controls.target.lerp(centre, ease);
			if (long) want.setLength(whole ? far : 30).add(controls.target);
			// Round pieces are circled, not cut through, and any zoom eases back out.
			const away = camera.position.length();
			const turn = still ? 1 : 1 - Math.exp(-dt * 1.6);
			camera.position.lerp(want, turn);
			if (!long) camera.position.setLength(away + (far - away) * turn);
		}
		lamp.position.copy(camera.position);
		controls.update();
		const { width, height } = size.current;
		if (height && camera.aspect !== width / height) {
			camera.aspect = width / height;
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
