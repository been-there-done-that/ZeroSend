// ─── API Adapter ─────────────────────────────────────────────────────────────
// Single module for all API calls. Components use `createQuery()` for data
// loading and `api.*` methods for mutations.
// ─────────────────────────────────────────────────────────────────────────────

// ─── Types ───────────────────────────────────────────────────────────────────

export type ApiResult<T> =
    | { data: T; error: null; status: number }
    | { data: null; error: string; status: number };

export type QueryState<T> = {
    readonly data: T | null;
    readonly error: string | null;
    readonly loading: boolean;
    refetch: () => Promise<void>;
};

// ─── Core request helper ─────────────────────────────────────────────────────

async function request<T>(url: string, options?: RequestInit): Promise<ApiResult<T>> {
    try {
        const res = await fetch(url, options);
        if (res.ok) {
            // Handle 204 No Content
            if (res.status === 204) {
                return { data: null as unknown as T, error: null, status: res.status };
            }
            const data: T = await res.json();
            return { data, error: null, status: res.status };
        }
        // Try to extract error detail from response body
        let errorMsg = `Request failed (${res.status})`;
        try {
            const body = await res.json();
            if (body.detail) errorMsg = body.detail;
        } catch {
            // body wasn't JSON, use default message
        }
        return { data: null, error: errorMsg, status: res.status };
    } catch {
        return { data: null, error: 'Network error', status: 0 };
    }
}

// ─── Convenience HTTP methods ────────────────────────────────────────────────

function get<T>(url: string): Promise<ApiResult<T>> {
    return request<T>(url);
}

function post<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
    return request<T>(url, {
        method: 'POST',
        headers: body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
        body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined
    });
}

function patch<T>(url: string, body: unknown): Promise<ApiResult<T>> {
    return request<T>(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
}

function del<T = void>(url: string, body?: unknown): Promise<ApiResult<T>> {
    return request<T>(url, {
        method: 'DELETE',
        ...(body !== undefined && {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        })
    });
}

// ─── Reactive query helper (Svelte 5 runes) ──────────────────────────────────

export function createQuery<T>(fetcher: () => Promise<ApiResult<T>>): QueryState<T> {
    let data = $state<T | null>(null);
    let error = $state<string | null>(null);
    let loading = $state(true);

    async function execute() {
        loading = true;
        error = null;
        const result = await fetcher();
        if (result.error) {
            error = result.error;
            data = null;
        } else {
            data = result.data;
        }
        loading = false;
    }

    execute();

    return {
        get data() { return data; },
        get error() { return error; },
        get loading() { return loading; },
        refetch: execute
    };
}

// ─── Domain-specific API functions ───────────────────────────────────────────

import type { Domain, Sender, Contact, Group, DNSRecord } from './types';

export const api = {
    // ── Low-level convenience methods ─────────────────────────────────────
    get,
    post,
    patch,
    del,

    // ── Auth ──────────────────────────────────────────────────────────────
    auth: {
        me: () => get<{ id: string; email: string; name: string | null; avatar_url: string | null; banned_until: string | null; created_at: string | null }>('/api/auth/me'),
        login: (data: { email: string; password: string }) => post<void>('/api/auth/login', data),
        signup: (data: { email: string; password: string }) => post<void>('/api/auth/signup', data),
        logout: () => post<void>('/api/auth/logout'),
        updateMe: (data: { name: string }) => patch<{ id: string; email: string; name: string | null; avatar_url: string | null }>('/api/auth/me', data),
        sessions: () => get<{ id: string; ip_address: string | null; user_agent: string | null; created_at: string | null; expires_at: string | null; is_current: boolean }[]>('/api/auth/sessions'),
        deleteSession: (id: string) => del(`/api/auth/sessions/${id}`),
        deleteAllSessions: () => del('/api/auth/sessions'),
    },

    // ── Domains ───────────────────────────────────────────────────────────
    domains: {
        list: () => get<Domain[]>('/api/v1/domains'),
        get: (id: string) => get<Domain>(`/api/v1/domains/${id}`),
        create: (name: string) => post<Domain>('/api/v1/domains', { name }),
        delete: (id: string) => del(`/api/v1/domains/${id}`),
        verify: (id: string) => post<{ status: string }>(`/api/v1/domains/${id}/verify`),
        dns: (id: string) => get<DNSRecord[]>(`/api/v1/domains/${id}/dns`),
    },

    // ── Senders ───────────────────────────────────────────────────────────
    senders: {
        list: () => get<Sender[]>('/api/v1/senders'),
        create: (data: { name: string; from_email: string; reply_to?: string }) => post<Sender>('/api/v1/senders', data),
        delete: (id: string) => del(`/api/v1/senders/${id}`),
    },

    // ── Contacts ──────────────────────────────────────────────────────────
    contacts: {
        list: (searchQuery?: string) => get<Contact[]>(`/api/v1/contacts${searchQuery ? `?search=${searchQuery}` : ''}`),
        create: (data: { email: string; first_name?: string | null; last_name?: string | null; group_ids?: string[] | null }) => post<Contact>('/api/v1/contacts', data),
        update: (id: string, data: { email?: string; first_name?: string; last_name?: string }) => patch<Contact>(`/api/v1/contacts/${id}`, data),
        delete: (id: string) => del(`/api/v1/contacts/${id}`),
        bulkDelete: (contactIds: string[]) => del('/api/v1/contacts', { contact_ids: contactIds }),
        bulkGroups: (data: { contact_ids: string[]; group_ids_to_add: string[]; group_ids_to_remove: string[] }) => post('/api/v1/contacts/bulk-groups', data),
    },

    // ── Groups ────────────────────────────────────────────────────────────
    groups: {
        list: () => get<Group[]>('/api/v1/groups'),
        create: (data: { name: string }) => post<Group>('/api/v1/groups', data),
        contacts: (groupId: string, searchQuery?: string) => get<Contact[]>(`/api/v1/groups/${groupId}/contacts${searchQuery ? `?search=${searchQuery}` : ''}`),
    },

    // ── Imports ───────────────────────────────────────────────────────────
    imports: {
        parseFile: (formData: FormData) => post<{ headers: string[]; rows: any[][]; total: number }>('/api/v1/imports/parse-file', formData),
        bulk: (data: { contacts: any[]; group_ids?: string[] }) => post<{ total: number; added: number; skipped: number; duplicates: number }>('/api/v1/imports/bulk', data),
    },
};
