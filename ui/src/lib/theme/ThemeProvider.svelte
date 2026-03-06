<script lang="ts">
  import { themeStore } from "./themeStore.svelte";

  let { children } = $props();

  // Run initialization synchronously before children mount
  themeStore.init();
</script>

{@render children()}
