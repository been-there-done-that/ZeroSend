<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { crossfade, fly, fade, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { 
    IconBolt, IconSearch, IconBrandGithub, IconBrandDiscord, 
    IconMail, IconLayout, IconAd, IconUsers, 
    IconAt, IconWebhook, IconPalette, IconLogout,
    IconBan, IconHierarchy, IconCategoryMinus, IconAlertTriangle,
    IconUser, IconX, IconCheck, IconTrash
  } from '@tabler/icons-svelte';
  import ConfirmationModal from '$lib/components/ConfirmationModal.svelte';
  import { authState } from '$lib/stores/auth.svelte';
  
  let { children } = $props();

  let showLogoutConfirm = $state(false);
  let currentUser: { id: string; email: string; name: string | null; avatar_url: string | null } | null = $state(null);
  let sidebarAvatarFailed = $state(false);

  // Derive initials from name or email
  let userInitials = $derived.by(() => {
    if (currentUser?.name) {
      return currentUser.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    }
    if (currentUser?.email) {
      return currentUser.email[0].toUpperCase();
    }
    return '?';
  });

  let userDisplayName = $derived.by(() => {
    return currentUser?.name || currentUser?.email?.split('@')[0] || 'User';
  });

  const [send, receive] = crossfade({
    duration: 300,
    easing: cubicOut
  });

  onMount(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) {
        goto('/login');
        return;
      }
      currentUser = await res.json();
      authState.user = currentUser;
    } catch (e) {
      goto('/login');
    }
  });

  // Helper function to check if a path is active or a sub-route of it
  function isActive(path: string) {
    return page.url.pathname === path || page.url.pathname.startsWith(`${path}/`);
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    goto('/login');
  }
</script>

<div class="flex h-screen bg-background text-foreground">
  <!-- Sidebar -->
  <aside class="w-64 bg-background border-r border-border-subtle flex flex-col pb-4 shrink-0 overflow-hidden">
    <!-- Header -->
    <div class="px-5 pt-5 pb-6">
      <div class="flex items-center gap-3">
        <div class="w-7 h-7 bg-foreground rounded flex items-center justify-center text-background">
           <IconBolt size={16} />
        </div>
        <span class="font-medium text-[15px] tracking-wide">ZeroSend</span>
      </div>
    </div>
    
    <!-- Search / Top Actions -->
    <div class="px-5 mb-6">
    </div>

    <!-- Quick Links -->
    <div class="px-5 mb-8 space-y-2">

    </div>

    <!-- Scrollable Navigation Area -->
    <div class="flex-1 overflow-y-auto px-5">
      <!-- Transactional Emails Section -->
      <div class="mb-8">
        <div class="mb-3 text-[13px] font-semibold text-foreground tracking-wide">
          Transactional
        </div>
        <nav class="border-l border-border-subtle ml-2 flex flex-col">
          <a href="/d/dashboard" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/dashboard') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            <!-- Hover indicator (visible only when inactive and hovered) -->
            <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/dashboard') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
            <!-- Active indicator (crossfades) -->
            {#if isActive('/d/dashboard')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconMail size={16} class={isActive('/d/dashboard') ? 'opacity-90' : 'opacity-70'} />
            Email Activity
          </a>
          <a href="/d/templates" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/templates') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/templates') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
            {#if isActive('/d/templates')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconLayout size={16} class={isActive('/d/templates') ? 'opacity-90' : 'opacity-70'} />
            Templates
          </a>
        </nav>
      </div>

      <!-- Marketing Emails Section -->
      <div class="mb-8">
        <div class="mb-3 text-[13px] font-semibold text-foreground tracking-wide">
          Marketing
        </div>
        <nav class="border-l border-border-subtle ml-2 flex flex-col">
          <a href="/d/campaigns" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/campaigns') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/campaigns') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
            {#if isActive('/d/campaigns')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconAd size={16} class={isActive('/d/campaigns') ? 'opacity-90' : 'opacity-70'} />
            Campaigns
          </a>
          <a href="/d/automations" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/automations') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/automations') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
            {#if isActive('/d/automations')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconBolt size={16} class={isActive('/d/automations') ? 'opacity-90' : 'opacity-70'} />
            Automations
          </a>
          <a href="/d/contacts" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/contacts') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/contacts') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
            {#if isActive('/d/contacts')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconUsers size={16} class={isActive('/d/contacts') ? 'opacity-90' : 'opacity-70'} />
            Contacts
          </a>
          <a href="/d/senders" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/senders') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/senders') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
            {#if isActive('/d/senders')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconAt size={16} class={isActive('/d/senders') ? 'opacity-90' : 'opacity-70'} />
            Senders
          </a>
          <a href="/d/domains" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/domains') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/domains') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
            {#if isActive('/d/domains')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconHierarchy size={16} class={isActive('/d/domains') ? 'opacity-90' : 'opacity-70'} />
            Domains
          </a>
        </nav>
      </div>

      <!-- Other Section -->
      <div class="mb-8">
        <div class="mb-3 text-[13px] font-semibold text-foreground tracking-wide">
          Other
        </div>
        <nav class="border-l border-border-subtle ml-2 flex flex-col">
          <a href="/d/suppressions" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/suppressions') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            {#if isActive('/d/suppressions')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconBan size={18} class={isActive('/d/suppressions') ? 'opacity-90' : 'opacity-70'} />
            Suppressions
          </a>
          <a href="/d/unsubscribe-groups" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/unsubscribe-groups') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            {#if isActive('/d/unsubscribe-groups')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconCategoryMinus size={18} class={isActive('/d/unsubscribe-groups') ? 'opacity-90' : 'opacity-70'} />
            Unsubscribe Groups
          </a>
          <a href="/d/webhooks" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/webhooks') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
             <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/webhooks') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
             {#if isActive('/d/webhooks')}
               <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
             {/if}
             <IconWebhook size={16} class={isActive('/d/webhooks') ? 'opacity-90' : 'opacity-70'} />
            Webhooks
          </a>
        </nav>
      </div>

      <!-- Settings Section -->
      <div class="mb-4">
        <div class="mb-3 text-[13px] font-semibold text-foreground tracking-wide">
          Settings
        </div>
        <nav class="border-l border-border-subtle ml-2 flex flex-col">
          <a href="/d/settings/appearance" class="group relative flex items-center gap-3 pl-4 pr-3 py-1.5 text-[13px] font-medium transition-colors {isActive('/d/settings/appearance') ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}">
            <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm transition-colors {isActive('/d/settings/appearance') ? 'bg-transparent' : 'bg-transparent group-hover:bg-accent/50'}"></div>
            {#if isActive('/d/settings/appearance')}
              <div class="absolute left-[-1px] top-0 bottom-0 w-[2px] rounded-r-sm bg-accent" in:receive={{key: 'active-indicator'}} out:send={{key: 'active-indicator'}}></div>
            {/if}
            <IconPalette size={16} class={isActive('/d/settings/appearance') ? 'opacity-90' : 'opacity-70'} />
            Appearance
          </a>
        </nav>
      </div>
    </div>

    <!-- Bottom: User Widget + Logout -->
    <div class="mt-auto border-t border-border-subtle px-4 pt-4 pb-2 shrink-0 space-y-3">
      {#if currentUser}
        <a
          href="/d/settings/profile"
          class="flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-all {isActive('/d/settings/profile') ? 'bg-accent/10' : 'hover:bg-muted/50'} cursor-pointer group border border-transparent hover:border-border-subtle shadow-sm hover:shadow-md"
        >
          {#if currentUser.avatar_url && !sidebarAvatarFailed}
            <img src={currentUser.avatar_url} alt="" class="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-background group-hover:ring-accent/20 transition-all" onerror={() => sidebarAvatarFailed = true} />
          {:else}
            <div class="w-9 h-9 rounded-full bg-accent/15 text-accent flex items-center justify-center text-[13px] font-bold shrink-0 ring-2 ring-background group-hover:ring-accent/20 transition-all">
              {userInitials}
            </div>
          {/if}
          <div class="min-w-0 flex-1">
            <p class="text-[13px] font-semibold text-foreground truncate leading-tight group-hover:text-accent transition-colors">{userDisplayName}</p>
            <p class="text-[11px] text-muted-foreground truncate leading-tight mt-0.5">{currentUser.email}</p>
          </div>
        </a>
      {/if}
      <button
        onclick={() => showLogoutConfirm = true}
        class="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-[13px] font-bold text-white bg-red-500 hover:bg-red-600 active:bg-red-700 transition-all shadow-sm hover:shadow-md cursor-pointer"
      >
        <IconLogout size={16} />
        Sign out
      </button>
    </div>
  </aside>

  <!-- Main Content -->
  <main class="flex-1 overflow-y-auto px-10 py-8 bg-background relative">
    <div class="max-w-[1200px] mx-auto grid">
      {#key page.url.pathname}
        <div class="col-start-1 row-start-1" in:fly={{ y: 20, duration: 300, delay: 150, easing: cubicOut }} out:fade={{ duration: 150 }}>
          {@render children()}
        </div>
      {/key}
    </div>
  </main>
</div>

<!-- Logout Confirmation Popup -->
<ConfirmationModal
  bind:show={showLogoutConfirm}
  title="Sign out of your account?"
  message="You'll be signed out of your current session on this device."
  confirmText="Sign out"
  confirmIcon={IconLogout}
  cancelIcon={IconX}
  onConfirm={handleLogout}
  critical={true}
/>


