<script lang="ts">
	// One stitch being made, close up. The yarn is a single line that moves from moment to moment.
	import { T, useTask, useThrelte } from '@threlte/core';
	import {
		CatmullRomCurve3,
		DirectionalLight,
		Mesh,
		MeshStandardMaterial,
		Object3D,
		PerspectiveCamera,
		SphereGeometry,
		TubeGeometry,
		Vector3,
		type BufferGeometry
	} from 'three';
	import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
	import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
	import { AIM, type OneStitch, type Point } from '#lib/core/crochet/one-stitch.ts';
	import { PLAIN_YARN } from '#lib/core/crochet/yarn.ts';

	let {
		stitch,
		at,
		follow,
		takeOver
	}: {
		stitch: OneStitch;
		/** Which moment to show, and how far on to the next one, as one number. */
		at: number;
		follow: boolean;
		takeOver: () => void;
	} = $props();

	const { renderer, size, invalidate } = useThrelte();
	const THICK = 0.115;
	const yarn = new MeshStandardMaterial({ color: PLAIN_YARN, roughness: 0.85 });
	/** What's already made is paler, so the yarn on the move stands out. */
	const done = new MeshStandardMaterial({
		color: '#f1c3b2',
		roughness: 0.9
	});

	const tube = (points: Vector3[], closed = false, along = points.length * 6) => {
		const path = new CatmullRomCurve3(points, closed, 'centripetal');
		const parts: BufferGeometry[] = [new TubeGeometry(path, along, THICK, 8, closed)];
		if (!closed)
			for (const end of [points[0], points.at(-1)!])
				parts.push(new SphereGeometry(THICK, 10, 8).translate(end.x, end.y, end.z));
		return mergeGeometries(parts)!;
	};
	const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
	/** The two strands along the top of a stitch, as a closed link. */
	const link = (x: number, y: number) =>
		tube([v(x + 0.52, y, 0), v(x, y, 0.17), v(x - 0.52, y, 0), v(x, y, -0.17)], true, 28);
	/** The V that hangs below them. */
	const legs = (x: number, top: number, foot: number) => {
		const waist = foot + (top - foot) * 0.45;
		return [-1, 1].map((s) =>
			tube([
				v(x + s * 0.07, foot, 0.02),
				v(x + s * 0.13, foot + 0.2, 0.15),
				v(x + s * 0.26, waist, 0.17),
				v(x + s * 0.36, top - 0.1, 0.06)
			])
		);
	};

	// svelte-ignore state_referenced_locally
	const { moments, height, on } = stitch;
	const around: BufferGeometry[] = [];
	if (on === 'rows') {
		for (let x = -3; x <= 2; x++)
			for (const y of [0, -1]) around.push(link(x, y), ...legs(x, y, y - 1));
		for (const x of [1, 2]) around.push(link(x, height), ...legs(x, height, 0));
	} else if (on === 'chain') for (const x of [1, 2, 3]) around.push(link(x, 0));
	const fabric = around.length ? new Mesh(mergeGeometries(around)!, done) : undefined;
	const strand = new Mesh<BufferGeometry>(undefined, yarn);
	const ring = new Mesh<BufferGeometry>(undefined, yarn);
	const hook = new Object3D();
	hook.quaternion.setFromUnitVectors(v(0, 1, 0), new Vector3(...AIM).negate());

	/** Where a point is between two moments. */
	const between = (a: Point, b: Point, t: number) =>
		v(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

	$effect(() => {
		const i = Math.min(Math.floor(at), moments.length - 1);
		const [a, b] = [moments[i], moments[Math.min(i + 1, moments.length - 1)]];
		const t = at - i;
		strand.geometry.dispose();
		strand.geometry = tube(
			a.yarn.map((p, n) => between(p, b.yarn[n], t)),
			false,
			260
		);
		hook.position.copy(between(a.tip, b.tip, t));
		if (a.ring !== undefined) {
			const r = a.ring + ((b.ring ?? a.ring) - a.ring) * t;
			ring.geometry.dispose();
			ring.geometry = tube(
				Array.from({ length: 12 }, (_, n) => {
					const turn = (n / 12) * Math.PI * 2;
					return v(Math.sin(turn) * r, Math.cos(turn) * r - r, 0);
				}),
				true,
				72
			);
		}
		invalidate();
	});

	const lamp = new DirectionalLight('#ffffff', 1.1);
	const camera = new PerspectiveCamera(30, 1, 0.1, 100);
	const middle = v(-0.1, on === 'ring' ? 0.15 : height * 0.5 + 0.4, 0);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
	controls.enablePan = false;
	controls.target.copy(middle);
	controls.minDistance = 3;
	controls.maxDistance = 24;
	controls.addEventListener('start', () => takeOver());
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let placed = false;
	useTask((dt) => {
		const { width, height: h } = size.current;
		if (h && camera.aspect !== width / h) {
			camera.aspect = width / h;
			camera.updateProjectionMatrix();
		}
		if (follow) {
			// Far enough back to fit the stitch whichever way round the space is.
			const tall = Math.max(on === 'ring' ? 5.6 : height + 2.5, 2.9, 3.4 / camera.aspect);
			const want = v(0.12, 0.42, 1)
				.setLength(tall / 2 / Math.tan((camera.fov * Math.PI) / 360))
				.add(middle);
			camera.position.lerp(want, still || !placed ? 1 : 1 - Math.exp(-dt * 4));
			placed = true;
		}
		lamp.position.copy(camera.position);
		controls.update();
	});

	$effect(() => () => {
		controls.dispose();
		for (const m of [strand, ring, fabric]) m?.geometry.dispose();
		yarn.dispose();
		done.dispose();
	});
</script>

<T is={camera} makeDefault manual />
<T.HemisphereLight args={['#ffffff', '#c98a94', 1.7]} />
<T.DirectionalLight position={[3, 8, 5]} intensity={1.8} />
<T is={lamp} />
{#if fabric}<T is={fabric} />{/if}
{#if on === 'ring'}<T is={ring} />{/if}
<T is={strand} />
<!-- The hook, drawn from its end back along the handle: a head, a throat cut in it, and the shaft. -->
<T is={hook}>
	<T.Mesh position.y={0.02}>
		<T.SphereGeometry args={[0.17, 16, 12]} />
		<T.MeshStandardMaterial color="#1f3fd6" roughness={0.3} metalness={0.2} />
	</T.Mesh>
	<T.Mesh position.y={0.22}>
		<T.CylinderGeometry args={[0.1, 0.12, 0.4, 16]} />
		<T.MeshStandardMaterial color="#1f3fd6" roughness={0.3} metalness={0.2} />
	</T.Mesh>
	<T.Mesh position.y={2.6}>
		<T.CylinderGeometry args={[0.18, 0.17, 4.4, 16]} />
		<T.MeshStandardMaterial color="#1f3fd6" roughness={0.3} metalness={0.2} />
	</T.Mesh>
</T>
