/** Builds the whole finished piece in 3D, and draws pictures of it, on the device. */
import {
	Color,
	DirectionalLight,
	Euler,
	Group,
	HemisphereLight,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	PerspectiveCamera,
	Quaternion,
	Scene,
	SphereGeometry,
	Vector3,
	WebGLRenderer
} from 'three';
import type { Finished } from '#lib/core/crochet/catalogue/finished.ts';
import { layOut } from '#lib/core/crochet/shape.ts';
import { strandOf } from '#lib/core/crochet/strand.ts';
import type { SavedPattern } from '#lib/core/library/saved.ts';
import { printedYarns, rowColors } from '../colors/my-colors.ts';
import { readPattern } from '../library/read-pattern.ts';
import { fluffIn, type Fluff } from '../make/fluff.ts';
import { yarnMesh } from '../make/yarn-mesh.ts';

/** More than this takes a phone too long, so only the first parts are drawn. */
const MOST_STITCHES = 6000;
/** How far the middle of a bead stands out from the middle of the yarn under it. */
const PROUD = 0.45;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

export type Words = Pick<SavedPattern, 'text' | 'terms' | 'size' | 'options' | 'colors'>;
export interface Built {
	scene: Scene;
	camera: PerspectiveCamera;
	/** What the camera turns about: straight ahead, halfway into the piece. */
	middle: Vector3;
	/** The light that goes wherever the camera does. */
	lamp: DirectionalLight;
	/** Draws the yarn in other colors, without building it again. */
	paint: (colors: Words['colors']) => void;
	/** Each part, where it goes, by its place in the pattern. Undefined for any that aren't drawn. */
	pieces: (Drawn | undefined)[];
	/** The eyes and buttons, in the order the plan has them. */
	beads: Mesh[];
	dispose: () => void;
}
export interface Drawn {
	group: Group;
	/** Every stitch, where it ends up. */
	points: Vector3[];
	/** Colors its last round, where it's sewn on, or puts it back. */
	mark: (on: boolean) => void;
	/** Fills it, when it's one that holds stuffing. */
	stuff: (on: boolean) => void;
}
/** The edge being sewn, in a color the yarn isn't. */
const EDGE = '#1f3fd6';
const EDGE_ON_BLUE = '#ffd23e';

/** The finished piece as a picture, or undefined when there's nothing to draw. */
export async function drawFinished(
	words: Words,
	finished: Finished = {},
	size = 480
): Promise<Blob | undefined> {
	const built = buildFinished(words, finished);
	if (!built) return undefined;
	let renderer: WebGLRenderer | undefined;
	try {
		renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
		const { domElement } = renderer;
		renderer.setSize(size, size, false);
		renderer.render(built.scene, built.camera);
		return await new Promise<Blob | undefined>((done) =>
			domElement.toBlob((b) => done(b ?? undefined), 'image/webp', 0.82)
		);
	} finally {
		built.dispose();
		renderer?.dispose();
		renderer?.forceContextLoss();
	}
}

/** The finished piece and a camera with all of it in view, or undefined when there's nothing to see. */
export function buildFinished(
	words: Words,
	{ parts: puts, beads = [], from = [0.3, 0.45, 1] }: Finished = {},
	/** One part on its own, by its place in the pattern, rather than all of them put together. */
	only?: number
): Built | undefined {
	const read = readPattern(words);
	const { worked } = read;
	const printed = printedYarns(read);
	const painted: ((colors: Words['colors']) => void)[] = [];
	const scene = new Scene();
	const blob = new SphereGeometry(1, 10, 8);
	const material = new MeshStandardMaterial({ roughness: 0.85 });
	const points: Vector3[] = [];
	/** Which way is away from the fabric at each of those points. */
	const outs: Vector3[] = [];
	const extras: { dispose: () => void }[] = [blob, material];
	const pieces: Built['pieces'] = worked.map(() => undefined);
	const hung: Mesh[] = [];
	let drawn = 0;
	const big = worked.reduce((n, w) => n + w.rows.reduce((k, r) => k + r.made.length, 0), 0) > 1200;
	/** Without a plan for sewing them, parts stand side by side. */
	let edge = 0;

	worked.forEach(({ rows }, i) => {
		const count = rows.reduce((n, r) => n + r.made.length, 0);
		const put = only === undefined ? puts?.[i] : {};
		if (only !== undefined && only !== i) return;
		if (!count || (drawn && drawn + count > MOST_STITCHES)) return;
		drawn += count;
		const shape = layOut(rows);
		const reach = Math.max(...shape.stitches.map((s) => Math.abs(s.top[0]))) + 0.7;
		const at = put?.at ?? (puts || put ? [0, 0, 0] : [edge + reach, 0, 0]);
		edge += reach * 2 + 1;
		const place = new Matrix4().compose(
			new Vector3(...at),
			new Quaternion().setFromEuler(
				new Euler(...((put?.turn ?? [0, 0, 0]).map(rad) as [number, number, number]), 'YXZ')
			),
			new Vector3(...(put?.squash ?? [1, 1, 1]))
		);
		const yarn = yarnMesh(strandOf(shape, big ? 7 : 14), count, big ? 0 : 1, place);
		// A darker layer just inside, so there's yarn to see between the stitches rather than daylight.
		const lining = new InstancedMesh(blob, material, count);
		lining.frustumCulled = false;
		const mine: Vector3[] = [];
		shape.stitches.forEach((s, k) => {
			const out = new Vector3(...s.out);
			const middle = new Vector3(...s.top).add(new Vector3(...s.foot)).multiplyScalar(0.5);
			const tall = Math.hypot(...s.top.map((t, a) => t - s.foot[a]));
			lining.setMatrixAt(
				k,
				place.clone().multiply(
					new Matrix4().compose(
						middle.addScaledVector(out, shape.round ? -0.2 : 0),
						new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), out.normalize()),
						// Chains and other open work keep their gaps.
						new Vector3(1, 1, 0.12).multiplyScalar(
							s.made.stitch === 'ch' || shape.open ? 0 : Math.max(0.75, tall * 0.62)
						)
					)
				)
			);
			mine.push(new Vector3(...s.top).applyMatrix4(place));
			outs.push(new Vector3(...s.out).transformDirection(place));
		});
		points.push(...mine);
		let marked = false;
		let inked = words.colors;
		const ink = (colors: Words['colors']) => {
			inked = colors;
			const inks = rowColors(printed[i], colors, i).map((hex) => new Color(hex));
			const shades = inks.map((ink) => ink.clone().multiplyScalar(0.72));
			shape.stitches.forEach((s, k) => {
				const base = inks[s.row];
				const edge = marked && s.row === rows.length - 1;
				const blue = base.b > base.r * 1.5 && base.b > base.g;
				yarn.ink(k, edge ? new Color(blue ? EDGE_ON_BLUE : EDGE) : base);
				lining.setColorAt(k, shades[s.row]);
			});
			yarn.inked();
			if (lining.instanceColor) lining.instanceColor.needsUpdate = true;
		};
		painted.push(ink);
		const group = new Group();
		group.add(yarn.mesh, lining);
		scene.add(group);
		let fluff: Fluff | undefined;
		pieces[i] = {
			group,
			points: mine,
			mark(on) {
				if (on === marked) return;
				marked = on;
				ink(inked);
			},
			stuff(on) {
				if (on && !fluff) {
					fluff = fluffIn(shape);
					if (!fluff) return;
					// Short of an open edge, so there's room for what's sewn into it.
					if (rows.at(-1)!.made.length > 8) fluff.upTo(rows.length - 4);
					fluff.mesh.applyMatrix4(place);
					group.add(fluff.mesh);
					extras.push(fluff);
				}
				if (fluff) fluff.mesh.visible = on;
			}
		};
		extras.push(yarn, lining);
	});
	const dispose = () => extras.forEach((x) => x.dispose());
	if (!drawn) {
		dispose();
		return undefined;
	}
	const paint: Built['paint'] = (colors) => painted.forEach((p) => p(colors));
	paint(words.colors);
	const ball = new SphereGeometry(1, 24, 16);
	extras.push(ball);
	for (const { at, size: r, colour } of only === undefined ? beads : []) {
		const shiny = new MeshStandardMaterial({ color: colour, roughness: 0.25 });
		extras.push(shiny);
		const bead = new Mesh(ball, shiny);
		bead.position.set(...at);
		// Sewn on top of the yarn rather than sunk into it.
		const near = points.reduce(
			(best, p, i) =>
				p.distanceToSquared(bead.position) < points[best].distanceToSquared(bead.position)
					? i
					: best,
			0
		);
		const high = bead.position.clone().sub(points[near]).dot(outs[near]);
		if (near < outs.length && high < PROUD && high > -r)
			bead.position.addScaledVector(outs[near], PROUD - high);
		bead.scale.setScalar(r);
		scene.add(bead);
		hung.push(bead);
		points.push(bead.position.clone().multiplyScalar(1 + r / Math.max(bead.position.length(), 1)));
	}

	const camera = new PerspectiveCamera(24, 1, 1, 2000);
	const middle = frame(camera, points, new Vector3(...from).normalize());
	const lamp = new DirectionalLight('#ffffff', 1.1);
	lamp.position.copy(camera.position);
	const sun = new DirectionalLight('#ffffff', 1.8);
	sun.position.set(6, 14, 9);
	scene.add(lamp, sun, new HemisphereLight('#ffffff', '#c98a94', 1.7));

	return { scene, camera, middle, lamp, paint, pieces, beads: hung, dispose };
}

/** Backs the camera off until every point is in view, and centres what it sees. Gives the point to turn about. */
export function frame(
	camera: PerspectiveCamera,
	points: readonly Vector3[],
	from: Vector3
): Vector3 {
	const back = new Quaternion();
	camera.position.copy(from);
	camera.lookAt(0, 0, 0);
	back.copy(camera.quaternion).invert();
	const seen = points.map((p) => p.clone().applyQuaternion(back));
	const slope = Math.tan(rad(camera.fov / 2)) * 0.93;
	const bounds = (axis: 'x' | 'y') => {
		// Along each edge of the view, how far back the camera has to be for a point to fit.
		const high = Math.max(...seen.map((p) => p[axis] + 0.6 + p.z * slope));
		const low = Math.min(...seen.map((p) => p[axis] - 0.6 - p.z * slope));
		return { centre: (high + low) / 2, away: (high - low) / 2 / slope };
	};
	const x = bounds('x');
	const y = bounds('y');
	camera.position
		.set(x.centre, y.centre, Math.max(x.away, y.away))
		.applyQuaternion(camera.quaternion);
	camera.updateProjectionMatrix();
	const deep = seen.map((p) => p.z);
	return new Vector3(
		x.centre,
		y.centre,
		(Math.max(...deep) + Math.min(...deep)) / 2
	).applyQuaternion(camera.quaternion);
}
