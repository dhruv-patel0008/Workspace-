import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useState, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import IndeterminateBar from "@/components/ui/indeterminate-bar";
import { RefreshCw, FileSpreadsheet, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserDetailedFilter } from "../filter/user-detailed-filters";
import { debounce } from "lodash";
import { exportToExcel } from "@/lib/export-utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Department } from "@/types";

interface ReportStats {
    total_tasks: number;
    est_minutes: number;
    spend_minutes: number;
    idle_minutes: number;
}

interface ReportNode {
    id: string;
    name: string;
    type: 'user' | 'date' | 'task';
    stats: ReportStats;
    children: ReportNode[];
}

export interface UserDetailedDashboardHandle {
    refresh: () => void;
}

interface Props {
    filter: UserDetailedFilter;
    departments: Department[]; // for summary text lookup
    onRefreshStateChange?: (loading: boolean) => void;
    onLastUpdatedChange?: (date: Date) => void;
}

const formatDuration = (minutes: number) => {
    const totalMinutes = Math.round(Math.abs(minutes));
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (minutes === 0) return "-";
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
};

const UserDetailedDashboard = forwardRef<UserDetailedDashboardHandle, Props>(({ filter, departments, onRefreshStateChange, onLastUpdatedChange }, ref) => {

    const [data, setData] = useState<ReportNode[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

    const filterSummaryText = useMemo(() => {
        const parts: string[] = [];
        if (filter.created_at) {
            try {
                const dates = JSON.parse(filter.created_at);
                if (dates.from && dates.to) parts.push(`Date: ${dates.from} to ${dates.to}`);
            } catch (e) { }
        }
        if (filter.department_id) {
            const d = departments.find(dep => dep.id.toString() === filter.department_id?.toString());
            parts.push(`Department: ${d ? d.name : filter.department_id}`);
        }
        if (parts.length === 0) return "Data retrieved based on all records";
        return `Data retrieved based on filter: ${parts.join(', ')} at ${new Date().toLocaleString()}`;
    }, [filter, departments]);

    const fetchReport = async (currentFilter: UserDetailedFilter) => {
        setIsLoading(true);
        if (onRefreshStateChange) onRefreshStateChange(true);

        const u = new URL(route('api.userDetailedReport.index'), window.location.origin);

        if (currentFilter.created_at) u.searchParams.set('created_at', currentFilter.created_at);
        if (currentFilter.department_id) u.searchParams.set('department_id', currentFilter.department_id.toString());
        if (currentFilter.show_empty) u.searchParams.set('show_empty', 'true');

        try {
            const res = await fetch(u);
            if (res.ok) {
                const json = await res.json();
                setData(json.data || []);
                if (onLastUpdatedChange) onLastUpdatedChange(new Date());
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
            if (onRefreshStateChange) onRefreshStateChange(false);
        }
    };

    useImperativeHandle(ref, () => ({
        refresh: () => fetchReport(filter)
    }));

    const debouncedFetch = useCallback(debounce((nextFilter: UserDetailedFilter) => {
        fetchReport(nextFilter);
    }, 500), []);

    useEffect(() => {
        debouncedFetch(filter);
        return () => debouncedFetch.cancel();
    }, [filter.created_at, filter.department_id, filter.show_empty, debouncedFetch]);

    const toggleExpand = (id: string) => {
        setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleExport = async () => {
        if (isExporting || data.length === 0) return;
        setIsExporting(true);

        try {
            const aoaData: (string | number)[][] = [];
            aoaData.push([filterSummaryText, "", "", "", ""]);
            aoaData.push([]);
            aoaData.push(["User / Date / Task", "Total Tasks", "Est Hrs", "Total Hrs Spend", "Idle Hrs"]);

            const processNode = (node: ReportNode, depth: number) => {
                const indent = "    ".repeat(depth);
                aoaData.push([
                    indent + node.name,
                    node.stats.total_tasks,
                    formatDuration(node.stats.est_minutes),
                    formatDuration(node.stats.spend_minutes),
                    node.type === 'task' ? '-' : formatDuration(node.stats.idle_minutes)
                ]);

                if (node.children && node.children.length > 0) {
                    node.children.forEach(child => processNode(child, depth + 1));
                }
            };

            data.forEach(node => processNode(node, 0));

            const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
            const filename = `user_detailed_report_${dateStr}`;

            // @ts-ignore
            exportToExcel(aoaData, [], filename);
            toast.success("Export successful!");

        } catch (error) {
            console.error("Export failed", error);
            toast.error("Failed to export data.");
        } finally {
            setIsExporting(false);
        }
    };

    const renderRows = (nodes: ReportNode[], level: number = 0) => {
        return nodes.map((node) => {
            const isExpanded = expandedRows[node.id];
            const hasChildren = node.children && node.children.length > 0;
            const paddingLeft = `${level * 20 + 10}px`;
            const isTask = node.type === 'task';

            return (
                <React.Fragment key={node.id}>
                    <TableRow className={cn(
                        "hover:bg-muted/50 transition-colors",
                        level === 0 ? "font-semibold bg-slate-50" : "",
                        level === 1 ? "bg-white" : "",
                        level === 2 ? "text-muted-foreground text-sm italic" : ""
                    )}>
                        <TableCell style={{ paddingLeft }}>
                            <div className="flex items-center gap-2">
                                {hasChildren ? (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0"
                                        onClick={() => toggleExpand(node.id)}
                                    >
                                        {isExpanded ? <Minus className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                                    </Button>
                                ) : (
                                    <div className="w-6" />
                                )}
                                <span>{node.name}</span>
                            </div>
                        </TableCell>
                        <TableCell className="text-center">{node.stats.total_tasks}</TableCell>
                        <TableCell className="text-right">{formatDuration(node.stats.est_minutes)}</TableCell>
                        <TableCell className="text-right">{formatDuration(node.stats.spend_minutes)}</TableCell>
                        <TableCell className="text-right">
                            {isTask ? '-' : (
                                <span className={node.stats.idle_minutes > 0 ? "text-red-600 font-medium" : "text-green-600"}>
                                    {formatDuration(node.stats.idle_minutes)}
                                </span>
                            )}
                        </TableCell>
                    </TableRow>
                    {hasChildren && isExpanded && renderRows(node.children, level + 1)}
                </React.Fragment>
            );
        });
    };

    return (
        <Card className="p-0">
            <CardContent className="p-0">

                <div className="p-4 flex items-center justify-between border-b">
                    <div className="text-sm text-muted-foreground">
                        {data.length > 0 ? "Report Data" : "No Data"}
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleExport}
                            disabled={isExporting || data.length === 0 || isLoading}
                            title="Export report to Excel"
                        >
                            <FileSpreadsheet className="h-4 w-4 mr-1" />
                            {isExporting ? 'Processing...' : 'Export to Excel'}
                        </Button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    {isLoading && <IndeterminateBar />}
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[400px]">User / Date / Task</TableHead>
                                <TableHead className="text-center">Total Tasks</TableHead>
                                <TableHead className="text-right">Est Hrs</TableHead>
                                <TableHead className="text-right">Total Hrs Spend</TableHead>
                                <TableHead className="text-right">Idle Hrs</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8">
                                        <div className="flex justify-center items-center gap-2 text-muted-foreground">
                                            <RefreshCw className="animate-spin h-4 w-4" /> Loading...
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                        No records found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                renderRows(data)
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
});

export default UserDetailedDashboard;
