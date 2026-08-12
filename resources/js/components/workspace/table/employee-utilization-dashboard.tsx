import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import IndeterminateBar from "@/components/ui/indeterminate-bar";
import { RefreshCw, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UtilizationFilter } from "../filter/employee-utilization-filters";
import { debounce } from "lodash";
import { exportToExcel } from "@/lib/export-utils";
import { toast } from "sonner";

const REPORT_HEADERS = [
    "User Name",
    "Department",
    "Shift Hours",
    "Total Working Hrs",
    "Idle Hours",
    "Est. Working Hrs"
];

interface UserStats {
    id: number;
    name: string;
    department_name: string;
    shift_minutes: number;
    worked_minutes: number;
    idle_minutes: number;
    estimated_minutes: number;
}

interface DepartmentGroup {
    department_name: string;
    users: UserStats[];
    summary: {
        shift_minutes: number;
        worked_minutes: number;
        idle_minutes: number;
        estimated_minutes: number;
    }
}

export interface EmployeeUtilizationDashboardHandle {
    refresh: () => void;
}

interface Props {
    filter: UtilizationFilter;
    onRefreshStateChange?: (loading: boolean) => void;
    onLastUpdatedChange?: (date: Date) => void;
}

const formatMinutes = (rawMinutes: number) => {
    const totalMinutes = Math.round(Math.abs(rawMinutes));

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (minutes === 0) return `${hours}h`;
    if (hours === 0) return `${minutes}m`;

    return `${hours}h ${minutes}m`;
};

const EmployeeUtilizationDashboard = forwardRef<EmployeeUtilizationDashboardHandle, Props>(({ filter, onRefreshStateChange, onLastUpdatedChange }, ref) => {

    const [data, setData] = useState<DepartmentGroup[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    const fetchReport = async (currentFilter: UtilizationFilter) => {
        setIsLoading(true);
        if (onRefreshStateChange) onRefreshStateChange(true);

        const u = new URL(route('api.employeeUtilizationReport.index'), window.location.origin);

        if (currentFilter.department_id) {
            u.searchParams.set('department_id', currentFilter.department_id.toString());
        }

        if (currentFilter.created_at) {
            u.searchParams.set('created_at', currentFilter.created_at);
        }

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

    const debouncedFetch = useCallback(debounce((nextFilter: UtilizationFilter) => {
        fetchReport(nextFilter);
    }, 500), []);

    useEffect(() => {
        setIsLoading(true);
        debouncedFetch(filter);
        return () => debouncedFetch.cancel();
    }, [
        filter.department_id,
        filter.created_at,
        debouncedFetch
    ]);

    const handleExport = async () => {
        if (isExporting || data.length === 0) return;
        setIsExporting(true);

        try {
            const aoaData: (string | number)[][] = [];

            data.forEach(group => {
                aoaData.push([group.department_name, "", "", "", "", ""]);

                group.users.forEach(user => {
                    aoaData.push([
                        user.name,
                        group.department_name,
                        formatMinutes(user.shift_minutes),
                        formatMinutes(user.worked_minutes),
                        formatMinutes(user.idle_minutes),
                        formatMinutes(user.estimated_minutes),
                    ]);
                });

                aoaData.push([
                    "Total",
                    group.department_name,
                    formatMinutes(group.summary.shift_minutes),
                    formatMinutes(group.summary.worked_minutes),
                    formatMinutes(group.summary.idle_minutes),
                    formatMinutes(group.summary.estimated_minutes),
                ]);

                aoaData.push([]);
            });

            const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
            const filename = `employee_utilization_${dateStr}`;

            // @ts-ignore
            exportToExcel(aoaData, REPORT_HEADERS, filename);
            toast.success("Export successful!");

        } catch (error) {
            console.error("Export failed", error);
            toast.error("Failed to export data.");
        } finally {
            setIsExporting(false);
        }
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
                                <TableHead className="w-[200px]">User Name</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead className="text-right">Shift Hours</TableHead>
                                <TableHead className="text-right">Total Working Hrs</TableHead>
                                <TableHead className="text-right text-red-600">Idle Hours</TableHead>
                                <TableHead className="text-right">Est. Working Hrs</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={REPORT_HEADERS.length} className="text-center py-8">
                                        <div className="flex justify-center items-center gap-2 text-muted-foreground">
                                            <RefreshCw className="animate-spin h-4 w-4" /> Loading report...
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={REPORT_HEADERS.length} className="text-center py-8 text-muted-foreground">
                                        No records found for the selected date range.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                data.map((group, index) => (
                                    <React.Fragment key={index}>
                                        {group.users.map((user) => (
                                            <TableRow key={user.id}>
                                                <TableCell className="font-medium">{user.name}</TableCell>
                                                <TableCell>{group.department_name}</TableCell>
                                                <TableCell className="text-right">{formatMinutes(user.shift_minutes)}</TableCell>
                                                <TableCell className="text-right font-semibold text-blue-600">{formatMinutes(user.worked_minutes)}</TableCell>
                                                <TableCell className="text-right text-red-600 font-medium">
                                                    {formatMinutes(user.idle_minutes)}
                                                </TableCell>
                                                <TableCell className="text-right text-muted-foreground">
                                                    {formatMinutes(user.estimated_minutes)}
                                                </TableCell>
                                            </TableRow>
                                        ))}

                                        <TableRow className="bg-muted/50 font-bold border-t-2 border-muted">
                                            <TableCell>Total</TableCell>
                                            <TableCell>{group.department_name}</TableCell>
                                            <TableCell className="text-right">{formatMinutes(group.summary.shift_minutes)}</TableCell>
                                            <TableCell className="text-right text-blue-800">{formatMinutes(group.summary.worked_minutes)}</TableCell>
                                            <TableCell className="text-right text-red-700">{formatMinutes(group.summary.idle_minutes)}</TableCell>
                                            <TableCell className="text-right">{formatMinutes(group.summary.estimated_minutes)}</TableCell>
                                        </TableRow>
                                    </React.Fragment>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
});

export default EmployeeUtilizationDashboard;
