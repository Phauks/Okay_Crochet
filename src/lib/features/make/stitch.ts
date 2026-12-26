/** One stitch in 3D: a V of yarn, and where each one goes. */
import {
	CatmullRomCurve3,
	Matrix4,
	Quaternion,
	SphereGeometry,
	TubeGeometry,
	Vector3,
	type BufferGeometry
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Placed } from '#lib/core/crochet/shape.ts';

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
export const stitchShape = (): BufferGeometry => mergeGeometries([...strand(-1), ...strand(1)])!;

export function poseOf(s: Placed): Matrix4 {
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
}
