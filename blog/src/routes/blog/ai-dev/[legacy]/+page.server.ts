import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import redirects from './redirects.json';

const table: Record<string, string> = redirects;

export const load: PageServerLoad = ({ params }) => {
	const legacy = params.legacy;

	if (Object.prototype.hasOwnProperty.call(table, legacy)) {
		redirect(301, `/blog/ai-dev/${table[legacy]}`);
	}

	error(404, 'Not Found');
};
