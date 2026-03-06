import { THEME_LIST } from '$lib/theme/themesList';
import type { ThemeRecord } from './types';
import { applyTheme } from './applyTheme';

// Execute strictly on initial bundle evaluation to stop FOUC unconditionally.
if (typeof document !== 'undefined') {
    const saved = localStorage.getItem('unsend-theme') || 'paper';
    document.documentElement.setAttribute('data-theme', saved);
}

export const themeStore = $state({
    activeId: typeof document !== 'undefined' ? (localStorage.getItem('unsend-theme') || 'paper') : 'paper',
    themes: THEME_LIST as unknown as ThemeRecord[],
    loading: false,

    init() {
        // Init happens synchronously through top-level scoping now
        this.loading = false;
    },

    setActiveTheme(id: string) {
        if (this.activeId === id) return;

        const record = this.themes.find(t => t.id === id);

        if (record) {
            this.activeId = id;
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem('unsend-theme', id);
            }
            // Trigger circular transition explicitly on user click
            applyTheme(record);
        }
    },

    resetTheme() {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('unsend-theme');
        }
        const defaultId = 'paper';
        const record = this.themes.find(t => t.id === defaultId);
        if (record && this.activeId !== defaultId) {
            this.activeId = defaultId;
            applyTheme(record);
        }
    },

    get activeTheme(): ThemeRecord | undefined {
        return this.themes.find(t => t.id === this.activeId);
    }
});
