# Email Editor Strategy Analysis

## 1. Maily.to Editor — How It Works & Complexity

### Architecture
- **TipTap 2 (v2.11.5)** on ProseMirror — React 18+ component library
- Three packages: `@maily-to/core` (editor), `@maily-to/render` (HTML output), `@maily-to/shared` (types/theme)

### Rendering Pipeline
```
TipTap JSONContent
  → Maily renderer (React JSX via @react-email)
  → reactEmailRenderAsync()
  → Juice CSS inlining
  → Final responsive HTML email
```

### Feature Set (19 block types)
| Block | Description |
|-------|------------|
| Text / Paragraph | Rich text with alignment, direction |
| Heading (h1-h3) | Styled headings |
| Button | CTA — filled/outline, border radius, color, padding |
| Image | Full-width, border-radius, variable URLs |
| Logo | Branded logo with sm/md/lg presets |
| Inline Image | Icons/avatars inline |
| Columns | Multi-column with percentage widths |
| Section | Container with borders, padding, margin, bg color |
| Spacer | Vertical spacing (sm/md/lg) |
| Divider | Horizontal rule |
| Bullet / Ordered List | Standard lists |
| Blockquote | Quoted text |
| Code Block | Syntax-highlighted code |
| Footer | Special alignment + direction |
| Link Card | Preview-style card |
| HTML Code Block | Raw HTML injection + CSS inlining |
| Repeat | Loop/conditional rendering block |
| Variable Pill | Dynamic `@variable` insertion inline |

### Advanced Features
- **Variables**: `@` trigger → suggestion popup → `{{var}}` or `{{var,fallback=default}}`
- **Conditionals**: `showIfKey` attribute on every block
- **Repeaters**: Loop over arrays of data
- **Link tracking**: `setLinkValues()` replaces URLs with tracking URLs
- **Open tracking**: Pixel injection via `setOpenTrackingPixel()`
- **Responsive**: 425px breakpoint, columns stack, table-based layout

### Code Complexity
| Component | Files | LOC |
|-----------|-------|-----|
| Core Editor | 126 | ~12,462 |
| Render Engine | 7 | ~2,552 |
| Shared Utils | 4 | ~400 |
| **Total** | **137** | **~15,400** |

- 11 custom TipTap nodes
- 5 custom extensions + 8 extended built-in extensions
- 2 custom ProseMirror plugins (DragHandle, ImageUpload)
- 8 contextual bubble menus, 50+ toolbar buttons
- 18 TipTap packages as dependencies

**Verdict: This is a substantial, production-grade editor. ~15K LOC across 137 files with deep ProseMirror/TipTap expertise required.**

---

## 2. Current Unsend Editor — State Assessment

### What Exists
- `/packages/editor/dist/` — compiled production build (24K LOC minified JS)
- `/ignore/maily.to/` — reference Svelte 5 source (~16.7K LOC, 70 files)
- Uses **TipTap 3.20.1** with `@tiptap/svelte` renderer (newer than maily.to's v2.11.5)

### Completion Status

| Phase | Status | % |
|-------|--------|---|
| Foundation & setup | Done | 100% |
| Core nodes (19 types) | Done | 95% |
| Extensions (11+) | Done | 90% |
| UI Components (bubble menus, toolbars) | Partial | 40% |
| Render pipeline (JSON → HTML) | Scaffolded | 30% |
| Responsive CSS | Partial | 50% |
| Testing | Minimal | 10% |
| Link/open tracking | Not started | 0% |

**Overall: ~50-55% complete**

### Key Gaps to Reach Maily.to Parity
1. **Bubble menus** — 8 contextual menus need full Svelte 5 implementation
2. **Render engine** — JSON→HTML with Juice CSS inlining, responsive tables
3. **Link/open tracking** — URL replacement + pixel injection
4. **Conditional rendering UI** — `showIfKey` editor controls
5. **Email client testing** — Gmail, Outlook, Apple Mail compatibility
6. **Test suite** — Currently near-zero coverage

---

## 3. Three Approaches Compared

### Option A: Complete the Svelte 5 TipTap Editor (~50% done)

**Effort estimate:** 4-6 weeks to production parity

| Week | Work |
|------|------|
| 1-2 | Complete bubble menus, toolbar polish, drag-drop UX |
| 3 | Build render engine (JSON→HTML, CSS inlining, responsive) |
| 4 | Variables/conditionals UI, link/open tracking |
| 5 | Email client testing & fixes (Gmail, Outlook, Apple Mail) |
| 6 | Test suite, documentation, edge cases |

**Pros:**
- Already 50% done — significant head start
- Full control over editing UX (true inline WYSIWYG)
- Native Svelte 5 — no framework bridges
- Variables, conditionals, repeaters as first-class editor nodes
- Using TipTap 3.x (newer than maily.to)
- Owns the entire stack — no vendor dependency
- Can exactly match maily.to features and exceed them

**Cons:**
- 4-6 weeks of focused development
- Email client compatibility is the hardest part (must handle Outlook tables, Gmail CSS stripping, etc.)
- Requires ProseMirror/TipTap expertise for bug fixes
- Ongoing maintenance burden for email client quirks

### Option B: MJML-Based Editor

**Architecture:** Visual editor (Svelte 5) → MJML markup → `mjml2html()` → responsive email

**Effort estimate:** 6-8 weeks for a custom build, 3-4 weeks wrapping GrapesJS-MJML

| Approach | Work |
|----------|------|
| Wrap GrapesJS-MJML | Mount GrapesJS in Svelte via `onMount`, bridge events, style override |
| Custom Svelte + MJML | Build drag-drop editor outputting MJML, compile with `mjml-browser` |

**Pros:**
- MJML handles email client compatibility automatically (the hardest part)
- Battle-tested responsive output across all email clients
- GrapesJS-MJML is a proven open-source editor
- No need to worry about Outlook conditional comments, Gmail CSS stripping

**Cons:**
- **No inline WYSIWYG editing** — GrapesJS is "select block, edit in sidebar" style
- **No native template logic** — variables/conditionals/loops require layering Handlebars/Liquid on top, with awkward comment-wrapping to avoid MJML parser errors
- **No Svelte wrapper exists** — must manually mount GrapesJS (vanilla JS) in Svelte
- **Large bundle** — `mjml-browser` is ~1MB+ minified
- **Rigid layout model** — sections cannot nest, limited to MJML's grid system
- **Custom blocks are painful** — must extend `BodyComponent` in JS, output raw HTML table markup (no MJML inside custom components)
- **Throws away 50% of existing work** — current TipTap editor would be abandoned
- **Foreign UX** — GrapesJS doesn't feel native to the app

### Option C: Hybrid — TipTap Editor + MJML for Rendering Only

**Architecture:** TipTap editor (existing) → JSON → convert to MJML → `mjml2html()` → email HTML

**Effort estimate:** 5-7 weeks

**Pros:**
- Best of both worlds: rich inline editing UX + reliable email output
- Keeps existing editor investment
- MJML handles email client quirks in the rendering step

**Cons:**
- **Double mapping complexity** — must map every TipTap node to an MJML equivalent
- **MJML limitations still apply at render time** — can't express everything TipTap allows (nested sections, custom layouts)
- **Maintenance of two systems** — TipTap schema + MJML mapping must stay in sync
- **Variable/conditional rendering still needs custom handling** — MJML doesn't understand `{{variables}}` natively
- **Essentially building a custom `@maily-to/render` but with MJML as middle layer** — may not save time vs writing direct HTML rendering

---

## 4. Decision Matrix

| Criteria | A: Complete TipTap | B: MJML Editor | C: Hybrid |
|----------|:------------------:|:--------------:|:---------:|
| Time to production | **4-6 weeks** | 3-8 weeks | 5-7 weeks |
| Editing UX quality | **Excellent** (inline WYSIWYG) | Poor (sidebar editing) | **Excellent** |
| Email client compat | Manual work needed | **Automatic** | **Automatic** |
| Variables/conditionals | **Native** | Awkward (Handlebars layer) | **Native** in editor, awkward in render |
| Bundle size | Small | **Large** (~1MB+) | Medium |
| Svelte 5 native | **Yes** | No (vanilla JS bridge) | **Yes** |
| Existing work reuse | **100%** | 0% | 80% |
| Maintenance burden | Medium | Low (MJML maintained) | **High** (two systems) |
| Custom blocks | **Easy** (TipTap extensions) | Hard (raw HTML) | Medium |
| Layout flexibility | **Full** | Constrained | Constrained at render |
| Long-term extensibility | **Best** | Limited | Medium |

---

## 5. Recommendation

### Go with Option A: Complete the Svelte 5 TipTap Editor

**Why:**

1. **You're already 50% done.** The hardest architectural decisions are made, nodes are implemented, extensions work. Switching to MJML throws this away.

2. **The editing UX matters.** Maily.to's inline WYSIWYG experience (click text to edit, bubble menus for formatting, drag-drop blocks) is dramatically better than GrapesJS's sidebar-based editing. This is what users expect from a modern email editor.

3. **Variables and conditionals are first-class.** MJML has zero template logic — you'd need to bolt on Handlebars with awkward workarounds. Your TipTap editor already has `VariableExtension` and `RepeatExtension` as native nodes.

4. **Email client compatibility is solvable.** Maily.to already solved this — their render engine produces email-safe HTML with Juice CSS inlining and responsive tables. You can port their rendering approach (it's ~2,500 LOC) rather than their entire editor.

5. **MJML adds complexity, not simplicity.** The hybrid approach (Option C) means maintaining two systems. Pure MJML (Option B) means worse UX and losing existing work. Neither saves meaningful time.

6. **TipTap 3.x ecosystem is mature.** With `@tiptap/svelte` you have official Svelte support, and the extension API is well-documented.

### Execution Priority

```
Week 1-2: UI Components (bubble menus, toolbars)
          This is the most visible gap — makes the editor feel complete

Week 3:   Render Engine
          Port maily.to's rendering approach:
          - JSON → HTML with inline styles
          - Juice for CSS inlining
          - Responsive tables with 425px breakpoint
          - Variable interpolation in output

Week 4:   Advanced Features
          - Link tracking (URL replacement)
          - Open tracking (pixel injection)
          - Conditional rendering UI
          - Template preview mode

Week 5:   Email Client Testing
          - Test across Gmail, Outlook, Apple Mail, Yahoo
          - Fix rendering issues per client
          - Add conditional comments for Outlook

Week 6:   Polish & Ship
          - Test suite
          - Performance optimization
          - Documentation
          - Integration with unsend app
```

### The MJML Verdict

MJML is excellent for **developers writing email templates by hand** (like using a CSS framework). It is **not a good foundation for a visual editor** because:
- No inline editing
- No native template logic
- Rigid layout constraints
- Custom components require raw HTML table markup
- Large browser bundle
- No Svelte integration

The only scenario where MJML makes sense is if you had **zero existing editor code** and needed **basic email building with guaranteed compatibility in 2-3 weeks**. That's not your situation — you have a 50% complete, well-architected Svelte 5 editor that's worth finishing.
