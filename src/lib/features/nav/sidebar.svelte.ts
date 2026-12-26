/** Whether the sidebar is folded down to its icons. Remembered on this device. */
const KEY = 'sidebar';

function stored(): boolean {
	try {
		return localStorage.getItem(KEY) === 'narrow';
	} catch {
		return false;
	}
}

class Sidebar {
	#narrow = $state(stored());
	get narrow(): boolean {
		return this.#narrow;
	}
	toggle() {
		this.#narrow = !this.#narrow;
		try {
			localStorage.setItem(KEY, this.#narrow ? 'narrow' : 'wide');
		} catch {
			// It still changes for this visit.
		}
	}
}
export const sidebar = new Sidebar();
