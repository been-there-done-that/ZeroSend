<script lang="ts">
  import { themeStore } from '$lib/theme/themeStore.svelte';
  import { THEME_LIST } from '$lib/theme/themesList';
  import ThemePreview from '$lib/components/ThemePreview.svelte';

  function handleSetActive(themeId: string) {
    themeStore.setActiveTheme(themeId);
  }
</script>

<div class="h-full flex flex-col">
  <div class="mb-8 border-b border-border-subtle pb-6 flex items-start justify-between">
    <div>
      <h1 class="text-2xl font-bold text-foreground mb-2 tracking-tight">Appearance</h1>
      <p class="text-[14px] text-muted-foreground max-w-2xl">
        Customize the look and feel of the application. Changes are applied instantly and saved to your browser.
      </p>
    </div>
    <button 
      onclick={() => themeStore.resetTheme()}
      class="px-4 py-2 text-[13px] font-medium text-foreground bg-background hover:bg-hover border border-border-default rounded-lg transition-colors shadow-sm mt-1 shrink-0"
    >
      Reset to Default
    </button>
  </div>

  <div class="flex flex-wrap gap-4 pt-2">
    {#each THEME_LIST as themeDef}
      <div
          role="button"
          tabindex="0"
          class="group flex w-72 flex-col gap-3 rounded-xl p-2 transition duration-150"
          style={`box-shadow: ${
              themeDef.id === themeStore.activeId
                  ? "0 0 0 1px color-mix(in srgb, var(--theme-accent-primary) 35%, transparent)"
                  : "none"
          };`}
          onclick={() => handleSetActive(themeDef.id)}
          onkeydown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleSetActive(themeDef.id);
              }
          }}
      >
          <div class="mt-1">
              <ThemePreview theme={themeDef} />
          </div>
          <div class="text-center text-sm">{themeDef.name}</div>
      </div>
    {/each}
  </div>
</div>
