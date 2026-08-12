import { Task } from "@/types/task";
import { formatDate, TASK_STATUSES, TASK_PRIORITIES } from "@/types/taskenums";
import { TransformedExportData } from "@/lib/export-utils";

export interface TaskTableExportColumn {
    label: string;
    sortKey?: keyof Task | string;
}

/**
 * Transforms task table data for export.
 * Simple flat export without department grouping.
 */
export const transformTaskTableDataForExport = (
    tasksToExport: Task[],
    columns: TaskTableExportColumn[]
): TransformedExportData => {
    // Filter out Actions column if present
    const headers = columns.filter(c => c.label !== 'Actions').map(c => c.label);

    const data: (string | number)[][] = tasksToExport.map((task, index) => {
        return headers.map(header => {
            switch (header) {
                case 'Task ID':
                    return task.id?.toString() || '';
                case 'Created Date':
                    return formatDate(task.created_at) || '';
                case 'Title':
                    return task.title || '';
                case 'Type':
                    return task.type?.name || '';
                case 'Client':
                    return task.client?.name || '-';
                case 'Status':
                    return TASK_STATUSES[task.status] || task.status;
                case 'Priority':
                    return TASK_PRIORITIES[task.priority] || task.priority;
                case 'Assignee':
                    return task.assignee?.name || '-';
                case 'Due Date':
                    return formatDate(task.due_date) || '-';
                case 'Completed On':
                    return task.completed_at ? formatDate(task.completed_at) : '-';
                default:
                    return '-';
            }
        });
    });

    return { headers, data, allTasks: tasksToExport };
};
