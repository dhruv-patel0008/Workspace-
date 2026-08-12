import { TaskFilter } from "@/types/taskenums"
import { Card, CardContent } from "@/components/ui/card"
import { DateRangePicker } from "../../ui/date-range-picker";
import React from 'react';
import { Department, SlaPolicy } from "@/types/workspace";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox"; // Import Checkbox

// Define the filter properties for this specific report
interface ReportFilter extends TaskFilter {
    department_id: string | number;
    sla_policy_id: string | number;
    created_at?: string | object; // Date filter applies to created_at
    only_late_tasks: boolean; // NEW filter
}

interface SlaTaskDetailFilterProps {
    taskFilter: ReportFilter;
    setTaskFilter: (filter: Partial<ReportFilter>) => void;
    departments: Department[];
    slaPolicies: SlaPolicy[];
}

/**
 * Filter component specifically for the SLA Task Detail Report.
 */
export default function SlaTaskDetailReportFilters({ taskFilter, setTaskFilter, departments, slaPolicies }: SlaTaskDetailFilterProps) {

    const getInitialDateRange = () => {
        try {
            // Note: Now using taskFilter.created_at
            return taskFilter.created_at
                ? JSON.parse(taskFilter.created_at as string)
                : undefined;
        } catch (e) {
            return undefined;
        }
    };

    return (
        <Card className="mb-4 p-0">
            <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Date Range Filter (Created Date) */}
                <div className="space-y-1">
                    <Label htmlFor="created-at-range">Task Creation Date Range</Label>
                    <DateRangePicker
                        id="created-at-range"
                        placeholder="Creation Date Range"
                        defaultValue={getInitialDateRange()}
                        onDateRangeChange={(range) => {
                            setTaskFilter({
                                created_at: range.from && range.to
                                    ? JSON.stringify(range)
                                    : undefined
                            })
                        }}
                    />
                </div>

                {/* Department Filter (unchanged) */}
                <div className="space-y-1">
                    <Label htmlFor="department_filter">Department</Label>
                    <Select
                        value={taskFilter.department_id?.toString() || "all"}
                        onValueChange={(value) => setTaskFilter({ department_id: value })}
                    >
                        <SelectTrigger id="department_filter">
                            <SelectValue placeholder="All Departments" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Departments</SelectItem>
                            {departments.map((dept) => (
                                <SelectItem key={dept.id} value={dept.id.toString()}>
                                    {dept.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* SLA Policy Filter (unchanged) */}
                <div className="space-y-1">
                    <Label htmlFor="sla_policy_filter">SLA Policy</Label>
                    <Select
                        value={taskFilter.sla_policy_id?.toString() || "all"}
                        onValueChange={(value) => setTaskFilter({ sla_policy_id: value })}
                    >
                        <SelectTrigger id="sla_policy_filter">
                            <SelectValue placeholder="All Policies" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Policies</SelectItem>
                            {slaPolicies.map((policy) => (
                                <SelectItem key={policy.id} value={policy.id.toString()}>
                                    {policy.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* NEW: Only Late Tasks Checkbox */}
                <div className="flex items-center space-x-2 self-end pb-1">
                    <Checkbox
                        id="only_late_tasks"
                        checked={taskFilter.only_late_tasks}
                        onCheckedChange={(checked) => setTaskFilter({ only_late_tasks: !!checked })}
                    />
                    <Label htmlFor="only_late_tasks" className="text-sm font-medium cursor-pointer">
                        Show Only Late Tasks
                    </Label>
                </div>
            </CardContent>
        </Card>
    )
}
