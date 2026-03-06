<script lang="ts">
  import { IconMail, IconSearch, IconChevronDown, IconFilter } from '@tabler/icons-svelte';
</script>

<!-- Top Header -->
<div class="flex items-end justify-between mb-8">
  <div>
    <h1 class="text-[22px] font-semibold text-foreground mb-1.5 tracking-tight">Email Activity</h1>
    <p class="text-[13px] text-muted-foreground">Track all the emails sent through your ZeroSend account.</p>
  </div>
</div>

<!-- Controls Row -->
<div class="flex items-center justify-between mb-6">
  <div class="w-80 relative">
    <IconSearch size={14} class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground opacity-50" />
    <input type="text" placeholder="Search by email address" class="w-full bg-background border border-border-subtle rounded-md py-2 pl-9 pr-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-border-focus transition-all" />
  </div>
  <div class="flex items-center gap-3">
    <button class="flex items-center gap-2 px-3 py-2 text-[11px] font-bold tracking-widest uppercase text-foreground bg-background border border-border-subtle rounded hover:bg-hover transition-colors">
      Last 3 Days
      <IconChevronDown size={14} class="opacity-50" />
    </button>
    <button class="flex items-center gap-2 px-3 py-2 text-[11px] font-bold tracking-widest uppercase text-foreground bg-background border border-border-subtle rounded hover:bg-hover transition-colors">
      <IconFilter size={14} class="opacity-50" /> Filters
    </button>
  </div>
</div>

<!-- Stats Metric Bar (Segmented Group) -->
<div class="flex bg-background border border-border-subtle rounded-xl mb-6 overflow-hidden">
  <div class="flex-1 p-4 border-r border-border-subtle flex flex-col justify-between hover:bg-hover transition-colors cursor-pointer">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">
        <div class="w-2 h-2 rounded-full bg-foreground opacity-50"></div>
        Requests
      </div>
      <div class="w-3 h-3 rounded-full border border-muted-foreground opacity-30"></div>
    </div>
    <div class="text-2xl font-bold text-foreground">0</div>
  </div>
  <div class="flex-1 p-4 border-r border-border-subtle flex flex-col justify-between hover:bg-hover transition-colors cursor-pointer">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">
        <div class="w-2 h-2 rounded-full bg-transparent border border-muted-foreground opacity-50"></div>
        Suppressed
      </div>
      <div class="w-3 h-3 rounded-full border border-muted-foreground opacity-30"></div>
    </div>
    <div class="text-2xl font-bold text-foreground">0</div>
  </div>
  <div class="flex-1 p-4 border-r border-border-subtle flex flex-col justify-between hover:bg-hover transition-colors cursor-pointer">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">
        <div class="w-2 h-2 rounded-full bg-accent"></div>
        Sent
      </div>
      <div class="w-3 h-3 rounded-full border border-muted-foreground opacity-30"></div>
    </div>
    <div class="text-2xl font-bold text-foreground">0</div>
  </div>
  <div class="flex-1 p-4 border-r border-border-subtle flex flex-col justify-between hover:bg-hover transition-colors cursor-pointer">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">
        <div class="w-2 h-2 rounded-full bg-green-500"></div>
        Delivered
      </div>
      <div class="w-3 h-3 rounded-full border border-muted-foreground opacity-30"></div>
    </div>
    <div class="flex items-end gap-2 text-2xl font-bold text-foreground">
      0% <span class="text-sm font-normal text-muted-foreground mb-1">0</span>
    </div>
  </div>
  <div class="flex-1 p-4 border-r border-border-subtle flex flex-col justify-between hover:bg-hover transition-colors cursor-pointer">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">
        <div class="w-2 h-2 rounded-sm bg-orange-500 transform rotate-45"></div>
        Bounced
      </div>
      <div class="w-3 h-3 rounded-full border border-muted-foreground opacity-30"></div>
    </div>
    <div class="flex items-end gap-2 text-2xl font-bold text-foreground">
      0% <span class="text-sm font-normal text-muted-foreground mb-1">0</span>
    </div>
  </div>
  <div class="flex-1 p-4 flex flex-col justify-between hover:bg-hover transition-colors cursor-pointer">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">
        <div class="w-2 h-2 rounded-full bg-red-500"></div>
        Spam Reports
      </div>
      <div class="w-3 h-3 rounded-full border border-muted-foreground opacity-30"></div>
    </div>
    <div class="flex items-end gap-2 text-2xl font-bold text-foreground">
      0% <span class="text-sm font-normal text-muted-foreground mb-1">0</span>
    </div>
  </div>
</div>

<!-- Main Content Data Table Area -->
<div class="border border-border-subtle rounded-xl bg-background overflow-hidden min-h-[500px] flex flex-col">
  <div class="bg-surface px-6 py-3 border-b border-border-subtle flex items-center justify-between">
    <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Status</div>
    <div class="flex-1 ml-12 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Email/Subject</div>
    <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Last Event At</div>
  </div>
  <div class="flex-1 flex flex-col items-center justify-center p-12 text-center">
    <div class="w-16 h-16 bg-surface border border-border-subtle rounded shadow-sm mb-4 transform -rotate-6 opacity-80 flex items-center justify-center text-muted-foreground">
      <IconMail size={32} stroke={1.5} />
    </div>
    <h3 class="text-[15px] font-semibold text-foreground mb-2">No email activity yet.</h3>
    <p class="text-[13px] text-muted-foreground max-w-sm mx-auto mb-6">You will be able to track deliverability of every email you send.</p>
    <button class="px-4 py-1.5 text-[11px] font-bold tracking-widest uppercase text-foreground bg-background border border-border-subtle rounded hover:bg-hover transition-colors flex items-center gap-2">
      Docs <span>↗</span>
    </button>
  </div>
</div>
