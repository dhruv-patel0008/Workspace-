import { Task } from "@/types/task";
import { formatDateForReport, TASK_STATUSES } from "@/types/taskenums";
import { TransformedExportData } from "@/lib/export-utils";

export interface ChecklistExportColumn {
    label: string;
    sortKey?: keyof Task | 'serial' | 'count_target' | 'qa_by' | 'review_by' | 'blocker_text' | 'completed_on';
}

/**
 * Transforms checklist report task data for export.
 * Groups data by department and generates header rows for departments.
 */
export const transformChecklistDataForExport = (
    tasksToExport: Task[],
    columns: ChecklistExportColumn[]
): TransformedExportData => {
    // Get headers, excluding the 'Actions' column
    const headers = columns.filter(c => c.label !== 'Actions' && c.label !== 'Sr No').map(c => c.label);

    const groupedExportData = tasksToExport.reduce<Record<string, Task[]>>((acc, task) => {
        const deptName = task.type?.department?.name || 'Unassigned';
        if (!acc[deptName]) acc[deptName] = [];
        acc[deptName].push(task);
        return acc;
    }, {});

    const data: (string | number)[][] = [];
    const TOTAL_COLUMNS = headers.length + 1; // +1 for Sr No

    Object.entries(groupedExportData).forEach(([deptName, taskList]) => {
        let srNo = 1;

        // Add Department Row
        data.push([`${deptName}`, ...Array(TOTAL_COLUMNS - 1).fill('')]);

        taskList.forEach(task => {
            const row: (string | number)[] = [
                srNo++,
                formatDateForReport(task.created_at) || '',
                task.title || '',
                task.client?.name || '-',
                `${task.current_count ?? 0} / ${task.target_count ?? 'N/A'}`,
                TASK_STATUSES[task.status] || task.status,
                task.description?.substring(0, 100) || '-',
                formatDateForReport(task.due_date) || '-',
                task.completed_at ? formatDateForReport(task.completed_at) : '-',
                task.blocker_text || (task.is_blocked ? 'Blocked' : '-'),
                task.assignee?.name || '-',
                task.qa_reviewer?.name || '-',
                task.approver?.name || '-',
            ];
            data.push(row);
        });
    });

    return { headers: ['Sr No', ...headers], data, allTasks: tasksToExport };
};
