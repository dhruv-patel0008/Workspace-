import { useCallback, useEffect, useState, useMemo } from "react"
import { Department, User } from "@/types/workspace"
import { Button } from "@/components/ui/button"
import React from 'react';
import { Search, FileSpreadsheet, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Task, TaskType } from "@/types/task"
import { formatDate, TaskFilter, UserTaskReportFilter } from "@/types/taskenums"
import { toast } from "sonner"
import { debounce } from "lodash"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import UserTaskReportFilters from "./user-task-report-filter"
import { exportToExcel } from '@/lib/export-utils';

interface ReportTaskFilter extends UserTaskReportFilter {
    department_id: string | number;
}

interface UserTaskReportTableProps {
    departments: Department[];
    taskTypes: TaskType[];
    enableFilters?: boolean;
    defaultFilters?: UserTaskReportFilter;
}

interface UserReportData {
    user_id: number;
    user_name: string;
    department_id: number;
    department_name: string;
    tasks_created: number;
    tasks_assigned: number;
    tasks_completed: number;
}

interface GroupedReport {
    department_name: string;
    department_id: number;
    report_data: UserReportData[];
}

// Updated headers to match new data structure
const REPORT_HEADERS = [
    "User",
    "Tasks Assigned",
    "Tasks Completed"
];
const NUM_REPORT_COLUMNS = REPORT_HEADERS.length;

// Simplified aggregation - just group by department
const getAggregatedReportData = (userReportData: UserReportData[]): GroupedReport[] => {
    const departmentMap = userReportData.reduce<Record<number, GroupedReport>>((acc, userReport) => {
        const deptId = userReport.department_id;

        if (!acc[deptId]) {
            acc[deptId] = {
                department_name: userReport.department_name,
                department_id: deptId,
                report_data: []
            };
        }

        acc[deptId].report_data.push(userReport);
        return acc;
    }, {});

    return Object.values(departmentMap)
        .map(group => ({
            ...group,
            report_data: group.report_data.sort((a, b) => a.user_name.localeCompare(b.user_name))
        }))
        .sort((a, b) => a.department_name.localeCompare(b.department_name));
};

const transformUserTaskReportDataForExport = (groupedReport: GroupedReport[]): (string | number)[][] => {
    const aoaData: (string | number)[][] = [];

    groupedReport.forEach(group => {
        const deptRow: (string | number)[] = [
            `${group.department_name}`,
            ...Array(NUM_REPORT_COLUMNS - 1).fill('')
        ];
        aoaData.push(deptRow);

        group.report_data.forEach(userReport => {
            const userRow: (string | number)[] = [
                userReport.user_name,
                userReport.tasks_assigned,
                userReport.tasks_completed,
            ];
            aoaData.push(userRow);
        });

        aoaData.push([]);
    });

    return aoaData;
};

export default function UserTaskReportTable({ departments, taskTypes, enableFilters = true, defaultFilters }: UserTaskReportTableProps) {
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

    // --- State initialization ---
    const [searchTerm, setSearchTerm] = useState("")
    const [userReportData, setUserReportData] = useState<UserReportData[]>([])
    const [pageSize, setPageSize] = useState<number>(500)
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [taskFilter, setTaskFilter] = useState<ReportTaskFilter>({
        ...defaultFilters,
        department_id: "all",
        created_at: defaultDateRangeJson,
    } as ReportTaskFilter)
    const [isExporting, setIsExporting] = useState<boolean>(false)
    const [pagination, setPagination] = useState({
        current_page: 1,
        per_page: 25,
        total: 0,
        last_page: 1
    })

    // --- API Fetch Logic - Using NEW user-based endpoint ---
    const fetchUserReportData = async (filter: ReportTaskFilter, page: number = 1, perPage: number = 25): Promise<any> => {
        const u = new URL(route("api.userBasedTaskReport"), window.location.origin);

        // Add pagination
        u.searchParams.set("page", page.toString());
        u.searchParams.set("per_page", perPage.toString());

        // Add filters
        Object.entries(filter).forEach(([key, val]) => {
            if (val !== "all" && val !== undefined && val !== null && key !== "tags") {
                u.searchParams.set(key.toString(), val.toString());
            }
        });

        try {
            const res = await fetch(u);
            const response = await res.json();
            return response;
        } catch (err) {
            console.error("Error fetching user report data:", err);
            return { data: [] };
        }
    }

    const debouncedFetch = useCallback(
        debounce(async (filter: ReportTaskFilter) => {
            const response = await fetchUserReportData(filter, 1, pageSize);
            setUserReportData(response.data || []);
            setPagination({
                current_page: response.current_page || 1,
                per_page: response.per_page || pageSize,
                total: response.total || 0,
                last_page: response.last_page || 1
            });
            setCurrentPage(1);
        }, 500),
        [pageSize]
    );

    useEffect(() => {
        debouncedFetch(taskFilter);
        return debouncedFetch.cancel;
    }, [taskFilter, debouncedFetch]);

    // Handle page changes
    const handlePageChange = async (page: number) => {
        const response = await fetchUserReportData(taskFilter, page, pageSize);
        setUserReportData(response.data || []);
        setPagination({
            current_page: response.current_page || 1,
            per_page: response.per_page || pageSize,
            total: response.total || 0,
            last_page: response.last_page || 1
        });
        setCurrentPage(page);
    };

    // --- Core Aggregation ---
    const fullReportData = useMemo(() => getAggregatedReportData(userReportData), [userReportData]);

    // --- Search Filtering ---
    const filteredReportData = useMemo(() => {
        if (!searchTerm) return fullReportData;

        return fullReportData.map(group => ({
            ...group,
            report_data: group.report_data.filter(userReport =>
                userReport.user_name.toLowerCase().includes(searchTerm.toLowerCase())
            )
        })).filter(group => group.report_data.length > 0);
    }, [fullReportData, searchTerm]);

    const totalUsers = pagination.total;
    const totalPages = pagination.last_page;

    // --- Export Handler ---
    const handleExport = async () => {
        if (isExporting) return;
        setIsExporting(true);

        try {
            // Fetch all data for export (without pagination)
            const response = await fetchUserReportData(taskFilter, 1, 100000);
            const allUserData = response.data || [];

            if (allUserData.length === 0) {
                toast.warning("No data found for export.");
                setIsExporting(false);
                return;
            }

            const fullExportData = getAggregatedReportData(allUserData);
            const aoaData = transformUserTaskReportDataForExport(fullExportData);
            const filename = `user_task_report_${formatDate(new Date().toISOString(), false).replace(/-/g, '')}`;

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

    // --- Display Values ---
    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalUsers);
    const pageRangeDisplay = totalUsers > 0 ? `${startIndex}-${endIndex}` : '0';

    return (
        <>
            {enableFilters && (
                <UserTaskReportFilters
                    taskFilter={taskFilter as TaskFilter}
                    setTaskFilter={(newFilter) => setTaskFilter((prev) => ({ ...prev, ...newFilter }))}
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
                                    // Refetch with new page size
                                    fetchUserReportData(taskFilter, 1, newPageSize).then(response => {
                                        setUserReportData(response.data || []);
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
                                onClick={handleExport}
                                disabled={isExporting || totalUsers === 0}
                                title={`Export all ${totalUsers} user records to Excel`}
                            >
                                <FileSpreadsheet className="h-4 w-4 mr-1" />
                                {isExporting ? 'Processing Excel...' : 'Export to Excel'}
                            </Button>
                        </div>

                        <div className="relative ml-auto w-[250px]">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input
                                placeholder="Search users..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    {REPORT_HEADERS.map((label, index) => (
                                        <TableHead key={index}>
                                            <div className="flex items-center min-w-[150px] font-bold">
                                                {label}
                                            </div>
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>

                            <TableBody>
                                {filteredReportData.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={NUM_REPORT_COLUMNS}
                                            className="text-center py-8 text-muted-foreground"
                                        >
                                            {userReportData.length === 0 ? 'Loading...' : 'No users found for the selected filters.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredReportData.map((group) => (
                                        <React.Fragment key={`group-${group.department_id}`}>
                                            <TableRow className="bg-muted hover:bg-muted/50 font-bold text-base sticky top-0">
                                                <TableCell colSpan={NUM_REPORT_COLUMNS} className="py-2">
                                                    {group.department_name}
                                                </TableCell>
                                            </TableRow>

                                            {group.report_data.map((userReport) => (
                                                <TableRow key={`${group.department_id}-${userReport.user_id}`}>
                                                    <TableCell className="font-medium">
                                                        {userReport.user_name}
                                                    </TableCell>
                                                    <TableCell>
                                                        {userReport.tasks_assigned}
                                                    </TableCell>
                                                    <TableCell>
                                                        {userReport.tasks_completed}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </React.Fragment>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* --- Pagination Controls --- */}
                    {totalUsers > 0 && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages} |
                                Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalUsers}</span> users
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
