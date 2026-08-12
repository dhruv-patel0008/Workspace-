import React, { useCallback, useEffect, useState } from "react"
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RefreshCw, Search } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatDateForReport } from "@/types/taskenums"
import { debounce } from "lodash"
import { toast } from "sonner"

interface FeedbackEmailLogRow {
    id: number;
    period: string;
    department_key: string;
    email: string | null;
    sent_at: string | null;
    client: { id: number; name: string; email: string | null } | null;
    task: { id: number; title: string } | null;
}

interface Sort {
    sort: string
    dir: "asc" | "desc"
}

interface FeedbackLogsTableProps {
    departments: string[];
}

const DEPARTMENT_LABELS: Record<string, string> = {
    website: 'Website',
    graphics: 'Graphics',
    seo: 'SEO',
    erp: 'ERP',
    'marketing-sales': 'Marketing & Sales',
};

const columns: { label: string, sortKey?: string, width?: string }[] = [
    { label: 'Client', sortKey: 'client', width: 'w-[220px]' },
    { label: 'Email', width: 'w-[220px]' },
    { label: 'Department', sortKey: 'department_key', width: 'w-[160px]' },
    { label: 'Period', sortKey: 'period', width: 'w-[120px]' },
    { label: 'Task', width: 'w-[260px]' },
    { label: 'Sent At', sortKey: 'sent_at', width: 'w-[160px]' },
]
const COLUMNS_COUNT = columns.length;

export default function FeedbackLogsTable({ departments }: FeedbackLogsTableProps) {
    const [searchTerm, setSearchTerm] = useState("")
    const [department, setDepartment] = useState<string>("all")
    const [period, setPeriod] = useState<string>("")
    const [logs, setLogs] = useState<FeedbackEmailLogRow[]>([])
    const [isLoading, setIsLoading] = useState(false)

    const [sort, setSort] = useState<Sort>({ sort: "sent_at", dir: "desc" })
    const [pageSize, setPageSize] = useState<number>(25)
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [totalPages, setTotalPages] = useState<number>(1)
    const [totalLogs, setTotalLogs] = useState<number>(0)

    const fetchLogs = async (
        q: string,
        dept: string,
        per: string,
        currentSort: Sort,
        pSize: number,
        page: number
    ) => {
        setIsLoading(true);
        const u = new URL(route("api.feedbackLogs.index"), window.location.origin);

        u.searchParams.set("q", q);
        u.searchParams.set("department", dept);
        if (per) u.searchParams.set("period", per);
        u.searchParams.set("sort", currentSort.sort);
        u.searchParams.set("dir", currentSort.dir);
        u.searchParams.set("per_page", pSize.toString());
        u.searchParams.set("page", page.toString());

        try {
            const res = await fetch(u);
            const response = await res.json();
            setLogs(response.data ?? []);
            setTotalPages(response.last_page ?? 1);
            setTotalLogs(response.total ?? 0);
        } catch (err) {
            console.error(err);
            toast.error("Failed to fetch feedback email logs");
        } finally {
            setIsLoading(false);
        }
    };

    const debouncedFetch = useCallback(
        debounce((q, dept, per, s, size, page) => fetchLogs(q, dept, per, s, size, page), 500),
        []
    );

    useEffect(() => {
        debouncedFetch(searchTerm, department, period, sort, pageSize, currentPage);
        return debouncedFetch.cancel;
    }, [searchTerm, department, period, sort, currentPage, pageSize, debouncedFetch]);

    const handleSortChange = (newSort: string | undefined) => {
        if (!newSort) return;
        setSort(prev => ({
            sort: newSort,
            dir: prev.sort === newSort && prev.dir === "desc" ? "asc" : "desc",
        }))
    }

    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalLogs);
    const pageRangeDisplay = totalLogs > 0 ? `${startIndex}-${endIndex}` : '0';

    return (
        <Card className="p-0 border shadow-sm">
            <CardContent className="p-0">
                <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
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

                        <Select value={department} onValueChange={(v) => { setDepartment(v); setCurrentPage(1); }}>
                            <SelectTrigger className="w-[180px] h-8"><SelectValue placeholder="Department" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Departments</SelectItem>
                                {departments.map(dept => (
                                    <SelectItem key={dept} value={dept}>{DEPARTMENT_LABELS[dept] ?? dept}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Input
                            type="month"
                            value={period}
                            onChange={(e) => { setPeriod(e.target.value); setCurrentPage(1); }}
                            className="w-[150px] h-8"
                        />
                    </div>

                    <div className="relative w-full sm:w-[250px]">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                        <Input
                            placeholder="Search client or email..."
                            value={searchTerm}
                            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                            className="pl-10 h-9"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto border-t">
                    <Table className="table-fixed w-full">
                        <TableHeader className="bg-muted/50">
                            <TableRow>
                                {columns.map((column, index) => (
                                    <TableHead
                                        key={index}
                                        className={`whitespace-nowrap ${column.width || ''} ${column.sortKey ? "cursor-pointer hover:bg-muted" : ""}`}
                                        onClick={() => handleSortChange(column.sortKey)}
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
                            {isLoading && logs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={COLUMNS_COUNT} className="text-center py-8 text-muted-foreground">
                                        <RefreshCw className="animate-spin h-4 w-4 inline mr-2" /> Loading...
                                    </TableCell>
                                </TableRow>
                            ) : logs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={COLUMNS_COUNT} className="text-center py-8 text-muted-foreground">
                                        No feedback emails sent yet
                                    </TableCell>
                                </TableRow>
                            ) : (
                                logs.map((log) => (
                                    <TableRow key={log.id} className="hover:bg-muted/30">
                                        <TableCell className="font-medium truncate" title={log.client?.name ?? '-'}>
                                            {log.client?.name ?? '-'}
                                        </TableCell>
                                        <TableCell className="truncate text-muted-foreground" title={log.email ?? ''}>
                                            {log.email ?? '-'}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{DEPARTMENT_LABELS[log.department_key] ?? log.department_key}</Badge>
                                        </TableCell>
                                        <TableCell>{log.period}</TableCell>
                                        <TableCell className="truncate text-muted-foreground" title={log.task?.title ?? ''}>
                                            {log.task?.title ?? '-'}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap">
                                            {log.sent_at ? formatDateForReport(log.sent_at) : '-'}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                {totalPages > 0 && (
                    <div className="flex items-center justify-between p-4 border-t">
                        <div className="text-muted-foreground">
                            Showing {pageRangeDisplay} of {totalLogs} log(s)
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
    )
}
