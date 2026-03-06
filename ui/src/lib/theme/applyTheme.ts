import type { ThemeRecord } from "./types";

export function applyTheme(theme: ThemeRecord | undefined, useTransition = true) {
    if (!theme) return;
    if (typeof document === "undefined") return;

    if (document.documentElement.getAttribute('data-theme') === theme.id) {
        return;
    }

    const run = () => {
        document.documentElement.setAttribute('data-theme', theme.id);
    };

    if (useTransition && "startViewTransition" in document) {
        try {
            (document as any)
                .startViewTransition(() => run())
                ?.finished?.catch(() => { });
            return;
        } catch (err) {
            console.warn("View transition failed, falling back:", err);
        }
    }

    run();
}
