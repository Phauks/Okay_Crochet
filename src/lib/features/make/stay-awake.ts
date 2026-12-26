/** Keeps the screen on, so it's still readable when both hands are full of yarn. Returns a stop. */
export function stayAwake(): () => void {
	let lock: WakeLockSentinel | undefined;
	let over = false;
	async function ask() {
		if (over || document.visibilityState !== 'visible') return;
		try {
			const got = await navigator.wakeLock?.request('screen');
			if (over) void got?.release();
			else lock = got;
		} catch {
			// Battery saver can refuse, and the screen then sleeps as usual.
		}
	}
	// The browser lets go whenever the app is hidden, so it's asked again on the way back.
	document.addEventListener('visibilitychange', ask);
	void ask();
	return () => {
		over = true;
		document.removeEventListener('visibilitychange', ask);
		void lock?.release();
	};
}
