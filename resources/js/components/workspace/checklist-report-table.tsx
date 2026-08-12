import React, { useCallback, useEffect, useState, forwardRef, useImperativeHandle } from "react"
import { Department } from "@/types/workspace"
import { router, usePage } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal, Search, FileSpreadsheet, RefreshCw } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Task, TaskType } from "@/types/task"
import { formatDateForReport, getStatusColor, TASK_STATUSES, TaskStatusKey, TaskFilter, ChecklistReportFilter } from "@/types/taskenums"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { getDisplayTaskId } from "@/lib/task-util"
import { debounce } from "lodash"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import TaskStatusDialog from "./task-status-dialog"
import { toast } from "sonner"
import { SharedData } from "@/types"
import useAuth from "@/hooks/use-auth"
import TaskFilters from "./task-filters"
import { exportToExcel, exportToCSV, exportToPDF } from '@/lib/export-utils';
import { transformChecklistDataForExport } from '@/lib/mappers/checklist-report-mapper';
import IndeterminateBar from "@/components/ui/indeterminate-bar";

interface ReportTaskFilter extends ChecklistReportFilter {
    department_id: string | number;
}
interface TaskSort {
    sort: string
    dir: "asc" | "desc"
}
interface ChecklistReportTableProps {
    departments: Department[];
    taskTypes: TaskType[];
    enableFilters?: boolean;
    defaultFilters?: ChecklistReportFilter;
    onRefreshStateChange?: (loading: boolean) => void;
    onLastUpdatedChange?: (date: Date) => void;
    loadingBar?: React.ReactNode;
}

interface GroupedTask {
    department_name: string;
    tasks: Task[];
}

export interface ChecklistReportTableHandle {
    refresh: () => void;
}

const ChecklistReportTable = forwardRef<ChecklistReportTableHandle, ChecklistReportTableProps>(({
    departments,
    taskTypes,
    enableFilters = true,
    defaultFilters,
    onRefreshStateChange,
    onLastUpdatedChange,
    loadingBar
}, ref) => {

    const getYesterdayDateString = (): string => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yyyy = yesterday.getFullYear();
        const mm = String(yesterday.getMonth() + 1).padStart(2, '0');
        const dd = String(yesterday.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    };
    const yesterdayDateString = getYesterdayDateString();
    const defaultDateRangeJson = JSON.stringify({
        from: yesterdayDateString,
        to: yesterdayDateString,
    });
    const { can } = useAuth();
    const [searchTerm, setSearchTerm] = useState("")
    const [tasks, setTasks] = useState<Task[]>([])
    // Local loading state for the table body spinner
    const [isLoading, setIsLoading] = useState(false);
    const [taskFilter, setTaskFilter] = useState<ReportTaskFilter>({
        ...defaultFilters,
        department_id: "all",
        created_at: defaultDateRangeJson,
    } as ReportTaskFilter)
    const [sort, setSort] = useState<TaskSort>({
        sort: "created_at",
        dir: "desc",
    })
    const [pageSize, setPageSize] = useState<number>(500)
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [totalPages, setTotalPages] = useState<number>(1)
    const [totalTasks, setTotalTasks] = useState<number>(0)
    const [menuOpenId, setMenuOpenId] = useState<string>()
    const [selectedTask, setSelectedTask] = useState<Task>()
    const [statusModalOpen, setStatusModalOpen] = useState<boolean>(false)
    const [isExporting, setIsExporting] = useState<boolean>(false)
    const { auth } = usePage<SharedData>().props;

    const COLUMNS_COUNT = 14;

    const columns: { label: string, sortKey?: keyof Task | 'serial' | 'count_target' | 'qa_by' | 'review_by' | 'blocker_text' | 'completed_on' }[] = [
        { label: 'Sr No', sortKey: 'serial' },
        { label: 'Task Received Date', sortKey: 'created_at' },
        { label: 'Task Title', sortKey: 'title' },
        { label: 'Client', sortKey: 'client_id' },
        { label: 'Count', sortKey: 'count_target' },
        { label: 'Status', sortKey: 'status' },
        { label: 'Description', sortKey: 'description' },
        { label: 'Due Date', sortKey: 'due_date' },
        { label: 'Completed On', sortKey: 'completed_at' },
        { label: 'Blocker Text', sortKey: 'blocker_text' },
        { label: 'Assignee', sortKey: 'assignee_id' },
        { label: 'QA By', sortKey: 'qa_review_by' },
        { label: 'Review By', sortKey: 'approved_by' },
        { label: 'Actions' },
    ]

    const getGroupedTasks = (): GroupedTask[] => {
        if (!tasks.length) return [];

        const groups = tasks.reduce<Record<number | string, Task[]>>((acc, task) => {
            const departmentId = task.type?.department?.id ?? 'none';
            if (!acc[departmentId]) {
                acc[departmentId] = [];
            }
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

    // --- Data Fetching Logic ---

    // 1. The Core Fetch Function (Not Debounced)
    const fetchTasksData = async (
        q: string,
        currentSort: TaskSort,
        currentFilter: ReportTaskFilter,
        pSize: number,
        page: number
    ) => {
        setIsLoading(true);
        if (onRefreshStateChange) onRefreshStateChange(true);

        const relations = 'assignee,client,qaReviewer,approver,type.department';
        const u = new URL(route("api.checklist.index", { with: relations }), window.location.origin);

        u.searchParams.set("q", q);
        u.searchParams.set("dir", currentSort.dir);
        u.searchParams.set("sort", currentSort.sort); // Ensure sort key is passed
        u.searchParams.set("per_page", pSize.toString());
        u.searchParams.set("page", page.toString());

        Object.entries(currentFilter).forEach(([key, val]) => {
            if (val !== "all" && val !== undefined && val !== null && key !== "tags") {
                u.searchParams.set(key.toString(), val.toString());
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
            console.error("Error fetching tasks:", err);
            toast.error("Failed to fetch checklist report");
        } finally {
            setIsLoading(false);
            if (onRefreshStateChange) onRefreshStateChange(false);
        }
    };

    // 2. Debounced Version for Filter/Search Changes
    const debouncedFetch = useCallback(
        debounce((q, currentSort, currentFilter, pSize, page) => {
            fetchTasksData(q, currentSort, currentFilter, pSize, page);
        }, 500),
        [] // Empty dependency array as we pass all needed vars as args
    );

    // 3. Expose Refresh Method to Parent
    useImperativeHandle(ref, () => ({
        refresh: () => {
            // Bypass debounce for manual refresh
            fetchTasksData(searchTerm, sort, taskFilter, pageSize, currentPage);
        }
    }));

    // 4. Trigger Fetch on Dependency Change
    useEffect(() => {
        debouncedFetch(searchTerm, sort, taskFilter, pageSize, currentPage);
        return debouncedFetch.cancel;
    }, [searchTerm, sort, taskFilter, currentPage, pageSize, debouncedFetch]);


    // --- Export Logic ---
    const fetchExportData = async (filter: ReportTaskFilter): Promise<Task[]> => {
        const relations = 'assignee,client,qaReviewer,approver,type.department';
        const u = new URL(route("api.checklist.index", { with: relations }), window.location.origin);

        u.searchParams.set("q", searchTerm);
        u.searchParams.set("sort", sort.sort);
        u.searchParams.set("dir", sort.dir);
        u.searchParams.set("per_page", '100000');
        u.searchParams.set("page", '1');

        Object.entries(filter).forEach(([key, val]) => {
            if (val !== "all" && val !== undefined && val !== null && key !== "tags") {
                u.searchParams.set(key.toString(), val.toString());
            }
        });

        try {
            const res = await fetch(u);
            const response = await res.json();
            return response.data || [];
        } catch (err) {
            console.error("Error fetching export tasks:", err);
            toast.error("Failed to fetch all data for export.");
            return [];
        }
    }

    const handleExport = async (format: 'excel' | 'csv' | 'pdf') => {
        if (isExporting) return;
        setIsExporting(true);

        try {
            const allTasks = await fetchExportData(taskFilter);

            if (allTasks.length === 0) {
                toast.warning("No data found for export.");
                setIsExporting(false);
                return;
            }

            const { headers, data, allTasks: tasksForPdf } = transformChecklistDataForExport(allTasks, columns);
            const filename = "checklist_report";

            switch (format) {
                case 'excel':
                    exportToExcel(data, headers, filename);
                    break;
                case 'csv':
                    exportToCSV(data, headers, filename);
                    break;
                case 'pdf':
                    await exportToPDF(data, headers, tasksForPdf, filename);
                    break;
            }
        } catch (error) {
            console.error('Export error:', error);
            toast.error('Export failed. Please try again.');
        } finally {
            setIsExporting(false);
        }
    }

    const handleSortChange = (newSort: TaskSort["sort"] | undefined) => {
        if (!newSort || ['serial', 'count_target', 'blocker_text'].includes(newSort)) return;

        setSort((prev) => ({
            sort: newSort,
            dir: prev.sort === newSort && prev.dir === "desc" ? "asc" : "desc",
        }))
    }

    const getStatusBadge = (status: TaskStatusKey) => {
        return <Badge variant="outline" className={getStatusColor(status)}>{TASK_STATUSES[status]}</Badge>
    }

    const onNavigateToView = (taskId: Number) => {
        router.visit(route('tasks.show', { task: taskId }))
    }

    const onNavigateToEdit = (taskId: Number) => {
        if (!can('tasks.edit_others')) {
            const task = tasks.find(t => t.id === taskId);
            if (task?.assignee_id !== auth.user.id) {
                return;
            }
        }
        router.visit(route('tasks.edit', { task: taskId }))
    }

    const [payload_status, setPayloadStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
    const handleStatusChange = (taskId: string, newStatus: TaskStatusKey) => {
        if (payload_status === "submitting") return;
        setPayloadStatus("submitting");

        router.post(route('tasks.change-status', taskId), { status: newStatus }, {
            onSuccess: () => {
                // Refresh list preserving filters
                fetchTasksData(searchTerm, sort, taskFilter, pageSize, currentPage);
                setPayloadStatus("success");
                setStatusModalOpen(false);
            },
            onError: (errors) => {
                toast.error('Something went wrong');
                setPayloadStatus("error");
            },
            onFinish: () => {
                setPayloadStatus("idle");
            }
        })
    }

    const onNavigateToStatusChange = (task: Task) => {
        setSelectedTask(task);
        setStatusModalOpen(true);
    }

    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalTasks);

    const pageRangeDisplay = totalTasks > 0
        ? `${startIndex}-${endIndex}`
        : tasks.length > 0 ? `1-${tasks.length}` : '0';


    return (
        <>
            {enableFilters && (
                <TaskFilters
                    taskFilter={taskFilter}
                    setTaskFilter={(newFilter: TaskFilter) => setTaskFilter((prev) => ({ ...prev, ...newFilter }))}
                    departments={departments}
                    taskTypes={taskTypes}
                />
            )}

            <Card className="p-0">
                <CardContent className="p-0">
                    <div className="p-4 flex items-center">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>Show:</span>
                            <Select
                                value={pageSize.toString()}
                                onValueChange={(value) => {
                                    setPageSize(Number(value))
                                    setCurrentPage(1)
                                }}
                            >
                                <SelectTrigger className="w-20 h-8">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="25">25</SelectItem>
                                    <SelectItem value="50">50</SelectItem>
                                    <SelectItem value="100">100</SelectItem>
                                    <SelectItem value="200">200</SelectItem>
                                    <SelectItem value="500">500</SelectItem>
                                    <SelectItem value="1000">1000</SelectItem>
                                </SelectContent>
                            </Select>
                            <span>per page</span>
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleExport('excel')}
                                disabled={isExporting || totalTasks === 0}
                                title={`Export all ${totalTasks} tasks to Excel`}
                            >
                                <FileSpreadsheet className="h-4 w-4 mr-1" />
                                {isExporting ? 'Processing Excel...' : 'Export to Excel'}
                            </Button>
                        </div>

                        <div className="relative ml-auto w-[250px]">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input
                                placeholder="Search tasks..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        {loadingBar ?? (isLoading ? <IndeterminateBar /> : null)}
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    {columns.map((column, index) => (
                                        <TableHead
                                            key={index}
                                            className={column.sortKey && column.sortKey !== 'serial' && column.sortKey !== 'count_target' && column.sortKey !== 'blocker_text' ? "cursor-pointer hover:bg-muted/50" : ""}
                                            onClick={() => handleSortChange(column.sortKey && column.sortKey !== 'serial' && column.sortKey !== 'count_target' && column.sortKey !== 'blocker_text' ? column.sortKey as any : undefined)}
                                        >
                                            <div className="flex items-center min-w-[100px]">
                                                {column.label}
                                                {column.sortKey && column.sortKey !== 'serial' && column.sortKey !== 'count_target' && column.sortKey !== 'blocker_text' && sort.sort === column.sortKey && (
                                                    sort.dir === "asc" ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />
                                                )}
                                            </div>
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>

                            <TableBody>
                                {isLoading && tasks.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={COLUMNS_COUNT} className="text-center py-8">
                                            <div className="flex justify-center items-center gap-2 text-muted-foreground">
                                                <RefreshCw className="animate-spin h-4 w-4" /> Loading report data...
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : tasks.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={COLUMNS_COUNT}
                                            className="text-center py-8 text-muted-foreground"
                                        >
                                            No tasks found
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    groupedTasks.map((group) => (
                                        <React.Fragment key={`group-${group.department_name}`}>
                                            <TableRow key={`dept-${group.department_name}`} className="bg-muted hover:bg-muted/50 font-bold text-lg sticky top-0">
                                                <TableCell colSpan={COLUMNS_COUNT} className="py-2">
                                                    {group.department_name} ({group.tasks.length} tasks)
                                                </TableCell>
                                            </TableRow>

                                            {group.tasks.map((task, index) => (
                                                <TableRow key={task.id}>
                                                    <TableCell className="font-medium">{index + 1}</TableCell>
                                                    <TableCell>{formatDateForReport(task.created_at)}</TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center">
                                                            {task.is_blocked && <AlertCircle className="h-4 w-4 text-orange-500 mr-2" />}
                                                            <button
                                                                onClick={() => onNavigateToEdit(task.id)}
                                                                className="text-left hover:underline font-medium max-w-[200px] overflow-hidden text-ellipsis whitespace-nowrap"
                                                            >
                                                                {task.title}
                                                            </button>
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            ID: {getDisplayTaskId(task.id)}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>{task.client?.name || '-'}</TableCell>
                                                    <TableCell>
                                                        <span className="font-semibold">{task.current_count ?? 0}</span> / {task.target_count ?? 0}
                                                    </TableCell>
                                                    <TableCell>{getStatusBadge(task.status)}</TableCell>
                                                    <TableCell>
                                                        <div className="max-w-[150px] overflow-hidden text-ellipsis whitespace-nowrap">
                                                            {task.description || '-'}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>{formatDateForReport(task.due_date)}</TableCell>
                                                    <TableCell>{task.completed_at ? formatDateForReport(task.completed_at) : '-'}</TableCell>
                                                    <TableCell>{task.blocker_text || (task.is_blocked ? 'Blocked' : '-')}</TableCell>
                                                    <TableCell>{task.assignee?.name || '-'}</TableCell>
                                                    <TableCell>{task.qa_reviewer?.name || '-'}</TableCell>
                                                    <TableCell>{task.approver?.name || '-'}</TableCell>
                                                    <TableCell className="min-w-[50px]">
                                                        <DropdownMenu open={menuOpenId === task.id} onOpenChange={(open) => setMenuOpenId(open ? task.id : undefined)}>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="sm">
                                                                    <MoreHorizontal className="h-4 w-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem onClick={() => onNavigateToView(task.id)}>
                                                                    View
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem
                                                                    onSelect={(e) => {
                                                                        e.preventDefault();
                                                                        setMenuOpenId(undefined);
                                                                        setTimeout(() => {
                                                                            onNavigateToStatusChange(task);
                                                                        }, 50);
                                                                    }}
                                                                >
                                                                    Change Status
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </React.Fragment>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {totalPages > 0 && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages} |&nbsp;
                                {totalTasks > 0 ? (
                                    <>
                                        Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalTasks}</span> tasks
                                    </>
                                ) : (
                                    `Showing ${tasks.length} tasks`
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(1)}
                                    disabled={currentPage === 1}
                                    className="h-8 w-8 p-0"
                                >
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className="h-8 w-8 p-0"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>

                                <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                        let pageNumber
                                        if (totalPages <= 5) {
                                            pageNumber = i + 1
                                        } else if (currentPage <= 3) {
                                            pageNumber = i + 1
                                        } else if (currentPage >= totalPages - 2) {
                                            pageNumber = totalPages - 4 + i
                                        } else {
                                            pageNumber = currentPage - 2 + i
                                        }

                                        return (
                                            <Button
                                                key={pageNumber}
                                                variant={currentPage === pageNumber ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => setCurrentPage(pageNumber)}
                                                className="h-8 w-8 p-0"
                                            >
                                                {pageNumber}
                                            </Button>
                                        )
                                    })}
                                </div>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className="h-8 w-8 p-0"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(totalPages)}
                                    disabled={currentPage === totalPages}
                                    className="h-8 w-8 p-0"
                                >
                                    <ChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}

                </CardContent>
            </Card>

            <TaskStatusDialog
                task={selectedTask}
                modalOpen={statusModalOpen}
                setModelOpen={setStatusModalOpen}
                handleStatusChange={handleStatusChange}
            />
        </>
    )
});

export default ChecklistReportTable;
