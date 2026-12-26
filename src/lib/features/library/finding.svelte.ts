/** What's being looked for on the patterns screen, kept while other screens are open. */
export const finding = $state({
	typed: '',
	show: 'all' as 'all' | 'saved' | 'favorites',
	group: ''
});
