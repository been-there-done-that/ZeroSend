<script lang="ts">
	import './layout.css';
	import '$lib/theme/themes.css';
	import favicon from '$lib/assets/favicon.svg';
	import '@fontsource-variable/geist-mono';
    import ThemeProvider from '$lib/theme/ThemeProvider.svelte';
    import { Toaster } from 'svelte-sonner';
	let { children } = $props();
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
<ThemeProvider>
    <Toaster position="top-center" richColors />
    {@render children()}
</ThemeProvider>
