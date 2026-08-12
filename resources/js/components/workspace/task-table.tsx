import { useCallback, useEffect, useState } from "react"
import { Department } from "@/types/workspace"
import { router, usePage } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Edit, Eye, Link, MoreHorizontal, Paperclip, Search, FileSpreadsheet, Flag } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Task, TaskType } from "@/types/task"
import { formatDate, getStatusColor, priorityColors, TASK_PRIORITIES, TASK_STATUSES, TaskFilter, TaskPriorityKey, TaskStatusKey } from "@/types/taskenums"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { getDisplayTaskId } from "@/lib/task-util"
import { debounce } from "lodash"
import TaskFilters from "./task-filters"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import TaskStatusDialog from "./task-status-dialog"
import { toast } from "sonner"
import { SharedData } from "@/types"
import useAuth from "@/hooks/use-auth"
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination"
import { exportToExcel, exportToCSV, exportToPDF } from '@/lib/export-utils';
import { transformTaskTableDataForExport } from '@/lib/mappers/task-table-mapper';
import IndeterminateBar from "@/components/ui/indeterminate-bar";

interface TaskSort {
    sort: string
    dir: "asc" | "desc"
}

interface TaskTableProps {
    departments: Department[];
    taskTypes: TaskType[];
    enableFilters?: boolean;
    defaultFilters?: TaskFilter;
    showArchiveToggle?: boolean;
}

export default function TaskTable({ departments, taskTypes, enableFilters = false, defaultFilters, showArchiveToggle = false }: TaskTableProps) {
    const { can } = useAuth();
    const [searchTerm, setSearchTerm] = useState("")
    const [tasks, setTasks] = useState<Task[]>([])
    const [taskFilter, setTaskFilter] = useState<TaskFilter>({
        archived: "active",
        ...defaultFilters
    })
    const [sort, setSort] = useState<TaskSort>({
        sort: "created_at",
        dir: "desc",
    })
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [totalPages, setTotalPages] = useState<number>(1)
    const [totalTasks, setTotalTasks] = useState<number>(0)
    const [menuOpenId, setMenuOpenId] = useState<string>()
    const [selectedTask, setSelectedTask] = useState<Task>()
    const [statusModalOpen, setStatusModalOpen] = useState<boolean>(false)
    const { auth } = usePage<SharedData>().props;
    const [isLoading, setIsLoading] = useState<boolean>(false)

    const [isExporting, setIsExporting] = useState<boolean>(false)
    const exportColumns: { label: string, sortKey?: keyof Task | string }[] = [
        { label: 'Task ID', sortKey: 'id' },
        { label: 'Created Date', sortKey: 'created_at' },
        { label: 'Title', sortKey: 'title' },
        { label: 'Type', sortKey: 'task_type_id' },
        { label: 'Client', sortKey: 'client_id' },
        { label: 'Status', sortKey: 'status' },
        { label: 'Priority', sortKey: 'priority' },
        { label: 'Assignee', sortKey: 'assignee_id' },
        { label: 'Due Date', sortKey: 'due_date' },
        { label: 'Completed On', sortKey: 'completed_at' },
    ]

    // create a debounced function that depends on inputs
    const debouncedFetch = useCallback(
        debounce(async (searchTerm: string, sort: TaskSort, taskFilter: TaskFilter, pageSize: number, currentPage: number) => {
            const u = new URL(route("api.tasks.index"), window.location.origin);

            u.searchParams.set("q", searchTerm);
            u.searchParams.set("sort", sort.sort);
            u.searchParams.set("dir", sort.dir);
            u.searchParams.set("per_page", pageSize.toString());
            u.searchParams.set("page", currentPage.toString());

            Object.entries(taskFilter).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val.toString() !== "all") {
                    u.searchParams.set(key.toString(), val.toString());
                }
            });

            try {
                setIsLoading(true);
                const res = await fetch(u);
                const response = await res.json();
                setTasks(response.data);
                setTotalPages(response.last_page ?? 1);
                setTotalTasks(response.total ?? 0);
            } catch (err) {
                console.error("Error fetching tasks:", err);
            } finally {
                setIsLoading(false);
            }
        }, 500),
        [] // important: debounce is created only once
    );

    // trigger fetch when dependencies change
    useEffect(() => {
        debouncedFetch(searchTerm, sort, taskFilter, pageSize, currentPage);

        // cleanup so debounce doesn’t call after unmount
        return debouncedFetch.cancel;
    }, [searchTerm, sort, taskFilter, currentPage, pageSize, debouncedFetch]);


    const fetchExportData = async (): Promise<Task[]> => {
        const u = new URL(route("api.tasks.index"), window.location.origin);

        u.searchParams.set("q", searchTerm);
        u.searchParams.set("sort", sort.sort);
        u.searchParams.set("dir", sort.dir);
        u.searchParams.set("per_page", "100000");

        Object.entries(taskFilter).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val.toString() !== "all") {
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
            const allTasks = await fetchExportData();

            if (allTasks.length === 0) {
                toast.warning("No data found for export.");
                setIsExporting(false);
                return;
            }

            const { headers, data, allTasks: tasksForPdf } = transformTaskTableDataForExport(allTasks, exportColumns);
            const filename = "tasks_export";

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


    const handleSortChange = (newSort: TaskSort["sort"]) => {
        setSort((prev) => ({
            sort: newSort,
            dir: prev.sort === newSort && prev.dir === "desc" ? "asc" : "desc",
        }))
    }

    const getSortIcon = (column: TaskSort["sort"]) => {
        if (sort.sort !== column) {
            return <ArrowUpDown className="ml-2 h-4 w-4" />
        }
        return sort.dir === "asc" ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />
    }

    const getStatusBadge = (status: TaskStatusKey) => {
        return <Badge variant="outline" className={getStatusColor(status)}>{TASK_STATUSES[status]}</Badge>
    }

    const getPriorityBadge = (priority: TaskPriorityKey) => {
        const colors = priorityColors
        return <Badge className={colors[priority]}>{TASK_PRIORITIES[priority]}</Badge>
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

    const onNavigateToStatusChange = (task: Task) => {
        setSelectedTask(task);
        setStatusModalOpen(true);
    }

    const onToggleFlag = (task: Task) => {
        router.post(route('tasks.toggle-flag', task.id), {}, {
            preserveScroll: true,
            onSuccess: () => {
                setTaskFilter({ ...taskFilter });
            },
            onError: () => {
                toast.error('Something went wrong');
            },
        })
    }

    const [payload_status, setPayloadStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
    const handleStatusChange = (taskId: string, newStatus: TaskStatusKey) => {
        if (payload_status === "submitting") return;
        setPayloadStatus("submitting");

        router.post(route('tasks.change-status', taskId), { status: newStatus }, {
            onSuccess: () => {
                setTaskFilter({ ...taskFilter });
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

    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalTasks);
    // Determine the display string for the range
    const pageRangeDisplay = totalTasks > 0
        ? `${startIndex}-${endIndex}`
        : tasks.length > 0 ? `1-${tasks.length}` : '0';


    return (
        <>
            {enableFilters && (
                <TaskFilters
                    taskFilter={taskFilter}
                    setTaskFilter={setTaskFilter}
                    departments={departments}
                    taskTypes={taskTypes}
                    showArchiveToggle={showArchiveToggle}
                />
            )}

            {/* Records Table */}
            <Card className="p-0">
                <CardContent className="p-0">
                    <div className="p-4 flex items-center">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>Show:</span>
                            <Select
                                value={pageSize.toString()}
                                onValueChange={(value) => {
                                    setPageSize(Number(value))
                                    // setCurrentPage(1)
                                }}
                            >
                                <SelectTrigger className="w-20 h-8">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {PAGE_SIZE_OPTIONS.map((size) => (
                                        <SelectItem key={size} value={String(size)}>
                                            {size}
                                        </SelectItem>
                                    ))}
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
                                className="h-8"
                            >
                                <FileSpreadsheet className="h-4 w-4 mr-1" />
                                {isExporting ? 'Exporting...' : 'Export to Excel'}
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
                    {isLoading && <IndeterminateBar />}
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => handleSortChange("title")}
                                >
                                    <div className="flex items-center">
                                        Title
                                        {getSortIcon("title")}
                                    </div>
                                </TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => handleSortChange("client")}
                                >
                                    <div className="flex items-center">
                                        Client
                                        {getSortIcon("client")}
                                    </div>
                                </TableHead>
                                <TableHead
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => handleSortChange("status")}
                                >
                                    <div className="flex items-center">
                                        Status
                                        {getSortIcon("status")}
                                    </div>
                                </TableHead>
                                <TableHead
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => handleSortChange("priority")}
                                >
                                    <div className="flex items-center">
                                        Priority
                                        {getSortIcon("priority")}
                                    </div>
                                </TableHead>
                                <TableHead
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => handleSortChange("assignee")}
                                >
                                    <div className="flex items-center">
                                        Assignee
                                        {getSortIcon("assignee")}
                                    </div>
                                </TableHead>
                                <TableHead
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => handleSortChange("due_date")}
                                >
                                    <div className="flex items-center">
                                        Due Date
                                        {getSortIcon("due_date")}
                                    </div>
                                </TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tasks.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={8}
                                        className="text-center py-8 text-muted-foreground"
                                    >
                                        No tasks found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                tasks.map((task) => (
                                    <TableRow key={task.id}>
                                        <TableCell>
                                            <div className="flex items-center">
                                                {task.parent_task_id && (<Link className="h-4 w-4 mr-2" />)}
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        {task.is_blocked && <AlertCircle className="h-4 w-4 text-orange-500" />}
                                                        {task.is_flagged && <Flag className="h-4 w-4 text-red-500" />}
                                                        <button
                                                            onClick={() => onNavigateToEdit(task.id)}
                                                            className="text-left hover:underline font-medium max-w-xs overflow-hidden text-ellipsis"
                                                        >
                                                            {task.title}
                                                            {task.parent?.title ? ' - ' + task.parent.title : ''}
                                                        </button>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <span>ID: {getDisplayTaskId(task.id)}</span>
                                                        {task.attachments_count && task.attachments_count > 0 && (
                                                            <div className="flex items-center gap-1">
                                                                <Paperclip className="h-3 w-3" />
                                                                {task.attachments_count}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {task.type?.name}
                                            {task.type?.department && (
                                                <span className="ml-1 text-xs text-muted-foreground"><br />{task.type.department.name}</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1 text-sm">
                                                {task.client?.name}
                                            </div>
                                        </TableCell>
                                        <TableCell>{getStatusBadge(task.status)}</TableCell>
                                        <TableCell>{getPriorityBadge(task.priority)}</TableCell>
                                        <TableCell className="text-sm">
                                            {task.assignee?.name}
                                            {task.assigned_by && task.assigned_by_id != task.assignee_id && (
                                                <span className="ml-1 text-xs text-muted-foreground"><br />by {task.assigned_by.name}</span>
                                            )}
                                        </TableCell>
                                        <TableCell>{formatDate(task.due_date)}</TableCell>
                                        <TableCell>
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
                                                        <Eye className="h-4 w-4 mr-2" /> View
                                                    </DropdownMenuItem>

                                                    <DropdownMenuItem
                                                        onClick={() => onNavigateToEdit(task.id)}
                                                        hidden={!can('tasks.edit_others') && task.assignee_id !== auth.user.id}
                                                    >
                                                        <Edit className="h-4 w-4 mr-2" /> Edit
                                                    </DropdownMenuItem>

                                                    <DropdownMenuItem
                                                        onSelect={(e) => {
                                                            e.preventDefault()
                                                            setMenuOpenId(undefined)
                                                            onNavigateToStatusChange(task)
                                                        }}
                                                        hidden={
                                                            (!can('tasks.edit_others') && task.assignee_id !== auth.user.id)
                                                            || (['submitted', 'in_qa'].includes(task.status) && !can('tasks.perform_qa'))
                                                            || (task.status === 'in_review' && !can('tasks.perform_review'))
                                                        }
                                                    >
                                                        <Edit className="h-4 w-4 mr-2" /> Change Status
                                                    </DropdownMenuItem>

                                                    <DropdownMenuItem
                                                        onSelect={(e) => {
                                                            e.preventDefault()
                                                            setMenuOpenId(undefined)
                                                            onToggleFlag(task)
                                                        }}
                                                        hidden={!can('tasks.flag_task')}
                                                    >
                                                        <Flag className="h-4 w-4 mr-2" /> {task.is_flagged ? 'Remove Flag' : 'Flag for Review'}
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination Controls */}
                    {totalPages > 0 && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages} |
                                {totalTasks > 0 ? (
                                    <>
                                        &nbsp;Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalTasks}</span> tasks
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

                                {/* Page Numbers */}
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
}
