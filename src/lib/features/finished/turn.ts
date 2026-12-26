/** The finished piece, live: it turns with a drag or the arrow keys, and only draws when it moves. */
import { PerspectiveCamera, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Finished } from '#lib/core/crochet/catalogue/finished.ts';
import { buildFinished, type Built, type Words } from './draw.ts';

/** The still picture has this much room around it, as a share of its box. */
const ROOM = 0.88;
const STEP = Math.PI / 12;

export interface Turning {
	/** One part on its own, or the whole piece. */
	show: (part: number | undefined) => void;
	reset: () => void;
	paint: (colors: Words['colors']) => void;
	stop: () => void;
}

/** Throws where the device can't draw in 3D. */
export function turnFinished(
	canvas: HTMLCanvasElement,
	words: Words,
	finished: Finished | undefined,
	part: number | undefined,
	/** Told each time it's drawn whether it has been moved, and when the device stops drawing it. */
	tell: { drawn: (moved: boolean) => void; lost: () => void }
): Turning {
	const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
	const camera = new PerspectiveCamera(24, 1, 1, 2000);
	let built: Built | undefined;
	/** Each piece is only built once, so going back and forth between parts is quick. */
	const pieces = new Map<number | undefined, Built | undefined>();
	let { colors } = words;
	let away = 1;
	let sized = false;

	const controls = new OrbitControls(camera, canvas);
	controls.enablePan = false;

	const draw = () => {
		// Nothing is drawn until the canvas has a size, so the still picture stays until then.
		if (!built || !sized) return;
		built.lamp.position.copy(camera.position);
		renderer.render(built.scene, camera);
		tell.drawn(camera.position.distanceTo(controls.position0) > away * 0.001);
	};
	const show = (only: number | undefined) => {
		if (!pieces.has(only)) pieces.set(only, buildFinished({ ...words, colors }, finished, only));
		const next = pieces.get(only);
		if (!next || next === built) return;
		built = next;
		away = next.camera.position.distanceTo(next.middle);
		// Room to go anywhere while it moves to the new piece, then the limits for that piece.
		controls.minDistance = 0;
		controls.maxDistance = Infinity;
		camera.position.copy(next.camera.position);
		controls.target.copy(next.middle);
		controls.update();
		controls.minDistance = away * 0.5;
		controls.maxDistance = away * 1.6;
		controls.saveState();
		draw();
	};
	const size = new ResizeObserver(() => {
		const { clientWidth: width, clientHeight: height } = canvas;
		if (!width || !height) return;
		// The whole piece fits the shorter side. In a square this matches the still picture, so
		// nothing jumps when this takes over from it.
		camera.aspect = width / height;
		const slope = Math.tan((24 * Math.PI) / 360) / ROOM / Math.min(1, camera.aspect);
		camera.fov = (Math.atan(slope) * 360) / Math.PI;
		camera.updateProjectionMatrix();
		renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		renderer.setSize(width, height, false);
		sized = true;
		draw();
	});
	const keys: Record<string, (() => void) | undefined> = {
		ArrowLeft: () => controls.rotateLeft(STEP),
		ArrowRight: () => controls.rotateLeft(-STEP),
		ArrowUp: () => controls.rotateUp(STEP),
		ArrowDown: () => controls.rotateUp(-STEP),
		'+': () => controls.dollyIn(1.15),
		'=': () => controls.dollyIn(1.15),
		'-': () => controls.dollyOut(1.15)
	};
	const press = (e: KeyboardEvent) => {
		const move = keys[e.key];
		if (!move || e.ctrlKey || e.metaKey || e.altKey) return;
		e.preventDefault();
		move();
	};
	controls.addEventListener('change', draw);
	canvas.addEventListener('keydown', press);
	canvas.addEventListener('webglcontextlost', tell.lost);
	canvas.addEventListener('webglcontextrestored', draw);
	show(part);
	size.observe(canvas);

	return {
		show,
		reset: () => controls.reset(),
		paint(now) {
			colors = now;
			for (const piece of pieces.values()) piece?.paint(colors);
			draw();
		},
		stop() {
			size.disconnect();
			canvas.removeEventListener('keydown', press);
			canvas.removeEventListener('webglcontextlost', tell.lost);
			canvas.removeEventListener('webglcontextrestored', draw);
			controls.dispose();
			for (const piece of pieces.values()) piece?.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		}
	};
}
