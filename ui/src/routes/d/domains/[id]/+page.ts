import type { PageLoad } from './$types';
import { error } from '@sveltejs/kit';

export const load: PageLoad = async ({ params, fetch }) => {
    const res = await fetch(`/api/v1/domains`);
    if (!res.ok) throw error(res.status, 'Failed to load domains');

    const domains = await res.json();
    const domain = domains.find((d: any) => d.id === params.id);

    if (!domain) throw error(404, 'Domain not found');

    return {
        domain
    };
};
