/** The parts coming together, a finishing step at a time. It only draws while something moves. */
import { PerspectiveCamera, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { JoinPlan } from '#lib/core/crochet/join.ts';
import { buildFinished, frame, type Words } from '../finished/draw.ts';

/** Room around the piece, as a share of the view. */
const ROOM = 0.84;
/** On a short stage it's drawn this share lower, clear of the button along the top. */
const LOWER = 0.09;
/** Seconds to look at the parts apart, and for them to come together. */
const WAIT = 0.6;
const COME = 1.6;

export interface Joining {
	/** Shows one step, from the parts apart, or already together. */
	show: (step: number, play: boolean) => void;
	paint: (colors: Words['colors']) => void;
	stop: () => void;
}

/** Throws where the device can't draw in 3D. */
export function joinScene(
	canvas: HTMLCanvasElement,
	words: Words,
	plan: JoinPlan,
	/** Parts the pattern says to stuff, which are full when they arrive. */
	full: ReadonlySet<number>
): Joining {
	const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
	const built = buildFinished(words, { parts: plan.puts, beads: plan.beads });
	const camera = new PerspectiveCamera(24, 1, 1, 2000);
	const controls = new OrbitControls(camera, canvas);
	controls.enablePan = false;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let step = plan.steps[0];
	/** Seconds into the step, and when it ends. */
	let time = 0;
	const end = WAIT + COME;
	let going = 0;
	let last = 0;
	let sized = false;
	/** The view it's moving to, until someone turns it themselves. */
	let aim: { at: Vector3; middle: Vector3 } | undefined;
	/** The closer view, once everything has arrived. */
	let settled: typeof aim;
	/** How far each part that arrives starts from its place. */
	let starts = new Map<number, Vector3>();

	const draw = () => {
		if (!built || !sized) return;
		built.lamp.position.copy(camera.position);
		renderer.render(built.scene, camera);
	};
	const set = () => {
		if (!built) return;
		const t = Math.max(0, Math.min(1, (time - WAIT) / COME));
		const apart = 1 - t * t * (3 - 2 * t);
		for (const [part, from] of starts)
			built.pieces[part]?.group.position.copy(from).multiplyScalar(apart);
		const now = plan.steps.indexOf(step);
		built.beads.forEach((bead, i) => {
			const { step: on, part } = plan.beads[i];
			bead.visible =
				(on < now || (on === now && time >= end)) &&
				(part === undefined || step.shown.includes(part));
			// Eyes come along with the part they're on.
			if (part === undefined) return;
			bead.userData.home ??= bead.position.clone();
			bead.position.copy(bead.userData.home as Vector3);
			const from = starts.get(part);
			if (from) bead.position.addScaledVector(from, apart);
		});
	};
	const tick = (at: number) => {
		const dt = Math.min(0.05, (at - last) / 1000);
		last = at;
		time = Math.min(end, time + dt);
		set();
		if (time >= end && aim) aim = settled;
		let near = true;
		if (aim) {
			const ease = 1 - Math.exp(-dt * 6);
			camera.position.lerp(aim.at, ease);
			controls.target.lerp(aim.middle, ease);
			near = camera.position.distanceTo(aim.at) < 0.05;
			controls.update();
		}
		draw();
		going = time < end || !near ? requestAnimationFrame(tick) : 0;
	};
	const start = () => {
		if (going) return;
		last = performance.now();
		going = requestAnimationFrame(tick);
	};

	const size = new ResizeObserver(() => {
		const { clientWidth: width, clientHeight: height } = canvas;
		if (!width || !height) return;
		camera.aspect = width / height;
		const short = height < 420;
		if (short) camera.setViewOffset(width, height, 0, -height * LOWER, width, height);
		else camera.clearViewOffset();
		const slope =
			Math.tan((24 * Math.PI) / 360) /
			(ROOM - (short ? 2 * LOWER : 0)) /
			Math.min(1, camera.aspect);
		camera.fov = (Math.atan(slope) * 360) / Math.PI;
		camera.updateProjectionMatrix();
		renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		renderer.setSize(width, height, false);
		sized = true;
		draw();
	});
	const mine = () => (aim = undefined);
	controls.addEventListener('start', mine);
	// Everything that changes in one go is drawn once, on the next frame.
	controls.addEventListener('change', start);
	size.observe(canvas);

	return {
		show(to, play) {
			if (!built) return;
			const first = !aim && time === 0;
			step = plan.steps[to];
			const arriving = new Set(step.moves.map((m) => m.part));
			const stuffed = new Set(plan.steps.slice(0, to + 1).flatMap((s) => s.stuffs));
			starts = new Map();
			const seen: Vector3[] = [];
			const way = new Vector3();
			built.pieces.forEach((piece, i) => {
				if (!piece) return;
				piece.group.visible = step.shown.includes(i);
				piece.group.position.set(0, 0, 0);
				piece.mark(arriving.has(i) && step.moves.some((m) => m.part === i && m.edge));
				piece.stuff(piece.group.visible && (full.has(i) || stuffed.has(i)));
				if (piece.group.visible) seen.push(...piece.points);
			});
			const here = [...seen];
			const big = Math.max(
				...built.pieces.map((p, i) => (p && arriving.has(i) ? p.points.length : 0))
			);
			for (const { part, from } of step.moves) {
				const piece = built.pieces[part];
				if (!piece) continue;
				const off = new Vector3(...from).multiplyScalar(6 + Math.sqrt(big) * 0.4);
				starts.set(part, off);
				way.add(off);
				seen.push(...piece.points.map((p) => p.clone().add(off)));
			}
			way.normalize();
			// From behind or below when that's where the sewing is.
			const from = new Vector3(0.45, way.y < -0.7 ? 0.05 : 0.32, way.z < -0.5 ? -1 : 1);
			const view = (points: Vector3[]) => {
				const eye = new PerspectiveCamera(24, 1, 1, 2000);
				const middle = frame(eye, points, from.clone().normalize());
				return { at: eye.position, middle };
			};
			const wide = view(seen);
			settled = view(here);
			time = play && !still ? 0 : end;
			aim = time ? settled : wide;
			const away = wide.at.distanceTo(wide.middle);
			controls.minDistance = away * 0.3;
			controls.maxDistance = away * 2;
			set();
			if (first || still) {
				camera.position.copy(aim.at);
				controls.target.copy(aim.middle);
				controls.update();
			}
			start();
		},
		paint(colors) {
			built?.paint(colors);
			start();
		},
		stop() {
			cancelAnimationFrame(going);
			size.disconnect();
			controls.dispose();
			built?.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		}
	};
}
