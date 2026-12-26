/** Draws a picture of the whole finished piece, on the device. */
import {
	Color,
	DirectionalLight,
	Euler,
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
import { yarnColour } from '#lib/core/crochet/yarn.ts';
import type { SavedPattern } from '#lib/core/library/saved.ts';
import { readPattern } from '../library/read-pattern.ts';
import { poseOf, stitchShape } from '../make/stitch.ts';

/** More than this takes a phone too long, so only the first parts are drawn. */
const MOST_STITCHES = 6000;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** The finished piece as a picture, or undefined when there's nothing to draw. */
export async function drawFinished(
	words: Pick<SavedPattern, 'text' | 'terms'>,
	{ parts: puts, beads = [], from = [0.3, 0.45, 1] }: Finished = {},
	size = 480
): Promise<Blob | undefined> {
	const { pattern, worked } = readPattern(words);
	const scene = new Scene();
	const vee = stitchShape();
	const blob = new SphereGeometry(1, 10, 8);
	const material = new MeshStandardMaterial({ roughness: 0.85 });
	const points: Vector3[] = [];
	let drawn = 0;
	/** Without a plan for sewing them, parts stand side by side. */
	let edge = 0;

	worked.forEach(({ rows }, i) => {
		const count = rows.reduce((n, r) => n + r.made.length, 0);
		const put = puts?.[i];
		if (!count || (drawn && drawn + count > MOST_STITCHES)) return;
		drawn += count;
		const shape = layOut(rows);
		const reach = Math.max(...shape.stitches.map((s) => Math.abs(s.top[0]))) + 0.7;
		const at = put?.at ?? (puts ? [0, 0, 0] : [edge + reach, 0, 0]);
		edge += reach * 2 + 1;
		const place = new Matrix4().compose(
			new Vector3(...at),
			new Quaternion().setFromEuler(
				new Euler(...((put?.turn ?? [0, 0, 0]).map(rad) as [number, number, number]), 'YXZ')
			),
			new Vector3(...(put?.squash ?? [1, 1, 1]))
		);
		const mesh = new InstancedMesh(vee, material, count);
		mesh.frustumCulled = false;
		const colour = new Color(yarnColour(pattern.parts[i].lines.find((l) => l.yarn)?.yarn?.colour));
		// A darker layer just inside, so there's yarn to see between the stitches rather than daylight.
		const lining = new InstancedMesh(blob, material, count);
		lining.frustumCulled = false;
		const shade = colour.clone().multiplyScalar(0.72);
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
						// Open stitches such as chains keep their gaps.
						new Vector3(1, 1, 0.12).multiplyScalar(
							s.made.stitch === 'ch' ? 0 : Math.max(0.75, tall * 0.62)
						)
					)
				)
			);
			lining.setColorAt(k, shade);
			mesh.setMatrixAt(k, place.clone().multiply(poseOf(s)));
			mesh.setColorAt(k, colour);
			points.push(new Vector3(...s.top).applyMatrix4(place));
		});
		scene.add(mesh, lining);
	});
	if (!drawn) return undefined;
	const ball = new SphereGeometry(1, 24, 16);
	for (const { at, size: r, colour } of beads) {
		const bead = new Mesh(ball, new MeshStandardMaterial({ color: colour, roughness: 0.25 }));
		bead.position.set(...at);
		bead.scale.setScalar(r);
		scene.add(bead);
		points.push(bead.position.clone().multiplyScalar(1 + r / Math.max(bead.position.length(), 1)));
	}

	const camera = new PerspectiveCamera(24, 1, 1, 2000);
	frame(camera, points, new Vector3(...from).normalize());
	const lamp = new DirectionalLight('#ffffff', 1.1);
	lamp.position.copy(camera.position);
	const sun = new DirectionalLight('#ffffff', 1.8);
	sun.position.set(6, 14, 9);
	scene.add(lamp, sun, new HemisphereLight('#ffffff', '#c98a94', 1.7));

	const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
	try {
		renderer.setSize(size, size, false);
		renderer.render(scene, camera);
		return await new Promise<Blob | undefined>((done) =>
			renderer.domElement.toBlob((b) => done(b ?? undefined), 'image/webp', 0.82)
		);
	} finally {
		vee.dispose();
		blob.dispose();
		ball.dispose();
		material.dispose();
		renderer.dispose();
		renderer.forceContextLoss();
	}
}

/** Backs the camera off until every point is in view, and centres what it sees. */
function frame(camera: PerspectiveCamera, points: readonly Vector3[], from: Vector3) {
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
}
