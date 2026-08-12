import { Task } from "@/types/task";
import { formatDateForReport, TASK_STATUSES } from "@/types/taskenums";

// --- Types ---
export interface ExportColumn {
    label: string;
}

export interface TransformedData {
    headers: string[];
    flatData: (string | number)[][];
    groupedData: Record<string, (string | number)[][]>;
}

// --- 1. Main Task Report Mapper ---
export const mapTaskReport = (tasks: Task[], columns: ExportColumn[]): TransformedData => {
    return genericMapper(tasks, columns, (task, label) => {
        switch (label) {
            case 'Task ID': return task.id;
            case 'Task Title': case 'Title': return task.title || '';
            case 'Type': return task.type?.name || '-';
            case 'Priority': return task.priority || '-';
            // ... add specific standard task mappings
            default: return getCommonValue(task, label);
        }
    });
};

// --- 2. Blocker Report Mapper ---
export const mapBlockerReport = (tasks: Task[], columns: ExportColumn[]): TransformedData => {
    return genericMapper(tasks, columns, (task, label) => {
        // Blocker report has special text wrapping logic
        if (label === 'Blocker Text') {
            const txt = task.blocker_text || (task.is_blocked ? 'Blocked' : '-');
            return txt.length > 60 ? txt.match(/.{1,60}/g)?.join("\n") || txt : txt;
        }
        return getCommonValue(task, label);
    });
};

// --- 3. Checklist Report Mapper ---
export const mapChecklistReport = (tasks: Task[], columns: ExportColumn[]): TransformedData => {
    return genericMapper(tasks, columns, (task, label) => {
        // Checklist might have specific needs, e.g., QA/Reviewer fields
        switch (label) {
            case 'QA By': return task.qa_reviewer?.name || '-';
            case 'Review By': return task.approver?.name || '-';
            default: return getCommonValue(task, label);
        }
    });
};

// --- internal Helpers ---

/**
 * Shared logic to loop through tasks, group by department, and handle "Sr No".
 */
const genericMapper = (
    tasks: Task[],
    columns: ExportColumn[],
    valueResolver: (task: Task, label: string) => string | number
): TransformedData => {

    const exportColumns = columns.filter(c => c.label !== 'Actions' && c.label !== 'Sr No');
    const headers = ['Sr No', ...exportColumns.map(c => c.label)];

    const groupedData: Record<string, (string | number)[][]> = {};
    const flatData: (string | number)[][] = [];

    // Group by Department
    const groups = tasks.reduce<Record<string, Task[]>>((acc, task) => {
        const deptName = task.type?.department?.name || 'Unassigned';
        if (!acc[deptName]) acc[deptName] = [];
        acc[deptName].push(task);
        return acc;
    }, {});

    Object.entries(groups).forEach(([deptName, taskList]) => {
        let srNo = 1;

        // Add Header Row for Excel
        flatData.push([`${deptName} (${taskList.length})`, ...Array(headers.length - 1).fill('')]);

        const rows = taskList.map(task => {
            const row: (string | number)[] = [srNo++];
            exportColumns.forEach(col => {
                row.push(valueResolver(task, col.label));
            });
            return row;
        });

        groupedData[deptName] = rows;
        flatData.push(...rows);
    });

    return { headers, flatData, groupedData };
}

/**
 * Common field mappings used across all reports
 */
const getCommonValue = (task: Task, label: string): string | number => {
    switch (label) {
        case 'Received Date': case 'Created Date': case 'created_at': return formatDateForReport(task.created_at) || '';
        case 'Task Title': case 'Title': return task.title || '';
        case 'Client': return task.client?.name || '-';
        case 'Project Manager': return task.client?.team?.lead?.name || '-';
        case 'Count': return `${task.current_count ?? 0} / ${task.target_count ?? '0'}`;
        case 'Status': return TASK_STATUSES[task.status] || task.status;
        case 'Description': return task.description || '-';
        case 'Due Date': return formatDateForReport(task.due_date) || '-';
        case 'Completed On': return task.completed_at ? formatDateForReport(task.completed_at) : '-';
        case 'Assignee': return task.assignee?.name || '-';
        case 'Blocker Text': return task.blocker_text || (task.is_blocked ? 'Blocked' : '-');
        default: return '-';
    }
}
