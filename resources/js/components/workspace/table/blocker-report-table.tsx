import React, { useCallback, useEffect, useState, forwardRef, useImperativeHandle } from "react"
import { User } from "@/types";
import { Department } from "@/types/workspace"
import { Button } from "@/components/ui/button"
import { AlertCircle, ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, FileSpreadsheet, RefreshCw } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Task, TaskType } from "@/types/task"
import { formatDateForReport, getStatusColor, TASK_STATUSES, TaskStatusKey, ChecklistReportFilter } from "@/types/taskenums"
import { Badge } from "@/components/ui/badge"
import { getDisplayTaskId } from "@/lib/task-util"
import { debounce } from "lodash"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { exportToExcel, exportToCSV, exportToPDF } from '@/lib/export-utils';
import { transformBlockerDataForExport } from '@/lib/mappers/blocker-report-mapper';
import IndeterminateBar from "@/components/ui/indeterminate-bar";
import BlockerReportFilters from "../filter/blocker-report-filters"

interface ReportTaskFilter extends ChecklistReportFilter {
    department_id?: string | number;
    department?: string | number;
    project_manager?: string | number;
    taskType?: string | number;
}

interface TaskSort {
    sort: string
    dir: "asc" | "desc"
}

interface BlockerReportTableProps {
    departments: Department[];
    taskTypes: TaskType[];
    onRefreshStateChange?: (loading: boolean) => void;
    onLastUpdatedChange?: (date: Date) => void;
    loadingBar?: React.ReactNode;
    user: User;
}

interface GroupedTask {
    department_name: string;
    tasks: Task[];
}

export interface BlockerReportTableHandle {
    refresh: () => void;
}

const BlockerReportTable = forwardRef<BlockerReportTableHandle, BlockerReportTableProps>(({
    departments,
    taskTypes,
    onRefreshStateChange,
    onLastUpdatedChange,
    loadingBar,
    user
}, ref) => {

    const getLast30DaysJson = (): string => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 30);

        return JSON.stringify({
            from: start.toISOString().split('T')[0],
            to: end.toISOString().split('T')[0]
        });
    };

    const [searchTerm, setSearchTerm] = useState("")
    const [tasks, setTasks] = useState<Task[]>([])
    const [isLoading, setIsLoading] = useState(false);

    const [taskFilter, setTaskFilter] = useState<ReportTaskFilter>({
        created_at: getLast30DaysJson(),
        department: "all",
    } as ReportTaskFilter)

    const [sort, setSort] = useState<TaskSort>({ sort: "created_at", dir: "desc" })
    const [pageSize, setPageSize] = useState<number>(500)
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [totalPages, setTotalPages] = useState<number>(1)
    const [totalTasks, setTotalTasks] = useState<number>(0)
    const [isExporting, setIsExporting] = useState<boolean>(false)

    // --- Permission Logic (Fixed) ---
    const showProjectManager = React.useMemo(() => {
        const targetPermission = 'reports.blocker_report_all_view';

        // Cast to any to safely access permissions since your console shows it exists directly on user
        const permissions = (user as any).permissions;

        if (Array.isArray(permissions)) {
            // Direct string match (matches your console output)
            if (permissions.includes(targetPermission)) {
                return true;
            }
            // Fallback for object structure (rare but safe to keep)
            if (permissions.some((p: any) => p?.name === targetPermission)) {
                return true;
            }
        }

        return false;
    }, [user]);

    const columns: { label: string, sortKey?: keyof Task | 'serial' | 'count_target' | 'blocker_text' | 'project_manager', width?: string }[] = [
        { label: 'Sr No', sortKey: 'serial', width: 'w-[50px]' },
        { label: 'Blocker Text', sortKey: 'blocker_text', width: 'w-[400px]' },
        { label: 'Received Date', sortKey: 'created_at', width: 'w-[120px]' },
        { label: 'Task Title', sortKey: 'title', width: 'w-[250px]' },
        { label: 'Client', sortKey: 'client_id', width: 'w-[180px]' },
        ...(showProjectManager ? [{ label: 'Project Manager', sortKey: 'project_manager' as const, width: 'w-[180px]' }] : []),
        { label: 'Count', sortKey: 'count_target', width: 'w-[100px]' },
        { label: 'Status', sortKey: 'status', width: 'w-[120px]' },
        { label: 'Description', sortKey: 'description', width: 'w-[300px]' },
        { label: 'Due Date', sortKey: 'due_date', width: 'w-[120px]' },
        { label: 'Completed On', sortKey: 'completed_at', width: 'w-[120px]' },
        { label: 'Assignee', sortKey: 'assignee_id', width: 'w-[180px]' },
    ]
    const COLUMNS_COUNT = columns.length;

    const getGroupedTasks = (): GroupedTask[] => {
        if (!tasks.length) return [];
        const groups = tasks.reduce<Record<string, Task[]>>((acc, task) => {
            const departmentId = task.type?.department?.id ?? 'none';
            if (!acc[departmentId]) acc[departmentId] = [];
            acc[departmentId].push(task);
            return acc;
        }, {});

        return Object.entries(groups).map(([id, taskList]) => {
            const department = departments.find(d => d.id.toString() === id.toString());
            return {
                department_name: department?.name || 'Unassigned Department',
                tasks: taskList
            };
        });
    }
    const groupedTasks = getGroupedTasks();

    const getStatusBadge = (status: TaskStatusKey) => (
        <Badge variant="outline" className={getStatusColor(status)}>{TASK_STATUSES[status]}</Badge>
    )

    const fetchTasksData = async (
        q: string,
        currentSort: TaskSort,
        currentFilter: ReportTaskFilter,
        pSize: number,
        page: number
    ) => {
        setIsLoading(true);
        if (onRefreshStateChange) onRefreshStateChange(true);

        // REMOVED: qaReviewer,approver from relations to optimize
        const relations = 'assignee,client,type.department';
        const u = new URL(route("api.blocker.index", { with: relations }), window.location.origin);

        u.searchParams.set("q", q);
        u.searchParams.set("dir", currentSort.dir);
        u.searchParams.set("sort", currentSort.sort);
        u.searchParams.set("per_page", pSize.toString());
        u.searchParams.set("page", page.toString());

        Object.entries(currentFilter).forEach(([key, val]) => {
            if (val !== "all" && val !== undefined && val !== null) {
                u.searchParams.set(key, val.toString());
            }
        });

        try {
            const res = await fetch(u);
            const response = await res.json();
            setTasks(response.data);
            setTotalPages(response.last_page ?? 1);
            setTotalTasks(response.total ?? 0);
            if (onLastUpdatedChange) onLastUpdatedChange(new Date());
        } catch (err) {
            console.error(err);
            toast.error("Failed to fetch blocker report");
        } finally {
            setIsLoading(false);
            if (onRefreshStateChange) onRefreshStateChange(false);
        }
    };

    const debouncedFetch = useCallback(
        debounce((q, sort, filter, size, page) => fetchTasksData(q, sort, filter, size, page), 500),
        []
    );

    useImperativeHandle(ref, () => ({
        refresh: () => fetchTasksData(searchTerm, sort, taskFilter, pageSize, currentPage)
    }));

    useEffect(() => {
        debouncedFetch(searchTerm, sort, taskFilter, pageSize, currentPage);
        return debouncedFetch.cancel;
    }, [searchTerm, sort, taskFilter, currentPage, pageSize, debouncedFetch]);

    // --- Export Logic ---
    const handleExport = async (format: 'excel' | 'csv' | 'pdf') => {
        if (isExporting) return;
        setIsExporting(true);
        try {
            // REMOVED: qaReviewer,approver
            const relations = 'assignee,client,type.department';
            const u = new URL(route("api.blocker.index", { with: relations }), window.location.origin);
            u.searchParams.set("q", searchTerm);
            u.searchParams.set("sort", sort.sort);
            u.searchParams.set("dir", sort.dir);
            u.searchParams.set("per_page", '100000');

            Object.entries(taskFilter).forEach(([key, val]) => {
                if (val !== "all" && val !== undefined && val !== null) u.searchParams.set(key, val.toString());
            });

            const res = await fetch(u);
            const response = await res.json();
            const allTasks = response.data || [];

            if (!allTasks.length) {
                toast.warning("No data found for export.");
                return;
            }

            // Transform data using the external utility
            const { headers, data, allTasks: tasksForPdf } = transformBlockerDataForExport(allTasks, columns);
            const filename = "blocker_text_report";

            if (format === 'excel') exportToExcel(data, headers, filename);
            else if (format === 'csv') exportToCSV(data, headers, filename);
            else if (format === 'pdf') await exportToPDF(data, headers, tasksForPdf, filename);
        } catch (error) {
            console.error(error);
            toast.error('Export failed.');
        } finally {
            setIsExporting(false);
        }
    }

    const handleSortChange = (newSort: string | undefined) => {
        if (!newSort || ['serial', 'count_target'].includes(newSort)) return;
        setSort(prev => ({
            sort: newSort,
            dir: prev.sort === newSort && prev.dir === "desc" ? "asc" : "desc",
        }))
    }

    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalTasks);
    const pageRangeDisplay = totalTasks > 0 ? `${startIndex}-${endIndex}` : '0';

    return (
        <div className="space-y-4">
            <BlockerReportFilters
                taskFilter={taskFilter}
                setTaskFilter={(f) => setTaskFilter(prev => ({ ...prev, ...f }))}
                departments={departments}
                taskTypes={taskTypes}
            />

            <Card className="p-0 border shadow-sm">
                <CardContent className="p-0">
                    <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <span>Show:</span>
                                <Select value={pageSize.toString()} onValueChange={(v) => { setPageSize(Number(v)); setCurrentPage(1); }}>
                                    <SelectTrigger className="w-20 h-8"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {[25, 50, 100, 200, 500].map(size => (
                                            <SelectItem key={size} value={size.toString()}>{size}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <span>per page</span>
                            </div>

                            <Button variant="outline" size="sm" onClick={() => handleExport('excel')} disabled={isExporting || totalTasks === 0}>
                                <FileSpreadsheet className="h-4 w-4 mr-1" />
                                {isExporting ? 'Exporting...' : 'Export to Excel'}
                            </Button>
                        </div>

                        <div className="relative w-full sm:w-[250px]">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input
                                placeholder="Search blocker text or title..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 h-9"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto border-t">
                        {loadingBar ?? (isLoading ? <IndeterminateBar /> : null)}
                        <Table className="table-fixed w-full">
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    {columns.map((column, index) => (
                                        <TableHead
                                            key={index}
                                            className={`whitespace-nowrap ${(column as any).width || ''} ${column.sortKey && !['serial', 'count_target'].includes(column.sortKey) ? "cursor-pointer hover:bg-muted" : ""}`}
                                            onClick={() => handleSortChange(column.sortKey as string)}
                                        >
                                            <div className="flex items-center gap-1">
                                                {column.label}
                                                {column.sortKey && sort.sort === column.sortKey && (
                                                    sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                                                )}
                                            </div>
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>

                            <TableBody>
                                {isLoading && tasks.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={COLUMNS_COUNT} className="text-center py-8 text-muted-foreground">
                                            <RefreshCw className="animate-spin h-4 w-4 inline mr-2" /> Loading...
                                        </TableCell>
                                    </TableRow>
                                ) : tasks.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={COLUMNS_COUNT} className="text-center py-8 text-muted-foreground">
                                            No blocker text tasks found
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    groupedTasks.map((group) => (
                                        <React.Fragment key={`group-${group.department_name}`}>
                                            <TableRow className="bg-secondary/30 font-semibold">
                                                <TableCell colSpan={COLUMNS_COUNT} className="py-2 text-foreground/80">
                                                    {group.department_name} ({group.tasks.length})
                                                </TableCell>
                                            </TableRow>

                                            {group.tasks.map((task, index) => (
                                                <TableRow key={task.id} className="hover:bg-muted/30">
                                                    <TableCell className="font-medium ">{index + 1}</TableCell>
                                                    <TableCell>
                                                        <div className="p-2 bg-red-50 text-red-700 rounded-md border border-red-200 font-medium whitespace-pre-wrap break-words">
                                                            {task.blocker_text}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="whitespace-nowrap ">{formatDateForReport(task.created_at)}</TableCell>
                                                    <TableCell className="max-w-[250px]">
                                                        <div className="flex items-center gap-1">
                                                            {task.is_blocked && <AlertCircle className="h-3 w-3 text-red-500 shrink-0" />}
                                                            <span className="truncate font-medium text-sm" title={task.title}>{task.title}</span>
                                                        </div>
                                                        <div className="text-[10px] text-muted-foreground mt-0.5">
                                                            ID: {getDisplayTaskId(task.id)}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="">{task.client?.name || '-'}</TableCell>

                                                    {showProjectManager && (
                                                        <TableCell className="whitespace-nowrap">
                                                            {task.client?.team?.lead?.name || '-'}
                                                        </TableCell>
                                                    )}

                                                    <TableCell className=" font-mono">
                                                        {task.current_count ?? 0} / {task.target_count ?? 0}
                                                    </TableCell>
                                                    <TableCell>{getStatusBadge(task.status)}</TableCell>
                                                    <TableCell className="max-w-[200px]">
                                                        <div className="truncate  text-muted-foreground" title={task.description || ''}>
                                                            {task.description || '-'}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="whitespace-nowrap ">{formatDateForReport(task.due_date)}</TableCell>
                                                    <TableCell className="whitespace-nowrap ">{task.completed_at ? formatDateForReport(task.completed_at) : '-'}</TableCell>
                                                    <TableCell className="">{task.assignee?.name || '-'}</TableCell>
                                                    {/* REMOVED: QA By and Review By cells */}
                                                </TableRow>
                                            ))}
                                        </React.Fragment>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {totalPages > 0 && (
                        <div className="flex items-center justify-between p-4 border-t">
                            <div className=" text-muted-foreground">
                                Showing {pageRangeDisplay} of {totalTasks} tasks
                            </div>
                            <div className="flex items-center gap-1">
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1}>
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <div className="text-sm font-medium px-2">
                                    Page {currentPage} / {totalPages}
                                </div>
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages}>
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>
                                    <ChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
});

export default BlockerReportTable;
