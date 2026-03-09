---
description: Use Bun instead of Node.js, npm, pnpm, or vite.
globs: "*.ts, *.tsx, *.html, *.css, *.js, *.jsx, package.json"
alwaysApply: false
---

Default to using Bun instead of Node.js.

- Use `bun <file>` instead of `node <file>` or `ts-node <file>`
- Use `bun test` instead of `jest` or `vitest`
- Use `bun build <file.html|file.ts|file.css>` instead of `webpack` or `esbuild`
- Use `bun install` instead of `npm install` or `yarn install` or `pnpm install`
- Use `bun run <script>` instead of `npm run <script>` or `yarn run <script>` or `pnpm run <script>`
- Use `bunx <package> <command>` instead of `npx <package> <command>`
- Bun automatically loads .env, so don't use dotenv.

## APIs

- `Bun.serve()` supports WebSockets, HTTPS, and routes. Don't use `express`.
- `bun:sqlite` for SQLite. Don't use `better-sqlite3`.
- `Bun.redis` for Redis. Don't use `ioredis`.
- `Bun.sql` for Postgres. Don't use `pg` or `postgres.js`.
- `WebSocket` is built-in. Don't use `ws`.
- Prefer `Bun.file` over `node:fs`'s readFile/writeFile
- Bun.$`ls` instead of execa.

## Testing

Use `bun test` to run tests.

```ts#index.test.ts
import { test, expect } from "bun:test";

test("hello world", () => {
  expect(1).toBe(1);
});
```

## Frontend (Svelte 5)

This project uses SvelteKit with Svelte 5. All new development MUST follow Svelte 5 conventions:

### Runes
- Use `$props()` instead of `export let`.
- Use `$state()` for mutable component state.
- Use `$derived()` instead of reactive declarations (`$:`).
- Use `$effect()` instead of reactive statements (`$:`) when side effects are required.
- Use `$bindable()` for props that need two-way binding.

### Event Handling
- Use the `onevent` syntax (e.g., `onclick`, `onkeydown`) instead of the legacy `on:event` (e.g., `on:click`).
- Avoid `createEventDispatcher`; pass callback functions as props instead.

### Examples

**Correct Svelte 5 Component:**
```svelte
<script lang="ts">
  let { title = 'Default', value = $bindable(0), onchange } = $props();
  let count = $state(0);
  let doubled = $derived(count * 2);

  function handleClick() {
    count += 1;
    value += 1;
    if (onchange) onchange(value);
  }
</script>

<button onclick={handleClick}>
  {title}: {count} (Doubled: {doubled})
</button>
```

### Tooling
- Use `bun run dev` to start the development server.
- Use `bun run check` to verify types and Svelte syntax.
- Use `bun run build` to create a production bundle.
