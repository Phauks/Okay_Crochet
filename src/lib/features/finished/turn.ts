/** The finished piece, live: it turns with a drag or the arrow keys, and only draws when it moves. */
import { WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Finished } from '#lib/core/crochet/catalogue/finished.ts';
import { buildFinished, type Words } from './draw.ts';

/** The still picture has this much room around it, as a share of its box. */
const ROOM = 0.88;
const STEP = Math.PI / 12;

export interface Turning {
	reset: () => void;
	paint: (colors: Words['colors']) => void;
	stop: () => void;
}

/** Undefined when there's nothing to draw. Throws where the device can't draw in 3D. */
export function turnFinished(
	canvas: HTMLCanvasElement,
	words: Words,
	finished: Finished | undefined,
	/** Told each time it's drawn whether it has been moved, and when the device stops drawing it. */
	tell: { drawn: (moved: boolean) => void; lost: () => void }
): Turning | undefined {
	const built = buildFinished(words, finished);
	if (!built) return undefined;
	const { scene, camera, middle, lamp } = built;
	let renderer: WebGLRenderer;
	try {
		renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
	} catch (error) {
		built.dispose();
		throw error;
	}
	// The first look matches the still picture, so nothing jumps when this takes over from it.
	camera.fov = (Math.atan(Math.tan((camera.fov * Math.PI) / 360) / ROOM) * 360) / Math.PI;
	camera.updateProjectionMatrix();
	const start = camera.position.clone();
	const away = start.distanceTo(middle);

	const controls = new OrbitControls(camera, canvas);
	controls.enablePan = false;
	controls.target.copy(middle);
	controls.minDistance = away * 0.5;
	controls.maxDistance = away * 1.6;
	controls.update();
	controls.saveState();

	const draw = () => {
		lamp.position.copy(camera.position);
		renderer.render(scene, camera);
		tell.drawn(camera.position.distanceTo(start) > away * 0.001);
	};
	const size = new ResizeObserver(() => {
		const { clientWidth: width, clientHeight: height } = canvas;
		if (!width || !height) return;
		renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		renderer.setSize(width, height, false);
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
	size.observe(canvas);

	return {
		reset: () => controls.reset(),
		paint(colors) {
			built.paint(colors);
			draw();
		},
		stop() {
			size.disconnect();
			canvas.removeEventListener('keydown', press);
			canvas.removeEventListener('webglcontextlost', tell.lost);
			canvas.removeEventListener('webglcontextrestored', draw);
			controls.dispose();
			built.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		}
	};
}
