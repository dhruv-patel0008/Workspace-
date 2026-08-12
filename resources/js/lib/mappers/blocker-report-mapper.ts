import { Task } from "@/types/task";
import { formatDateForReport, TASK_STATUSES } from "@/types/taskenums";
import { TransformedExportData } from "@/lib/export-utils";

export interface BlockerExportColumn {
    label: string;
    sortKey?: keyof Task | 'serial' | 'count_target' | 'blocker_text' | 'project_manager';
    width?: string;
}

/**
 * Transforms task data specifically for the Blocker Text Report export.
 * Handles Project Manager column conditionally based on its presence in the input columns.
 */
export const transformBlockerDataForExport = (
    tasksToExport: Task[],
    columns: BlockerExportColumn[]
): TransformedExportData => {
    // Get headers, excluding 'Sr No' and 'Actions'
    const headers = columns
        .filter(c => c.label !== 'Actions' && c.label !== 'Sr No')
        .map(c => c.label);

    // Format Blocker Text to wrap in Excel (max 60 chars per line)
    const formatBlockerTextForExcel = (text: string | null) => {
        if (!text) return '-';
        const maxLength = 60;
        const regex = new RegExp(`.{1,${maxLength}}`, "g");
        return text.match(regex)?.join("\n") || text;
    };

    // Group by Department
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

        data.push([`${deptName} (${taskList.length})`, ...Array(TOTAL_COLUMNS - 1).fill('')]);

        taskList.forEach(task => {
            const row: (string | number)[] = [];

            row.push(srNo++);

            headers.forEach(header => {
                switch (header) {
                    case 'Blocker Text':
                        row.push(formatBlockerTextForExcel(task.blocker_text));
                        break;
                    case 'Received Date':
                        row.push(formatDateForReport(task.created_at) || '');
                        break;
                    case 'Task Title':
                        row.push(task.title || '');
                        break;
                    case 'Client':
                        row.push(task.client?.name || '-');
                        break;
                    case 'Project Manager':
                        row.push(task.client?.team?.lead?.name || '-');
                        break;
                    case 'Count':
                        row.push(`${task.current_count ?? 0} / ${task.target_count ?? '0'}`);
                        break;
                    case 'Status':
                        row.push(TASK_STATUSES[task.status] || task.status);
                        break;
                    case 'Description':
                        row.push(task.description || '-');
                        break;
                    case 'Due Date':
                        row.push(formatDateForReport(task.due_date) || '-');
                        break;
                    case 'Completed On':
                        row.push(task.completed_at ? formatDateForReport(task.completed_at) : '-');
                        break;
                    case 'Assignee':
                        row.push(task.assignee?.name || '-');
                        break;
                    case 'QA By':
                        row.push(task.qa_reviewer?.name || '-');
                        break;
                    case 'Review By':
                        row.push(task.approver?.name || '-');
                        break;
                    default:
                        row.push('-');
                }
            });

            data.push(row);
        });
    });

    return { headers: ['Sr No', ...headers], data, allTasks: tasksToExport };
};
