/** The stuffing inside a part, up to whichever round it has reached. */
import { IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';
import type { Shape } from '#lib/core/crochet/shape.ts';

/** How far apart the tufts are, in stitch widths. */
const GAP = 1.15;
const MOST = 700;

export interface Fluff {
	mesh: InstancedMesh;
	/** Fills it as far as this row, counted from 0, or empties it below 0. */
	upTo: (row: number) => void;
	dispose: () => void;
}

/** Undefined for flat pieces, which don't hold any. */
export function fluffIn({ stitches, rowStart, round }: Shape): Fluff | undefined {
	if (!round) return undefined;
	const tufts: { row: number; at: [number, number, number] }[] = [];
	let high = Infinity;
	rowStart.forEach((start, row) => {
		const ring = stitches.slice(start, rowStart[row + 1]).map((s) => s.top);
		if (!ring.length) return;
		const mid = [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
		// Flat rounds lie inside each other, so only the ones further down add a layer.
		if (high - mid[1] < GAP * 0.75) return;
		high = mid[1];
		const wide = ring.reduce((sum, p) => sum + Math.hypot(p[0] - mid[0], p[2] - mid[2]), 0);
		const reach = wide / ring.length;
		for (let r = reach - 0.95; r > -GAP / 2; r -= GAP) {
			const out = Math.max(r, 0);
			const n = Math.max(1, Math.floor((2 * Math.PI * out) / GAP));
			for (let i = 0; i < n; i++) {
				const p = ring[Math.floor(((i + (row % 2) / 2) / n) * ring.length) % ring.length];
				const by = out / (reach || 1);
				tufts.push({
					row,
					at: [mid[0] + (p[0] - mid[0]) * by, mid[1], mid[2] + (p[2] - mid[2]) * by]
				});
			}
		}
	});
	if (!tufts.length) return undefined;
	const thin = Math.ceil(tufts.length / MOST);
	const kept = tufts.filter((_, i) => i % thin === 0);
	const shape = new IcosahedronGeometry(1, 1);
	const material = new MeshStandardMaterial({ color: '#fff8ec', roughness: 1 });
	const mesh = new InstancedMesh(shape, material, kept.length);
	mesh.frustumCulled = false;
	const place = new Matrix4();
	kept.forEach(({ at }, i) => {
		// Uneven, but the same each time.
		const size = (0.72 + 0.16 * Math.sin(i * 12.9)) * Math.cbrt(thin);
		place.makeScale(size, size * 0.9, size);
		place.setPosition(at[0], at[1] + 0.12 * Math.sin(i * 7.7), at[2]);
		mesh.setMatrixAt(i, place);
	});
	return {
		mesh,
		upTo: (row) => (mesh.count = kept.filter((t) => t.row <= row).length),
		dispose() {
			shape.dispose();
			material.dispose();
			mesh.dispose();
		}
	};
}
