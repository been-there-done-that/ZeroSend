# ZeroSend Design System & Agent Guidelines

## 1. Brand Identity
- **Product Name**: ZeroSend
- **Never use**: ZeroSend, ZeroSend, unsend or other variations. The application is strictly **ZeroSend**.

## 2. Package Manager
- **Strictly use `bun`** for all frontend package management commands.
- **Do not use**: `npm`, `yarn`, or `pnpm` unless explicitly requested.
- Example: `bun run build`, `bun run dev`, `bun install <package>`

## 3. Theming & Aesthetic Rules (Lean, Compact, Clean)
ZeroSend uses an "ultra-compact", minimalist design language inspired by tools like Resend or Loops. When building or modifying UI components, AI agents **must** adhere to the following rules:

### A. Containers & Layouts
- **No nested cards**: Avoid "cards inside cards". Use flat, borderless layouts where possible.
- **Subtle Borders**: Use `border border-border-subtle` for definition. Avoid heavy drop shadows (`shadow-md`, `shadow-lg`). If a shadow is needed, stick to `shadow-sm`.
- **Corners**: Use `rounded` (4px) or `rounded-md` (6px) for almost all elements (buttons, inputs, dropdowns).
- **Avoid heavily rounded elements**: Do not use `rounded-xl`, `rounded-2xl`, or `rounded-full` for standard containers, buttons, or inputs. Only avatars or specific badge icons should be fully rounded.
- **Padding**: Keep padding tight. Use `px-3 py-1.5` or `px-4 py-2` for standard interactions. Avoid massive padding like `p-8` or `py-4` unless explicitly required for a spacious hero section.

### B. Typography
- **Headings**: Keep headings clean, usually `font-medium` or `font-semibold`. Avoid oversized text (e.g., standard text should be `text-[13px]` or `text-[14px]`).
- **Data & Receipts**: Use a mix of `font-sans` for labels and `font-mono` for data/information blocks to create a technical, "receipt-like" aesthetic.
- **Labels & Microcopy**: Use `text-[10px]` or `text-[11px]` with `font-bold uppercase tracking-widest text-muted-foreground` for subheadings, labels, or secondary buttons.

### C. Buttons
- **Primary Buttons**: `bg-foreground text-background border border-foreground` (or equivalent dark inverse) with sharp corners (`rounded` or `rounded-md`).
- **Secondary Buttons**: Transparent or `bg-background` with a subtle border and muted text.
- **Hover States**: Use subtle background shifts (`hover:bg-foreground/90` or `hover:bg-accent/10`). Do not use transform scaling on hover (e.g., avoid `hover:scale-105`), but `active:scale-[0.98]` is allowed for click feedback.

### D. Specific UI Patterns
- **Comboboxes/Dropdowns**: Should be "pure selects" or clean comboboxes. Popovers should have a high z-index (`z-[100]`) and match the sharp-cornered, subtle-border styling.
- **Alerts/Receipts**: For success states (like an import summary), use a stark, clean layout without outer wrapping borders, mimicking an email receipt.

---
*Note for AI Agents: Always refer to this document before creating new pages or components for ZeroSend.*
