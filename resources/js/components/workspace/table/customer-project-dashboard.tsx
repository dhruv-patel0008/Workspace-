import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useState, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import IndeterminateBar from "@/components/ui/indeterminate-bar";
import { RefreshCw, FileSpreadsheet, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomerProjectFilter } from "../filter/customer-project-filters";
import { debounce } from "lodash";
import { exportToExcel } from "@/lib/export-utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Department } from "@/types";

interface ReportStats {
    total_tasks: number;
    total_est_minutes: number;
    total_spend_minutes: number;
}

interface ReportNode {
    id: string;
    name: string;
    type: 'team' | 'client' | 'category';
    stats: ReportStats;
    children: ReportNode[];
}

export interface CustomerProjectDashboardHandle {
    refresh: () => void;
}

interface Props {
    filter: CustomerProjectFilter;
    departments: Department[];
    onRefreshStateChange?: (loading: boolean) => void;
    onLastUpdatedChange?: (date: Date) => void; // New prop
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

const CustomerProjectDashboard = forwardRef<CustomerProjectDashboardHandle, Props>(({ filter, departments, onRefreshStateChange, onLastUpdatedChange }, ref) => {

    const [data, setData] = useState<ReportNode[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

    // --- Filter Summary Text Generation ---
    const filterSummaryText = useMemo(() => {
        const parts: string[] = [];

        if (filter.created_at) {
            try {
                const dates = JSON.parse(filter.created_at);
                if (dates.from && dates.to) {
                    parts.push(`Date: ${dates.from} to ${dates.to}`);
                }
            } catch (e) { }
        }

        if (parts.length === 0) return "Data retrieved based on all records";
        return `Data retrieved based on filter: ${parts.join(', ')} at ${new Date().toLocaleString()}`;
    }, [filter]);

    const fetchReport = async (currentFilter: CustomerProjectFilter) => {
        setIsLoading(true);
        if (onRefreshStateChange) onRefreshStateChange(true);

        const u = new URL(route('api.customerProjectReport.index'), window.location.origin);

        if (currentFilter.created_at) {
            u.searchParams.set('created_at', currentFilter.created_at);
        }

        if (currentFilter.show_empty) {
            u.searchParams.set('show_empty', 'true');
        }

        try {
            const res = await fetch(u);
            if (res.ok) {
                const json = await res.json();
                setData(json.data || []);
                // Notify parent of update
                if (onLastUpdatedChange) {
                    onLastUpdatedChange(new Date());
                }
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

    const debouncedFetch = useCallback(debounce((nextFilter: CustomerProjectFilter) => {
        fetchReport(nextFilter);
    }, 500), []);

    useEffect(() => {
        debouncedFetch(filter);
        return () => debouncedFetch.cancel();
    }, [filter.created_at, filter.show_empty, debouncedFetch]);

    const toggleExpand = (id: string) => {
        setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // --- Export Logic ---
    const handleExport = async () => {
        if (isExporting || data.length === 0) return;
        setIsExporting(true);

        try {
            const aoaData: (string | number)[][] = [];

            // 1. ADD SUMMARY ROW AT THE TOP
            aoaData.push([filterSummaryText, "", "", ""]);

            // 2. Add an empty spacer row
            aoaData.push([]);

            // 3. ADD HEADERS MANUALLY
            aoaData.push(["Hierarchy", "Total Tasks", "Total Est Hours", "Total Hrs Spend"]);

            // 4. Recursive function to flatten data
            const processNode = (node: ReportNode, depth: number) => {
                const indent = "    ".repeat(depth);

                aoaData.push([
                    indent + node.name,
                    node.stats.total_tasks,
                    formatDuration(node.stats.total_est_minutes),
                    formatDuration(node.stats.total_spend_minutes)
                ]);

                if (node.children && node.children.length > 0) {
                    node.children.forEach(child => processNode(child, depth + 1));
                }
            };

            data.forEach(node => processNode(node, 0));

            const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
            const filename = `customer_project_report_${dateStr}`;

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
                        <TableCell className="text-right">{formatDuration(node.stats.total_est_minutes)}</TableCell>
                        <TableCell className="text-right">{formatDuration(node.stats.total_spend_minutes)}</TableCell>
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
                                <TableHead className="w-[400px]">Team / Client / Department</TableHead>
                                <TableHead className="text-center">Total Tasks</TableHead>
                                <TableHead className="text-right">Total Est Hours</TableHead>
                                <TableHead className="text-right">Total Hrs Spend</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-8">
                                        <div className="flex justify-center items-center gap-2 text-muted-foreground">
                                            <RefreshCw className="animate-spin h-4 w-4" /> Loading...
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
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

export default CustomerProjectDashboard;
