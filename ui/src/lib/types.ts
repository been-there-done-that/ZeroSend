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

export type Domain = {
    id: string;
    name: string;
    status: 'pending' | 'verified' | 'failed';
    region: string;
    created_at: string;
};

export type Sender = {
    id: string;
    name: string;
    from_email: string;
    reply_to?: string;
    is_verified: boolean;
    domain_id?: string;
    created_at: string;
};
export type DNSRecord = {
    status: 'VERIFIED' | 'PENDING' | 'FAILED';
    type: string;
    name: string;
    content: string;
    ttl: string;
    priority: string;
};
