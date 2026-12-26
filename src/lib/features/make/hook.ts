/**
 * A crochet hook, drawn in code so there's no model to load. The throat is at the origin and opens
 * towards +x, the handle runs up +y, and lengths are in stitch widths.
 */
import { BufferAttribute, BufferGeometry } from 'three';

const SHAFT = 0.25;
const AROUND = 28;

/** Up the hook: how thick it is, how far out it's cut on the throat side, and how flat it's pressed. */
const PROFILE: [up: number, thick: number, cut: number, flat: number][] = [
	[-0.74, 0.0, 1, 1],
	[-0.735, 0.06, 1, 1],
	[-0.71, 0.115, 1, 1],
	[-0.66, 0.165, 1, 1],
	[-0.58, 0.21, 1, 1],
	[-0.48, 0.24, 1, 1],
	[-0.38, SHAFT, 1, 1],
	// The lip leans back over the throat, which is what holds the yarn.
	[-0.31, SHAFT, 0.98, 1],
	[-0.27, SHAFT, 0.86, 1],
	[-0.25, SHAFT, 0.62, 1],
	[-0.24, SHAFT, 0.3, 1],
	[-0.21, SHAFT, 0.02, 1],
	[-0.15, SHAFT, -0.12, 1],
	[-0.05, SHAFT, -0.14, 1],
	[0.08, SHAFT, -0.08, 1],
	[0.25, SHAFT, 0.12, 1],
	[0.5, SHAFT, 0.5, 1],
	[0.72, SHAFT, 0.85, 1],
	[0.9, SHAFT, 1, 1],
	[3.2, SHAFT, 1, 1],
	// The thumb rest: pressed flat, and wider for it.
	[3.45, 0.27, 1, 0.8],
	[3.7, 0.33, 1, 0.5],
	[4.6, 0.33, 1, 0.5],
	[4.85, 0.28, 1, 0.8],
	[5.1, SHAFT, 1, 1],
	[9.8, SHAFT, 1, 1],
	[9.95, 0.22, 1, 1],
	[10.05, 0.13, 1, 1],
	[10.08, 0, 1, 1]
];

export function hookShape(): BufferGeometry {
	const spots: number[] = [];
	const faces: number[] = [];
	PROFILE.forEach(([up, thick, cut, flat], r) => {
		for (let k = 0; k < AROUND; k++) {
			const a = (k / AROUND) * 2 * Math.PI;
			const x = Math.min(Math.cos(a) * thick * flat, cut * SHAFT * 1.001);
			// Leaning the lip back needs its outer edge further up than its inner one.
			const lean = up > -0.3 && up < -0.1 ? Math.max(0, Math.cos(a)) * 0.06 : 0;
			spots.push(x, up + lean, Math.sin(a) * thick);
			if (!r) continue;
			const b = (r - 1) * AROUND + k;
			const c = (r - 1) * AROUND + ((k + 1) % AROUND);
			faces.push(b, b + AROUND, c, c, b + AROUND, c + AROUND);
		}
	});
	const shape = new BufferGeometry();
	shape.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
	shape.setIndex(faces);
	shape.computeVertexNormals();
	return shape;
}
