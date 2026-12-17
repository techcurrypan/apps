import type { PageLoad } from './$types';
import { seriesPosts, iconFor, labelFor } from '../../../lib/posts';

export const load: PageLoad = ({ params }) => ({
name: params.series,
label: labelFor(params.series),
icon: iconFor(params.series),
posts: seriesPosts(params.series)
});
