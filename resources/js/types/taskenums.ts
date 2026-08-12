/* Key → Label maps (keep in sync with config/tasks.php) */
export const TASK_STATUSES = {
    assigned: 'Assigned',
    in_progress: 'In Progress',
    submitted: 'Submitted',
    in_qa: 'In Validation',
    in_review: 'In Review',
    completed: 'Completed',
    cancelled: 'Cancelled',
    on_hold: 'On Hold',
} as const;
export type TaskStatusKey = keyof typeof TASK_STATUSES;

// next allowed statuses for a given status
export const NEXT_TASK_STATUSES: Record<TaskStatusKey, TaskStatusKey[]> = {
    assigned: ['in_progress', 'on_hold', 'cancelled'],
    in_progress: ['submitted', 'assigned', 'on_hold', 'cancelled'],
    submitted: ['in_qa', 'assigned', 'in_progress', 'on_hold', 'cancelled'],
    in_qa: ['in_review', 'assigned', 'on_hold', 'cancelled'],
    in_review: ['completed', 'assigned', 'on_hold', 'cancelled'],
    completed: ['assigned', 'on_hold', 'cancelled'],
    cancelled: ['assigned', 'on_hold'],
    on_hold: ['assigned', 'cancelled'],
}

export const TASK_PRIORITIES = {
    P0: 'Critical',
    P1: 'High',
    P2: 'Medium',
    P3: 'Low',
    P4: 'Trivial',
} as const;
export type TaskPriorityKey = keyof typeof TASK_PRIORITIES;

export const QA_STATUSES = {
    pending: 'Pending',
    approved: 'Approved',
    rework: 'QA Rework',
} as const;
export type QaStatusKey = keyof typeof QA_STATUSES;

export const REWORK_REASONS = {
    qa_issue: 'QA Issue',
    client_change: 'Client Change',
    assignee_leave: 'Assignee Leave',
    other: 'Other',
} as const;
export type ReworkReasonKey = keyof typeof REWORK_REASONS;

/* Small helpers */
export const entries = <T extends Record<string, string>>(obj: T) =>
    Object.entries(obj) as [keyof T, T[keyof T]][];

export const getLabel = <T extends Record<string, string>>(obj: T, key?: string | null) =>
    (key && (obj as any)[key]) || (key ?? '');

export const formatDate = (dateString: string | null) => {
    if (!dateString) return "-"
    return new Date(dateString).toLocaleDateString()
}
export const formatDateForReport = (dateString: string | null): string => {
    if (!dateString) {
        return "-";
    }

    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        return "-";
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
};

export const formatDateTime = (dateString: string | null): string => {
    if (!dateString) return "-";

    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        return "-";
    }
    return date.toLocaleString();
};

export const priorityColors: Record<TaskPriorityKey, string> = {
    P0: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    P1: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
    P2: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    P3: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    P4: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
}

export const getStatusColor = (status: TaskStatusKey) => {
    switch (status) {
        case "assigned":
            return "bg-gray-100 dark:bg-gray-800/50 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-700"
        case "in_progress":
            return "bg-blue-100 dark:bg-blue-800/50 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-700"
        case "submitted":
            return "bg-purple-100 dark:bg-purple-800/50 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-700"
        case "in_qa":
            return "bg-orange-100 dark:bg-orange-800/50 text-orange-800 dark:text-orange-200 border-orange-200 dark:border-orange-700"
        case "in_review":
            return "bg-orange-100 dark:bg-orange-800/50 text-orange-800 dark:text-orange-200 border-orange-200 dark:border-orange-700"
        case "completed":
            return "bg-green-100 dark:bg-green-800/50 text-green-800 dark:text-green-200 border-green-200 dark:border-green-700"
        case "cancelled":
            return "bg-red-100 dark:bg-red-800/50 text-red-800 dark:text-red-200 border-red-200 dark:border-red-700"
        case "on_hold":
            return "bg-yellow-100 dark:bg-yellow-800/50 text-yellow-800 dark:text-yellow-200 border-yellow-200 dark:border-yellow-700"
        default:
            return "bg-gray-100 dark:bg-gray-800/50 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-700"
    }
}

export type TaskArchiveFilter = 'active' | 'archived' | 'all';

export interface TaskFilter {
    archived?: TaskArchiveFilter;
    status?: string;
    priority?: string;
    client?: string;
    assignee?: string;
    department?: string;
    taskType?: string;
    created_at?: string;
    due_date?: string;
    overdue?: boolean | string;
    flagged?: boolean | string;
}

export interface ChecklistReportFilter {
    status?: string;
    priority?: string;
    client?: string;
    assignee?: string;
    department?: string;
    taskType?: string;
    created_at?: string;
    due_date?: string;
}
export interface UserTaskReportFilter {
    created_at?: string;
}
