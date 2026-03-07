import adapter from '@sveltejs/adapter-static';

/** @type {import('@sveltejs/kit').Config} */
const config = {
    kit: {
        adapter: adapter({ fallback: 'index.html' }),
        prerender: {
            handleMissingId: 'ignore',
            handleHttpError: 'warn',
            handleUnseenRoutes: 'ignore',
            entries: ['*']
        }
    }
};

export default config;
