export type Group = {
    id: string;
    name: string;
    contact_count?: number;
};

export type Contact = {
    id: string;
    email: string;
    first_name?: string;
    last_name?: string;
    unsubscribed: boolean;
    created_at: string;
    updated_at: string;
    groups?: Group[];
};
