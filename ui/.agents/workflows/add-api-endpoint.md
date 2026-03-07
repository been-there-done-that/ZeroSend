---
description: How to add a new API endpoint and wire it into a new page using the API adapter pattern
---

# Adding a New API Endpoint to a New Page

This project uses a **centralized API adapter** at `src/lib/api.svelte.ts`. All API calls go through this file — never use raw `fetch()` in routes or components.

## Architecture Overview

```
src/lib/api.svelte.ts        ← Single source of truth for all API calls
├── request<T>()              ← Low-level fetch wrapper (JSON parsing, error extraction)
├── get/post/patch/del        ← Typed HTTP convenience methods
├── api.{resource}.*          ← Domain-specific functions (api.domains.list(), etc.)
└── createQuery()             ← Svelte 5 $state rune-based reactive helper
```

**Key types:**
```ts
type ApiResult<T> = { data: T; error: null; status: number }
                  | { data: null; error: string; status: number };
```

## Step-by-Step: Adding a New Endpoint

### 1. Add the function to `src/lib/api.svelte.ts`

Add your endpoint under the appropriate resource group (or create a new one):

```ts
// Inside the `api` export object:
webhooks: {
    list: () => get<Webhook[]>('/api/v1/webhooks'),
    get: (id: string) => get<Webhook>(`/api/v1/webhooks/${id}`),
    create: (data: { url: string; events: string[] }) => post<Webhook>('/api/v1/webhooks', data),
    delete: (id: string) => del(`/api/v1/webhooks/${id}`),
},
```

If the response type is new, add it to `src/lib/types.ts` first:
```ts
export interface Webhook {
    id: string;
    url: string;
    events: string[];
    created_at: string;
}
```

### 2. Create the page component

Create `src/routes/d/webhooks/+page.svelte`. Use `createQuery()` for data loading and `api.*` for mutations:

```svelte
<script lang="ts">
    import { api, createQuery } from '$lib/api.svelte';
    import { toast } from 'svelte-sonner';

    // Data loading — reactive loading/error/data
    const webhooksQuery = createQuery(() => api.webhooks.list());

    // Mutation example
    async function handleCreate() {
        const result = await api.webhooks.create({ url: '...', events: ['...'] });
        if (result.error) {
            toast.error(result.error);
        } else {
            toast.success('Webhook created');
            webhooksQuery.refetch(); // Reload list
        }
    }
</script>

{#if webhooksQuery.loading}
    <!-- Skeleton loader here -->
{:else if webhooksQuery.error}
    <p class="text-red-500">{webhooksQuery.error}</p>
{:else}
    {#each webhooksQuery.data ?? [] as webhook}
        <!-- Render webhook -->
    {/each}
{/if}
```

### 3. Do NOT create `+page.ts`

This is a **client-only SPA** (`ssr = false` in root layout). Never create `+page.ts` load functions — all data fetching happens client-side via the adapter.

## Patterns Reference

| Pattern | When to use | Example |
|---------|-------------|---------|
| `createQuery()` | Loading data on page mount | `const q = createQuery(() => api.domains.list())` |
| `api.post/patch/del()` | One-off mutations (create, update, delete) | `await api.senders.delete(id)` |
| `api.get<T>(url)` | Dynamic URLs from props | `await api.get<Contact[]>(dynamicUrl)` |
| `query.refetch()` | Reload data after a mutation | `sendersQuery.refetch()` |

## Error Handling Convention

- The adapter **never** silently swallows errors — `result.error` is always a string
- Components call `toast.error(result.error)` for user-facing errors
- For `createQuery`, bind to `query.error` in the template

## Loading Convention

- `createQuery` exposes reactive `loading` — bind in template with `{#if query.loading}`
- For mutations, use local `$state` (e.g. `let isSubmitting = $state(false)`)

## Build & Verify

// turbo
```bash
bun run build
```

Confirm no raw `fetch('/api')` calls in routes:
// turbo
```bash
grep -rn "fetch(" src/routes/ src/lib/components/ | grep "/api"
```
