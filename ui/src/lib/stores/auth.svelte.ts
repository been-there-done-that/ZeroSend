export interface User {
    id: string;
    email: string;
    name: string | null;
    avatar_url: string | null;
}

// Global auth state using Svelte 5 runes
export const authState = $state<{ user: User | null }>({
    user: null
});
