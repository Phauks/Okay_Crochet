<script lang="ts">
	// One stitch being made, close up. The yarn is a single line that moves from moment to moment.
	import { T, useTask, useThrelte } from '@threlte/core';
	import {
		CatmullRomCurve3,
		Color,
		DirectionalLight,
		Float32BufferAttribute,
		Matrix4,
		Mesh,
		MeshStandardMaterial,
		Object3D,
		PerspectiveCamera,
		Quaternion,
		SphereGeometry,
		TubeGeometry,
		Vector3,
		type BufferGeometry
	} from 'three';
	import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
	import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
	import { AIM, type OneStitch, type Point } from '#lib/core/crochet/one-stitch.ts';
	import { PLAIN_YARN } from '#lib/core/crochet/yarn.ts';
	import { hookShape } from '../make/hook.ts';
	import { WARMTH } from '../make/yarn-mesh.ts';

	let {
		stitch,
		at,
		follow,
		thread,
		takeOver
	}: {
		stitch: OneStitch;
		/** Which moment to show, and how far on to the next one, as one number. */
		at: number;
		follow: boolean;
		/** Colors the yarn from the first of it to the newest. */
		thread: boolean;
		takeOver: () => void;
	} = $props();

	const { renderer, size, invalidate } = useThrelte();
	const THICK = 0.115;
	const yarn = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
	/** What's already made is paler, so the yarn on the move stands out. */
	const done = new MeshStandardMaterial({
		color: '#f1c3b2',
		roughness: 0.9
	});

	const tube = (
		points: Vector3[],
		closed = false,
		along = points.length * 6,
		/** For yarn on the move: how much of it, from 0 to 1, comes before a place along its points. */
		part?: (point: number) => number
	) => {
		const path = new CatmullRomCurve3(points, closed, 'centripetal');
		const parts: BufferGeometry[] = [new TubeGeometry(path, along, THICK, 8, closed)];
		const last = points.length - 1;
		// The points keep their places from moment to moment, so each bit of yarn keeps its color.
		if (part) tint(parts[0], (u) => part(path.getUtoTmapping(u, 0) * last));
		if (!closed)
			for (const [end, i] of [
				[points[0], 0],
				[points[last], last]
			] as const) {
				const ball = new SphereGeometry(THICK, 10, 8).translate(end.x, end.y, end.z);
				parts.push(part ? tint(ball, () => part(i)) : ball);
			}
		return mergeGeometries(parts)!;
	};
	const plain = new Color(PLAIN_YARN);
	const warmth = WARMTH.map((hex) => new Color(hex));
	const heat = (part: number) => {
		const at = Math.min(0.9999, Math.max(0, part)) * (warmth.length - 1);
		return warmth[Math.floor(at)].clone().lerp(warmth[Math.ceil(at)], at % 1);
	};
	/** Colors each corner of a tube by how far along the yarn it is, from 0 to 1. */
	const tint = (shape: BufferGeometry, part: (along: number) => number) => {
		const along = shape.getAttribute('uv');
		let [last, color] = [-1, plain];
		const colors: number[] = [];
		for (let i = 0; i < along.count; i++) {
			const u = along.getX(i);
			// Corners come in rings, all as far along as each other.
			if (thread && u !== last) color = heat(part(u));
			last = u;
			colors.push(color.r, color.g, color.b);
		}
		shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
		return shape;
	};
	const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
	/** The two strands along the top of a stitch, as a closed link. */
	const link = (x: number, y: number) =>
		tube([v(x + 0.52, y, 0), v(x, y, 0.17), v(x - 0.52, y, 0), v(x, y, -0.17)], true, 28);
	/** The upright part of a tall stitch, leaning out of line halfway up by `out`. */
	const upright = (x: number, top: number, foot: number, out: number) =>
		[-1, 1].map((s) =>
			tube([
				v(x + s * 0.07, foot, 0.02),
				v(x + s * 0.15, foot + (top - foot) * 0.3, 0.1 + out * 0.8),
				v(x + s * 0.15, foot + (top - foot) * 0.6, 0.1 + out),
				v(x + s * 0.36, top - 0.1, 0.06)
			])
		);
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
	const { moments, height, on, post } = stitch;
	const around: BufferGeometry[] = [];
	if (post) {
		// The hook goes past one post on its far side and the rest on their near side, so they spread apart.
		const out = post === 'front' ? 1 : -1;
		for (let x = -3; x <= 2; x++)
			around.push(link(x, 0), ...upright(x, 0, -2, x ? -0.38 * out : 0.42 * out));
		for (const x of [1, 2]) around.push(link(x, height), ...legs(x, height, 0));
	} else if (on === 'rows') {
		for (let x = -3; x <= 2; x++)
			for (const y of [0, -1]) around.push(link(x, y), ...legs(x, y, y - 1));
		for (const x of [1, 2]) around.push(link(x, height), ...legs(x, height, 0));
	} else if (on === 'chain') for (const x of [1, 2, 3]) around.push(link(x, 0));
	const fabric = around.length ? new Mesh(mergeGeometries(around)!, done) : undefined;
	const strand = new Mesh<BufferGeometry>(undefined, yarn);
	const ring = new Mesh<BufferGeometry>(undefined, yarn);
	/** Points at the end that always lead to the ball, and so are always the newest yarn. */
	const LOOSE = 5;
	const hook = new Object3D();
	// Pointing the way it's going, with the throat turned to the front and up, where the yarn comes over.
	const turned = (aim: Point) => {
		const handle = new Vector3(...aim).negate();
		const throat = v(aim[2], 0.6, -aim[0]);
		throat.addScaledVector(handle, -throat.dot(handle)).normalize();
		return new Quaternion().setFromRotationMatrix(
			new Matrix4().makeBasis(throat, handle, throat.clone().cross(handle))
		);
	};
	const hooked = hookShape();
	/** From the end of the hook to its throat. */
	const HEAD = 0.55;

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
			Math.max(260, a.yarn.length * 4),
			(point) => point / (a.yarn.length - LOOSE)
		);
		hook.position.copy(between(a.tip, b.tip, t));
		hook.quaternion.slerpQuaternions(turned(a.aim ?? AIM), turned(b.aim ?? AIM), t);
		if (a.ring !== undefined) {
			const r = a.ring + ((b.ring ?? a.ring) - a.ring) * t;
			ring.geometry.dispose();
			ring.geometry = tube(
				Array.from({ length: 12 }, (_, n) => {
					const turn = (n / 12) * Math.PI * 2;
					return v(Math.sin(turn) * r, Math.cos(turn) * r - r, 0);
				}),
				true,
				72,
				() => 0
			);
		}
		invalidate();
	});

	const lamp = new DirectionalLight('#ffffff', 1.1);
	const camera = new PerspectiveCamera(30, 1, 0.1, 100);
	const middle = v(-0.1, on === 'ring' ? 0.15 : height * 0.5 + (post ? -0.1 : 0.4), 0);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
	controls.enablePan = false;
	controls.target.copy(middle);
	controls.minDistance = 3;
	controls.maxDistance = 24;
	controls.addEventListener('start', () => takeOver());
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let placed = false;
	// Only drawn again when something moved, which is easy on a slow device and on the battery.
	useTask(
		(dt) => {
			let moved = false;
			const { width, height: h } = size.current;
			if (h && camera.aspect !== width / h) {
				camera.aspect = width / h;
				camera.updateProjectionMatrix();
				moved = true;
			}
			if (follow) {
				// Far enough back to fit the stitch whichever way round the space is.
				const tall = Math.max(
					on === 'ring' ? 5.6 : height + (post ? 3.4 : 2.5),
					2.9,
					3.4 / camera.aspect
				);
				const want = v(0.12, 0.42, 1)
					.setLength(tall / 2 / Math.tan((camera.fov * Math.PI) / 360))
					.add(middle);
				camera.position.lerp(want, still || !placed ? 1 : 1 - Math.exp(-dt * 4));
				placed = true;
			}
			lamp.position.copy(camera.position);
			if (controls.update()) moved = true;
			if (moved) invalidate();
		},
		{ autoInvalidate: false }
	);

	$effect(() => () => {
		controls.dispose();
		for (const m of [strand, ring, fabric]) m?.geometry.dispose();
		hooked.dispose();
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
<T is={hook}>
	<T.Mesh position.y={HEAD}>
		<T is={hooked} />
		<T.MeshStandardMaterial color="#1f3fd6" roughness={0.3} metalness={0.2} />
	</T.Mesh>
</T>
