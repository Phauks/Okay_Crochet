/** The tabs on a pattern's page. The one that's open is in the address, so going back returns to it. */
import { goto } from '$app/navigation';
import { page } from '$app/state';

export const TABS = [
	{ id: 'overview', label: 'Overview' },
	{ id: 'needs', label: "You'll need" },
	{ id: 'steps', label: 'Instructions' },
	{ id: 'stitches', label: 'Stitches' }
] as const;
export type Tab = (typeof TABS)[number]['id'];

export const openTab = (otherwise: Tab): Tab =>
	TABS.find((t) => t.id === page.url.searchParams.get('tab'))?.id ?? otherwise;
/** Which row of the parts is open, from 0. */
export const openPart = (rows: number): number => {
	const at = Number(page.url.searchParams.get('part') ?? 0);
	return Number.isInteger(at) && at >= 0 && at < rows ? at : 0;
};
export function open(tab: Tab, part?: number) {
	const url = new URL(page.url.href);
	url.searchParams.set('tab', tab);
	if (part !== undefined) url.searchParams.set('part', String(part));
	return goto(url, { replace: true, reset: false });
}
