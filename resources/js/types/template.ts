export interface Subtask {
    id: string;
    title: string;
    description?: string;
    assignee_id?: string | number | null;
    subtask_type_id?: number | null;
    estimated_hours?: number | null;
    target?: number | null;
    due_days?: number | null;
    depends_on?: string | null;
    order: number;
}

export interface TemplateData {
    title: string;
    description?: string;
    client_id?: number;
    assignee_id?: number;
    type_id?: number;
    priority?: 'P1' | 'P2' | 'P3';
    estimated_hours?: number;
    tags?: string;
    send_client_email?: boolean;
    subtasks?: Subtask[];
}

export interface RecurringData {
    rrule: string;
    recur_until: string;
    target_count?: number;
}

export interface Template {
    id: number;
    name: string;
    is_recurring: boolean;
    template_data: TemplateData;
    recurring_data: RecurringData | null;
    created_by: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    creator?: { id: number; name: string };
}
