/** Draws the strand: a tube of twisted yarn, in the yarn's own colors or warming from the first yarn to the newest. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DataTexture,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	SRGBColorSpace,
	Vector3
} from 'three';
import { THICK, type Strand } from '#lib/core/crochet/strand.ts';

/** From the first yarn to the newest, dark to light so it reads without telling colors apart. */
export const WARMTH = ['#2a1a8a', '#8a1fa8', '#d9365f', '#f98a2b', '#ffe45c'] as const;
/** Colors in each line of the table that holds one for every stitch. */
const ACROSS = 1024;
/** The furthest apart two rings can be, in stitch widths, so yarn still grows smoothly. */
const LONGEST = 0.5;

export interface YarnMesh {
	mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
	/** The color of one stitch. Nothing changes on screen until `inked`. */
	ink: (stitch: number, color: Color) => void;
	inked: () => void;
	/** Shows the yarn up to this far along its points. */
	upTo: (point: number) => void;
	warm: (on: boolean) => void;
	dispose: () => void;
}

/**
 * Leaves out rings where the yarn runs nearly straight, which can't be told apart on screen and
 * are most of what a phone has to draw. `bend` is how far it can turn, in radians, between two.
 * The lists are shortened where they are. Returns how many rings are left.
 */
function straighter(
	line: number[],
	info: number[],
	starts: Set<number>,
	ringOf: Uint32Array,
	ends: readonly number[],
	bend: number
): number {
	const all = info.length / 2;
	const kept = new Uint32Array(all);
	const way = (r: number, to: Vector3) =>
		to
			.set(
				line[3 * r + 3] - line[3 * r],
				line[3 * r + 4] - line[3 * r + 1],
				line[3 * r + 5] - line[3 * r + 2]
			)
			.normalize();
	const from = new Vector3();
	const now = new Vector3();
	const least = Math.cos(bend);
	const begins = new Set<number>();
	/** Where the yarn stops after each stitch, so it still reaches the hook. */
	const stops = new Set(ends.map((i) => ringOf[Math.min(i, ringOf.length - 1)]));
	let count = 0;
	/** How far along the yarn the last ring kept is. */
	let since = 0;
	for (let r = 0; r < all; r++) {
		const first = starts.has(r);
		const last = r === all - 1 || starts.has(r + 1);
		if (!last) way(r, now);
		// Looks one ahead, so a bend gets its ring before it rather than after.
		const keep =
			first ||
			last ||
			stops.has(r) ||
			// Both sides of a change of stitch, so a change of color stays where it was.
			info[2 * r + 1] !== info[2 * r - 1] ||
			info[2 * r + 1] !== info[2 * r + 3] ||
			info[2 * r + 2] - since > LONGEST ||
			from.dot(now) < least;
		if (keep) {
			if (first) begins.add(count);
			// Shifted down over the ones left out, which have been read by now.
			for (let k = 0; k < 3; k++) line[3 * count + k] = line[3 * r + k];
			info[2 * count] = since = info[2 * r];
			info[2 * count + 1] = info[2 * r + 1];
			from.copy(now);
			count++;
		}
		kept[r] = count - 1;
	}
	for (let i = 0; i < ringOf.length; i++) ringOf[i] = kept[Math.min(ringOf[i], all - 1)];
	starts.clear();
	for (const r of begins) starts.add(r);
	return count;
}

/** `fine` is how smooth the tube is: 2 up close, 1 for a big piece, 0 for a whole toy. */
export function yarnMesh(
	strand: Strand,
	stitches: number,
	fine: 0 | 1 | 2,
	place?: Matrix4
): YarnMesh {
	const { points, stitch, along, breaks, ends } = strand;
	const sides = [5, 7, 8][fine];
	const cuts = new Set(breaks);
	const line: number[] = [];
	const info: number[] = [];
	const starts = new Set<number>();
	/** The first ring drawn for each of the strand's points. */
	const ringOf = new Uint32Array(along.length);
	const split = fine === 2 ? 3 : 1;
	const skip = fine === 0 ? 2 : 1;
	const v = (i: number, k: number) => points[3 * i + k];
	const n = along.length;
	for (let i = 0; i < n; i++) {
		ringOf[i] = info.length / 2;
		const first = i === 0 || cuts.has(i);
		const last = i === n - 1 || cuts.has(i + 1);
		if (first) starts.add(info.length / 2);
		if (skip > 1 && i % skip && !first && !last) continue;
		line.push(v(i, 0), v(i, 1), v(i, 2));
		info.push(along[i], stitch[i]);
		// Rounds off the bends, passing through the same points.
		for (let c = 1; c < split && !last; c++) {
			const t = c / split;
			const a = first ? i : i - 1;
			const d = i + 2 >= n || cuts.has(i + 2) ? i + 1 : i + 2;
			for (let k = 0; k < 3; k++) {
				const [w, x, y, z] = [v(a, k), v(i, k), v(i + 1, k), v(d, k)];
				line.push(
					x + 0.5 * t * (y - w + t * (2 * w - 5 * x + 4 * y - z + t * (3 * (x - y) + z - w)))
				);
			}
			info.push(along[i] + (along[i + 1] - along[i]) * t, stitch[i]);
		}
	}

	const rings = straighter(line, info, starts, ringOf, ends, [0.6, 0.45, 0.35][fine]);
	const round = sides + 1;
	const position = new Float32Array(rings * round * 3);
	const normal = new Int8Array(rings * round * 4);
	const yarn = new Float32Array(rings * round * 3);
	const index = new Uint32Array(rings * sides * 6);
	/** How many corners are drawn once each ring is reached. */
	const upTo = new Uint32Array(rings + 1);
	const p = new Vector3();
	const t = new Vector3();
	const side = new Vector3(0.3, 1, 0.2);
	const other = new Vector3();
	const out = new Vector3();
	const at = (r: number) => new Vector3(line[3 * r], line[3 * r + 1], line[3 * r + 2]);
	let corners = 0;
	for (let r = 0; r < rings; r++) {
		const first = starts.has(r);
		const last = r === rings - 1 || starts.has(r + 1);
		t.copy(at(last ? r : r + 1)).sub(at(first ? r : r - 1));
		t.normalize();
		// The same side of the yarn stays the same way round from ring to ring, so it doesn't twist up.
		side.addScaledVector(t, -side.dot(t));
		if (side.lengthSq() < 1e-6) side.set(t.y, t.z, -t.x).addScaledVector(t, -side.dot(t));
		side.normalize();
		other.crossVectors(t, side);
		p.copy(at(r));
		for (let k = 0; k <= sides; k++) {
			const a = (k / sides) * 2 * Math.PI;
			out.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
			const m = r * round + k;
			position[3 * m] = p.x + out.x * THICK;
			position[3 * m + 1] = p.y + out.y * THICK;
			position[3 * m + 2] = p.z + out.z * THICK;
			normal[4 * m] = out.x * 127;
			normal[4 * m + 1] = out.y * 127;
			normal[4 * m + 2] = out.z * 127;
			yarn[3 * m] = info[2 * r];
			yarn[3 * m + 1] = k / sides;
			yarn[3 * m + 2] = info[2 * r + 1];
		}
		if (!first)
			for (let k = 0; k < sides; k++) {
				const a = (r - 1) * round + k;
				const b = r * round + k;
				index.set([a, a + 1, b, a + 1, b + 1, b], corners);
				corners += 6;
			}
		upTo[r + 1] = corners;
	}
	const shape = new BufferGeometry();
	shape.setAttribute('position', new BufferAttribute(position, 3));
	shape.setAttribute('normal', new BufferAttribute(normal, 4, true));
	shape.setAttribute('yarn', new BufferAttribute(yarn, 3));
	shape.setIndex(new BufferAttribute(index, 1));
	if (place) shape.applyMatrix4(place);

	const high = Math.ceil(Math.max(stitches, 1) / ACROSS);
	const table = new Uint8Array(ACROSS * high * 4).fill(255);
	const inks = new DataTexture(table, ACROSS, high);
	inks.colorSpace = SRGBColorSpace;
	inks.needsUpdate = true;
	const uniforms = {
		inks: { value: inks },
		warm: { value: 0 },
		/** Where the yarn has got to, and how much of its warmth goes to the newest part. */
		tip: { value: along[n - 1] || 1 },
		newest: { value: 0 },
		warmth: { value: WARMTH.map((hex) => new Color(hex)) }
	};
	const material = new MeshStandardMaterial({ roughness: 0.9 });
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				'#include <common>\nattribute vec3 yarn;\nvarying vec2 vYarn;\nflat varying float vStitch;'
			)
			.replace(
				'#include <begin_vertex>',
				'#include <begin_vertex>\nvYarn = yarn.xy;\nvStitch = yarn.z;'
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
uniform sampler2D inks;
uniform float warm, tip, newest;
uniform vec3 warmth[${WARMTH.length}];
varying vec2 vYarn;
flat varying float vStitch;`
			)
			.replace(
				'#include <color_fragment>',
				`int who = int(vStitch + 0.5);
vec3 ink = texelFetch(inks, ivec2(who % ${ACROSS}, who / ${ACROSS}), 0).rgb;
float part = clamp(vYarn.x / tip, 0.0, 1.0);
// While it's being made, the last few stitches get a good share of the colors, so one loop shows.
float recent = 1.0 - log(1.0 + (tip - min(vYarn.x, tip)) / 6.0) / log(1.0 + tip / 6.0);
float heat = mix(part, recent, newest) * ${(WARMTH.length - 1).toFixed(1)};
int low = int(min(heat, ${(WARMTH.length - 2).toFixed(1)}));
ink = mix(ink, mix(warmth[low], warmth[low + 1], heat - float(low)), warm);
// Plies wound round each other, fading out before they're too small to see.
float ply = vYarn.y * 3.0 + vYarn.x * 2.2;
float groove = 1.0 - pow(abs(sin(ply * PI)), 0.6);
float clear = 1.0 - smoothstep(0.25, 0.7, fwidth(vYarn.x) * 2.2 + fwidth(vYarn.y) * 1.0);
diffuseColor.rgb *= ink * (1.0 - 0.38 * groove * clear);`
			);
	};
	const mesh = new Mesh(shape, material);
	mesh.frustumCulled = false;
	const full = ends.at(-1)!;
	const rgb = { r: 0, g: 0, b: 0 };
	return {
		mesh,
		ink(i, color) {
			color.getRGB(rgb, SRGBColorSpace);
			table[4 * i] = Math.round(rgb.r * 255);
			table[4 * i + 1] = Math.round(rgb.g * 255);
			table[4 * i + 2] = Math.round(rgb.b * 255);
		},
		inked: () => (inks.needsUpdate = true),
		upTo(point) {
			const i = Math.max(0, Math.min(n - 1, Math.round(point)));
			shape.setDrawRange(0, upTo[Math.min(ringOf[i] + 1, rings)]);
			uniforms.tip.value = along[i] || 1;
			// Finished, it's an even spread from one end of the yarn to the other.
			uniforms.newest.value = point >= full ? 0 : 1;
		},
		warm: (on) => (uniforms.warm.value = on ? 1 : 0),
		dispose() {
			shape.dispose();
			material.dispose();
			inks.dispose();
		}
	};
}
