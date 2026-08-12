import { useCallback, useEffect, useState, forwardRef, useImperativeHandle } from "react"
import { Department, SlaPolicy } from "@/types/workspace"
import { Button } from "@/components/ui/button"
import React from 'react';
import { Search, FileSpreadsheet, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RefreshCw } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Task } from "@/types/task"
import { formatDate, formatDateTime, TaskStatusKey } from "@/types/taskenums"
import { toast } from "sonner"
import { debounce } from "lodash"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import SlaReportSummaryCards from "@/components/workspace/cards/SlaReportSummaryCards";
import { exportToExcel } from '@/lib/export-utils';
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination";

/* --- REPORT TYPES & HEADERS --- */

interface SlaTaskDetail extends Task {
    delay_minutes: number;
    time_remaining_minutes: number | null;
    sla_limit_minutes: number;
    department_name: string;
    task_type_name: string;
    sla_policy_name: string;
    completed_at: string | null;
}

interface SummaryData {
    total_tasks: number;
    total_late_tasks: number;
    percent_late: number;
    avg_delay_minutes: number;
}

export interface ReportFilter {
    department_id: string | number | undefined;
    sla_policy_id: string | number | undefined;
    created_at: string | object | undefined;
    only_late_tasks: boolean;
    task_status: string | number | undefined;
    assignee_id: string | number | undefined;
    show_completed: boolean;
    q?: string;
    per_page?: string;
}

// Define the Handle for the Ref
export interface SlaReportDashboardHandle {
    refresh: () => void;
}

interface SlaReportDashboardProps {
    departments: Department[];
    slaPolicies: SlaPolicy[];
    assignees: { id: number; name: string }[];
    taskStatuses: string[];
    taskTypes?: any[];
    reportFilter: ReportFilter;
    setReportFilter: React.Dispatch<React.SetStateAction<ReportFilter>>;
    // Callbacks to update Parent UI
    onRefreshStateChange?: (isRefreshing: boolean) => void;
    onLastUpdatedChange?: (date: Date) => void;
}

const REPORT_HEADERS = [
    "ID", "Task Title", "Department", "SLA Policy", "SLA Status",
    "Status", "Assignee", "Created At", "Time Delta"
];
const NUM_REPORT_COLUMNS = REPORT_HEADERS.length;


/* --- HELPERS --- */
// ... (Keep existing helpers: formatTimeDelta, formatStatusString, getStatusAndDelta, transformTaskDetailDataForExport)
const formatTimeDelta = (minutes: number): string => {
    minutes = Math.abs(minutes);
    if (minutes === 0) return '0m';
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    let parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (remainingMinutes > 0) parts.push(`${remainingMinutes}m`);
    return parts.join(' ');
};

const formatStatusString = (status: string) => {
    return status.replace(/_/g, ' ').split(' ').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
}

const getStatusAndDelta = (task: SlaTaskDetail): { status: string, timeDelta: string, color: string } => {
    if (task.status === 'completed') {
        if (task.delay_minutes > 0) {
            return { status: 'LATE', timeDelta: `+${formatTimeDelta(task.delay_minutes)}`, color: 'text-red-600 font-semibold' };
        }
        return { status: 'ON TIME', timeDelta: '', color: 'text-green-600 font-semibold' };
    }
    if (task.delay_minutes > 0) {
        return { status: 'PAST SLA', timeDelta: `+${formatTimeDelta(task.delay_minutes)}`, color: 'text-red-600 font-bold' };
    }
    if (task.time_remaining_minutes !== null && task.time_remaining_minutes > 0) {
        const color = task.time_remaining_minutes <= 60 ? 'text-yellow-600 font-semibold' : 'text-blue-600';
        return { status: 'ON TRACK', timeDelta: `-${formatTimeDelta(task.time_remaining_minutes)}`, color: color };
    }
    return { status: formatStatusString(task.status), timeDelta: 'N/A', color: 'text-gray-500' };
};

const transformTaskDetailDataForExport = (reportData: SlaTaskDetail[]): (string | number)[][] => {
    return reportData.map(task => {
        const { status: slaStatus, timeDelta } = getStatusAndDelta(task);
        return [
            task.id,
            task.title,
            task.department_name || 'N/A',
            task.sla_policy_name,
            slaStatus,
            formatStatusString(task.status),
            task.assignee?.name || 'Unassigned',
            formatDate(task.created_at),
            timeDelta,
        ];
    });
};


/* --- MAIN DASHBOARD COMPONENT --- */

const SlaReportDashboard = forwardRef<SlaReportDashboardHandle, SlaReportDashboardProps>(({
    departments,
    slaPolicies,
    assignees,
    taskStatuses,
    reportFilter,
    setReportFilter,
    onRefreshStateChange,
    onLastUpdatedChange
}, ref) => {

    // --- State initialization ---
    const [reportData, setReportData] = useState<SlaTaskDetail[]>([])
    const [summaryData, setSummaryData] = useState<SummaryData | null>(null)
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [hasFetched, setHasFetched] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const [isExporting, setIsExporting] = useState<boolean>(false)
    const [pagination, setPagination] = useState({
        current_page: 1,
        per_page: PAGE_SIZE_OPTIONS[0],
        total: 0,
        last_page: 1
    })

    // --- Expose Refresh Method to Parent ---
    useImperativeHandle(ref, () => ({
        refresh: () => {
            loadData(reportFilter, currentPage);
        }
    }));

    // --- API Fetch Logic ---
    const fetchTaskData = async (filter: ReportFilter, page: number = 1, perPage: number = PAGE_SIZE_OPTIONS[0]) => {
        const u = new URL(route("api.slapolicylistReport.index"), window.location.origin);
        u.searchParams.set("page", page.toString());
        u.searchParams.set("per_page", perPage.toString());

        Object.entries(filter).forEach(([key, val]) => {
            if (val !== undefined && val !== null && key !== 'per_page' && val !== 'all' && val !== '') {
                if (key === 'only_late_tasks' || key === 'show_completed') {
                    u.searchParams.set(key.toString(), val ? '1' : '0');
                } else {
                    u.searchParams.set(key.toString(), val.toString());
                }
            }
        });

        try {
            const res = await fetch(u);
            if (!res.ok) throw new Error("Network response was not ok");
            return await res.json();
        } catch (err) {
            console.error("Error fetching report data:", err);
            return {
                tasks: { data: [], total: 0, last_page: 1, current_page: 1, per_page: perPage },
                summary: { total_tasks: 0, total_late_tasks: 0, percent_late: 0, avg_delay_minutes: 0 }
            };
        }
    }

    // Isolated Load Function
    const loadData = async (filter: ReportFilter, page: number) => {
        setIsLoading(true);
        if (onRefreshStateChange) onRefreshStateChange(true);

        const response = await fetchTaskData(filter, page, pageSize);

        const tasks = response.tasks || {};
        setReportData(tasks.data || []);
        setPagination({
            current_page: tasks.current_page || 1,
            per_page: tasks.per_page || pageSize,
            total: tasks.total || 0,
            last_page: tasks.last_page || 1
        });

        if (response.summary) {
            setSummaryData(response.summary);
        }

        const now = new Date();
        if (onLastUpdatedChange) onLastUpdatedChange(now);

        setHasFetched(true);
        setIsLoading(false);
        if (onRefreshStateChange) onRefreshStateChange(false);
    };

    // Debounced version for Filter changes
    const debouncedFetch = useCallback(
        debounce((filter: ReportFilter) => {
            loadData(filter, 1);
            setCurrentPage(1);
        }, 500),
        [pageSize]
    );

    // Effect triggers when props.reportFilter changes
    useEffect(() => {
        setIsLoading(true);
        if (onRefreshStateChange) onRefreshStateChange(true); // Set loading immediately for filter change
        debouncedFetch(reportFilter);
        return debouncedFetch.cancel;
    }, [reportFilter, debouncedFetch]);

    const handlePageChange = async (page: number) => {
        setCurrentPage(page);
        loadData(reportFilter, page);
    };

    const totalTasks = pagination.total;
    const totalPages = pagination.last_page;

    // --- Export Handler ---
    const handleExport = async () => {
        if (isExporting) return;
        setIsExporting(true);

        try {
            const response = await fetchTaskData(reportFilter, 1, 10000);
            const allTaskData = response.tasks?.data || [];

            if (allTaskData.length === 0) {
                toast.warning("No tasks found for export.");
                return;
            }

            const aoaData = transformTaskDetailDataForExport(allTaskData);
            const filename = `sla_task_detail_report_${formatDate(new Date().toISOString()).replace(/-/g, '')}`;

            // @ts-ignore
            exportToExcel(aoaData, REPORT_HEADERS, filename);
            toast.success("Export successful!");

        } catch (error) {
            console.error('Export error:', error);
            toast.error('Export failed. Please try again.');
        } finally {
            setIsExporting(false);
        }
    }

    // --- Table Content ---
    let tableBodyContent;

    if (isLoading && !hasFetched) {
        tableBodyContent = (
            <TableRow>
                <TableCell colSpan={NUM_REPORT_COLUMNS} className="text-center py-8 text-muted-foreground">
                    <div className="flex items-center justify-center gap-2">
                        <RefreshCw className="animate-spin h-5 w-5 text-current" />
                        Fetching tasks...
                    </div>
                </TableCell>
            </TableRow>
        );
    } else if (hasFetched && reportData.length === 0) {
        tableBodyContent = (
            <TableRow>
                <TableCell colSpan={NUM_REPORT_COLUMNS} className="text-center py-8 text-muted-foreground">
                    No tasks found matching filters.
                </TableCell>
            </TableRow>
        );
    } else {
        tableBodyContent = reportData.map((task) => {
            const { status: slaStatus, timeDelta, color } = getStatusAndDelta(task);
            return (
                <TableRow key={task.id}>
                    <TableCell className="font-medium">#T{task.id}</TableCell>
                    <TableCell className="max-w-[200px] truncate" title={task.title}>{task.title}</TableCell>
                    <TableCell>{task.department_name || 'N/A'}</TableCell>
                    <TableCell>{task.sla_policy_name || 'N/A'}</TableCell>
                    <TableCell className={color}>{slaStatus}</TableCell>
                    <TableCell>{formatStatusString(task.status)}</TableCell>
                    <TableCell>{task.assignee?.name || 'Unassigned'}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{formatDateTime(task.created_at)}</TableCell>
                    <TableCell className={`font-bold ${color} text-right`}>{timeDelta}</TableCell>
                </TableRow>
            );
        });
    }

    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalTasks);
    const pageRangeDisplay = totalTasks > 0 ? `${startIndex}-${endIndex}` : '0';

    return (
        <div className="space-y-6">
            {/* Summary Cards no longer need to show "Last Updated" internally */}
            <SlaReportSummaryCards
                data={summaryData}
                isLoading={isLoading}
            />

            <Card className="p-0">
                <CardContent className="p-0">
                    <div className="p-4 flex items-center flex-wrap gap-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>Show:</span>
                            <Select
                                value={pageSize.toString()}
                                onValueChange={(value) => {
                                    const newPageSize = Number(value);
                                    setPageSize(newPageSize);
                                    setReportFilter(prev => ({ ...prev, per_page: newPageSize.toString() }));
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

                        <div className="flex items-center gap-2 ml-auto">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleExport}
                                disabled={isExporting || totalTasks === 0 || isLoading}
                                title="Export to Excel"
                            >
                                <FileSpreadsheet className="h-4 w-4 mr-1" />
                                {isExporting ? 'Exporting...' : 'Export'}
                            </Button>

                            <div className="relative w-[250px]">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                    placeholder="Search ID or Title..."
                                    value={reportFilter.q || ''}
                                    onChange={(e) => setReportFilter((prev) => ({ ...prev, q: e.target.value }))}
                                    className="pl-10"
                                    disabled={isLoading}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    {REPORT_HEADERS.map((label, index) => (
                                        <TableHead key={index} className={label === "Time Delta" ? "text-right" : ""}>
                                            <div className="flex items-center min-w-[100px] font-bold">
                                                {label}
                                            </div>
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>

                            <TableBody>
                                {tableBodyContent}
                            </TableBody>
                        </Table>
                    </div>

                    {totalTasks > 0 && !isLoading && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages}
                            </div>
                            <div className="ml-4 text-sm text-muted-foreground">
                                Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalTasks}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePageChange(1)}
                                    disabled={currentPage === 1}
                                    className="h-8 w-8 p-0"
                                >
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePageChange(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className="h-8 w-8 p-0"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <div className="text-sm px-2">{currentPage}</div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    className="h-8 w-8 p-0"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePageChange(totalPages)}
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    className="h-8 w-8 p-0"
                                >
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

export default SlaReportDashboard;
