import { useCallback, useEffect, useState, useMemo } from "react"
import { Department, SlaPolicy } from "@/types/workspace"
import { Button } from "@/components/ui/button"
import React from 'react';
import { Search, FileSpreadsheet, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Task, TaskType } from "@/types/task"
import { formatDate, TaskFilter } from "@/types/taskenums"
import { toast } from "sonner"
import { debounce } from "lodash"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
// FIX: Update filter import path
import SlaTaskDetailReportFilters from "@/components/workspace/filter/slapolicy-report-filter"
import { exportToExcel } from '@/lib/export-utils';
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination";

// Enhanced Task structure for this report
interface SlaTaskDetail extends Task {
    delay_minutes: number;
    time_remaining_minutes: number | null; // NEW field
    task_type_name: string;
    sla_policy_name: string;
    assignee: { name: string };
    client: { name: string };
    completed_at: string | null; // Now nullable
}

interface ReportFilter extends TaskFilter {
    department_id: string | number;
    sla_policy_id: string | number;
    created_at: string | object;
    only_late_tasks: boolean; // NEW filter
}

interface SlaTaskDetailReportTableProps {
    departments: Department[];
    taskTypes: TaskType[];
    slaPolicies: SlaPolicy[];
    enableFilters?: boolean;
    defaultFilters?: Partial<ReportFilter>;
}

const REPORT_HEADERS = [
    "ID",
    "Task Title",
    "SLA Policy",
    "Status", // NEW column
    "Assignee",
    "Due Date",
    "Time Delta", // Combined column
];
const NUM_REPORT_COLUMNS = REPORT_HEADERS.length;

// Helper function to format delay/remaining minutes into H:M format (unchanged)
const formatTimeDelta = (minutes: number): string => {
    minutes = Math.abs(minutes);
    if (minutes === 0) return '0 minutes';

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    let parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (remainingMinutes > 0) parts.push(`${remainingMinutes}m`);

    if (parts.length === 0) return 'N/A';
    return parts.join(' ');
};

// getStatusAndDelta (unchanged)
const getStatusAndDelta = (task: SlaTaskDetail): { status: string, timeDelta: string, color: string } => {
    if (task.status === 'completed') {
        if (task.delay_minutes > 0) {
            return { status: 'LATE', timeDelta: `+${formatTimeDelta(task.delay_minutes)}`, color: 'text-red-600 font-semibold' };
        }
        return { status: 'ON TIME', timeDelta: '', color: 'text-green-600 font-semibold' };
    }

    // Task is NOT completed (Open/In Progress)
    if (task.delay_minutes > 0) { // Delay minutes > 0 means it's past due (late)
        return { status: 'PAST DUE', timeDelta: `+${formatTimeDelta(task.delay_minutes)}`, color: 'text-red-600 font-bold' };
    }

    // Task is NOT completed AND not past due (Time Remaining)
    if (task.time_remaining_minutes !== null && task.time_remaining_minutes > 0) {
        const color = task.time_remaining_minutes <= 60 ? 'text-yellow-600 font-semibold' : 'text-blue-600';
        return { status: 'ON TRACK', timeDelta: `-${formatTimeDelta(task.time_remaining_minutes)}`, color: color };
    }

    return { status: task.status, timeDelta: 'N/A', color: 'text-gray-500' }; // Default fallback
};


const transformTaskDetailDataForExport = (reportData: SlaTaskDetail[]): (string | number)[][] => {
    return reportData.map(task => {
        const { status, timeDelta } = getStatusAndDelta(task);
        return [
            task.id,
            task.title,
            task.sla_policy_name,
            status,
            task.assignee?.name || 'Unassigned',
            formatDate(task.due_date, true),
            timeDelta,
        ];
    });
};

export default function SlaTaskDetailReportTable({ departments, taskTypes, slaPolicies, enableFilters = true, defaultFilters }: SlaTaskDetailReportTableProps) {

    const getDefaultDateRangeJson = () => {
        const today = new Date();
        const format = (date: Date) => {
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        };
        // Default to today's date for 'created_at' to align with task creation flow
        return JSON.stringify({
            from: format(today),
            to: format(today),
        });
    };

    // --- State initialization ---
    const [searchTerm, setSearchTerm] = useState("")
    const [reportData, setReportData] = useState<SlaTaskDetail[]>([])
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [hasFetched, setHasFetched] = useState<boolean>(false); // NEW: Tracks if fetch has ever completed
    const [isLoading, setIsLoading] = useState<boolean>(false); // FIX: Set initial state to false
    const [reportFilter, setReportFilter] = useState<ReportFilter>({
        ...defaultFilters,
        department_id: "all",
        sla_policy_id: "all",
        created_at: getDefaultDateRangeJson(),
        only_late_tasks: false,
    } as ReportFilter)
    const [isExporting, setIsExporting] = useState<boolean>(false)
    const [pagination, setPagination] = useState({
        current_page: 1,
        per_page: PAGE_SIZE_OPTIONS[0],
        total: 0,
        last_page: 1
    })

    // --- API Fetch Logic ---
    const fetchSlaReportData = async (filter: ReportFilter, page: number = 1, perPage: number = PAGE_SIZE_OPTIONS[0]): Promise<any> => {
        const u = new URL(route("api.slapolicylistReport.index"), window.location.origin);

        u.searchParams.set("page", page.toString());
        u.searchParams.set("per_page", perPage.toString());

        Object.entries(filter).forEach(([key, val]) => {
            if (val !== "all" && val !== undefined && val !== null && key !== "tags") {
                if (key === 'only_late_tasks') {
                    u.searchParams.set(key.toString(), val ? '1' : '0');
                } else {
                    u.searchParams.set(key.toString(), val.toString());
                }
            }
        });

        try {
            const res = await fetch(u);
            const response = await res.json();
            return response;
        } catch (err) {
            console.error("Error fetching SLA Policy report data:", err);
            return { data: [], total: 0, last_page: 1, current_page: 1, per_page: perPage };
        }
    }

    const debouncedFetch = useCallback(
        debounce(async (filter: ReportFilter) => {
            setIsLoading(true); // Set loading to true before fetch

            const response = await fetchSlaReportData(filter, 1, pageSize);

            setReportData(response.data || []);
            setPagination({
                current_page: response.current_page || 1,
                per_page: response.per_page || pageSize,
                total: response.total || 0,
                last_page: response.last_page || 1
            });
            setCurrentPage(1);
            setHasFetched(true); // Mark that the initial fetch has completed
            setIsLoading(false); // Set loading to false after state updates
        }, 500),
        [pageSize]
    );

    useEffect(() => {
        // We set loading true here to ensure any filter change triggers the loading indicator
        setIsLoading(true);
        debouncedFetch(reportFilter);
        return debouncedFetch.cancel;
    }, [reportFilter, debouncedFetch]);

    // Handle page changes
    const handlePageChange = async (page: number) => {
        setIsLoading(true);
        const response = await fetchSlaReportData(reportFilter, page, pageSize);
        setReportData(response.data || []);
        setPagination({
            current_page: response.current_page || 1,
            per_page: response.per_page || pageSize,
            total: response.total || 0,
            last_page: response.last_page || 1
        });
        setCurrentPage(page);
        setIsLoading(false);
    };

    // --- Search Filtering (Client-side for Title/ID) ---
    const filteredReportData = useMemo(() => {
        if (!searchTerm) return reportData;

        return reportData.filter(task =>
            task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            task.id.toString().includes(searchTerm)
        );
    }, [reportData, searchTerm]);

    const totalTasks = pagination.total;
    const totalPages = pagination.last_page;

    // --- Export Handler (unchanged) ---
    const handleExport = async () => {
        if (isExporting) return;
        setIsExporting(true);

        try {
            const response = await fetchSlaReportData(reportFilter, 1, 10000);
            const allTaskData = response.data || [];

            if (allTaskData.length === 0) {
                toast.warning("No tasks found for export.");
                setIsExporting(false);
                return;
            }

            const aoaData = transformTaskDetailDataForExport(allTaskData);
            const filename = `sla_task_detail_report_${formatDate(new Date().toISOString(), false).replace(/-/g, '')}`;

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

    // --- Conditional Content for Table Body (FIXED LOGIC) ---
    let tableBodyContent;

    if (isLoading) {
        tableBodyContent = (
            <TableRow>
                <TableCell
                    colSpan={NUM_REPORT_COLUMNS}
                    className="text-center py-8 text-muted-foreground"
                >
                    <div className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Fetching tasks... Please wait.
                    </div>
                </TableCell>
            </TableRow>
        );
    } else if (hasFetched && filteredReportData.length === 0) {
        // Data loaded (hasFetched is true) but the result is zero.
        tableBodyContent = (
            <TableRow>
                <TableCell
                    colSpan={NUM_REPORT_COLUMNS}
                    className="text-center py-8 text-muted-foreground"
                >
                    No tasks found matching the current filters.
                </TableCell>
            </TableRow>
        );
    } else {
        // Data loaded and results are present
        tableBodyContent = filteredReportData.map((task) => {
            const { status, timeDelta, color } = getStatusAndDelta(task);
            return (
                <TableRow key={task.id}>
                    <TableCell className="font-medium">
                        #T{task.id}
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate">
                        {task.title}
                    </TableCell>
                    <TableCell>
                        {task.sla_policy_name || 'N/A'}
                    </TableCell>
                    <TableCell className={color}>
                        {status}
                    </TableCell>
                    <TableCell>
                        {task.assignee?.name || 'Unassigned'}
                    </TableCell>
                    <TableCell>
                        {formatDate(task.due_date, true)}
                    </TableCell>
                    <TableCell className={`font-bold  ${color}`}>
                        {timeDelta}
                    </TableCell>
                </TableRow>
            );
        });
    }


    // --- Display Values (unchanged) ---
    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalTasks);
    const pageRangeDisplay = totalTasks > 0 ? `${startIndex}-${endIndex}` : '0';

    return (
        <>
            {enableFilters && (
                <SlaTaskDetailReportFilters
                    taskFilter={reportFilter}
                    setTaskFilter={(newFilter) => setReportFilter((prev) => ({ ...prev, ...newFilter }))}
                    departments={departments}
                    slaPolicies={slaPolicies}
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
                                    const newPageSize = Number(value);
                                    setPageSize(newPageSize);
                                    setCurrentPage(1);
                                    // Start refetch on page size change
                                    fetchSlaReportData(reportFilter, 1, newPageSize).then(response => {
                                        setReportData(response.data || []);
                                        setPagination({
                                            current_page: response.current_page || 1,
                                            per_page: response.per_page || newPageSize,
                                            total: response.total || 0,
                                            last_page: response.last_page || 1
                                        });
                                    });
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
                                onClick={handleExport}
                                disabled={isExporting || totalTasks === 0 || isLoading}
                                title={`Export all ${totalTasks} task records to Excel`}
                            >
                                <FileSpreadsheet className="h-4 w-4 mr-1" />
                                {isExporting ? 'Processing Excel...' : 'Export to Excel'}
                            </Button>
                        </div>

                        <div className="relative ml-auto w-[250px]">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input
                                placeholder="Search by Task ID or Title..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                                disabled={isLoading}
                            />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    {REPORT_HEADERS.map((label, index) => (
                                        <TableHead key={index} className={label === "Time Delta" ? "text-right" : ""}>
                                            <div className="flex items-center min-w-[150px] font-bold">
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

                    {/* --- Pagination Controls --- */}
                    {totalTasks > 0 && !isLoading && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages}
                            </div>
                            <div className="ml-4 text-sm text-muted-foreground">
                                Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalTasks}</span> Tasks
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
                                <div className="text-sm px-2">
                                    {currentPage}
                                </div>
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
        </>
    )
}
