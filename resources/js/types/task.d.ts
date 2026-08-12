import { User } from ".";
import { QaStatusKey, ReworkReasonKey, TaskPriorityKey, TaskStatusKey } from "./taskenums";
import { Client, Department } from "./workspace";

/** Task Type */
export interface TaskType {
    id: number;
    name: string;
    department_id: Nullable<number>;
    is_counter: boolean;
    require_qa: boolean;
    require_feedback: boolean;
    created_by: number;
    created_at: ISODateTime;
    skipped_hod_review: boolean;
    // Relations (optional in responses)
    creator?: User;
    department?: Department;
    default_estimate_hours?: number | null;
    sla_policy_id?: number | null;
    sla_policy?: SlaPolicy;
}

/** Attachment (stored under a comment) */
export interface TaskAttachment {
    id: number;
    comment_id: ID;
    filename: string;
    url: string | null; // storage path (serve as /storage/${url})
    created_at: ISODateTime;
    updated_at: ISODateTime;
    blob?: File | null;
}

/** Comment */
export interface TaskComment {
    id: ID;
    task_id: ID;
    author_id: ID;
    body: string;
    created_at: ISODateTime;
    updated_at: ISODateTime;

    // Relations (optional)
    author?: User;
    attachments?: TaskAttachment[];
}

/** Feedback */
export interface TaskFeedback {
    id: ID;
    task_id: ID;
    from_user_id: Nullable<ID>;
    from_client_contact_id: Nullable<ID>;
    rating: Nullable<number>; // 1..5
    comment: Nullable<string>;
    created_at: ISODateTime;
    updated_at: ISODateTime;

    // Relations (optional)
    from_user?: User;
    fromClientContact?: ClientContact;
}

/** Core Task (matches your migrations + API shape; snake_case preserved) */
export interface Task {
    id: ID;
    client_id: Nullable<ID>;
    title: string;
    description: Nullable<string>;

    type_id: ID;
    status: TaskStatusKey;
    priority: TaskPriorityKey;

    assignee_id: Nullable<ID>;
    assigned_by_id: Nullable<ID>;

    start_date: Nullable<ISODateTime>;
    due_date: Nullable<ISODateTime>;
    completed_at: Nullable<ISODateTime>;

    estimated_hours: Nullable<number>;
    time_spent_hours: number;

    approved_by: Nullable<ID>;
    approved_at: Nullable<ISODateTime>;

    is_recurring: boolean;
    rrule: Nullable<string>;
    recur_until: Nullable<ISODateTime>;

    current_count: Nullable<number>;
    target_count: Nullable<number>;

    qa_review_by: Nullable<ID>;
    qa_status: Nullable<QaStatusKey>;
    qa_reviewed_on: Nullable<ISODateTime>;

    parent_task_id: Nullable<ID>;
    depends_on_task_id: Nullable<ID>;
    blocker_text: Nullable<string>;

    /** tags are stored as comma-separated text */
    tags: Nullable<string>;

    send_client_email: boolean;

    is_flagged: boolean;
    flagged_by: Nullable<ID>;
    flagged_at: Nullable<ISODateTime>;

    created_by: ID;
    created_at: ISODateTime;
    updated_at: ISODateTime;
    deleted_at: Nullable<ISODateTime>;

    /* Computed accessors from API (Laravel $appends on Task model) */
    tags_array?: string[];   // derived from tags
    is_blocked?: boolean;    // computed from dependency status

    /* Optional eager-loaded relations */
    type?: TaskType;
    assignee?: User;
    assigned_by?: User;
    client?: Client;
    parent?: Task;
    dependsOn?: Task;
    children?: Task[];
    comments?: TaskComment[];
    attachments?: TaskAttachment[];
    reworks?: Task[];
    feedbacks?: TaskFeedback[];
    creator?: User;
    status_logs?: TaskStatusLog[];
    qa_reviewer?: User;
    approver?: User;
    flagged_by_user?: User;

    attachments_count?: number;
}
/* === Unified payloads (create + update) === */
export interface Subtask {
    id: string
    title: string
    description: string
    assignee_id: string
    depends_on: string // Changed from array to single string for single dependency
    due_date?: Date // Added due date for subtasks
    order: number
    target?: number
    subtask_type_id?: number | required
    estimated_hours?: null | number
    subtask_type?: TaskType
}

export interface TaskStatusLog {
    id: number; // Auto-incrementing ID
    task_id: number; // Foreign key to the tasks table
    old_status: string | null; // Old status value
    new_status: string | null; // New status value
    old_count: number | null; // Old count value
    new_count: number | null; // New count value
    target_count: number | null; // Snapshot of target count
    changed_by: number; // User ID who made the change
    created_at: string; // Timestamp when the log entry was created
    updated_at: string; // Timestamp when the log entry was last updated

    user?: User;
}

export type TaskPayload = {
    id: ID;
    client_id?: ID | null;
    title?: string;
    description?: string | null;

    type_id?: ID | null;
    status?: TaskStatus;
    priority?: TaskPriority;

    assignee_id?: ID | null;
    assigned_by_id?: ID | null;
    due_date?: ISODateTime | null;

    estimated_hours?: number | null;

    is_recurring?: boolean;
    rrule?: string | null;
    recur_until?: ISODateTime | null;

    current_count?: number | null;
    target_count?: number | null;

    qa_review_by?: ID | null;
    qa_status?: QaStatus | null;

    parent_task_id?: ID | null;
    depends_on_task_id?: ID | null;
    blocker_text?: string | null;

    /** tags are comma-separated text */
    tags?: string | null;

    send_client_email?: boolean;

    /** Service rule bypass */
    service_bypass_code?: string;
    bypass_user_id?: number;

    /* Optional eager-loaded relations */
    type?: TaskType;
    assignee?: User;
    assigned_by?: User;
    client?: Client;
    parent?: Task;
    dependsOn?: Task;
    children?: Task[];
    comments?: TaskComment[];
    subTasks?: Subtask[];
};

export type CommentPayload = {
    /** required on create, optional on update */
    body?: string;

    /** create: use `attachments`; update: use `add_attachments` + `remove_attachment_ids` */
    attachments?: File[];          // POST
    add_attachments?: File[];      // PUT/PATCH
    remove_attachment_ids?: ID[];  // PUT/PATCH
};

export type FeedbackPayload = {
    rating?: number | null;          // 1..5
    comment?: string | null;
    from_user_id?: ID;               // server may default to auth user
    from_client_contact_id?: ID | null;
};
