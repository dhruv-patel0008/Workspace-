import React from 'react';
import { Department, SlaPolicy } from "@/types/workspace";
import { ReportFilter } from "@/components/workspace/table/SlaReportDashboard";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search as SearchIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { AjaxSelect } from "@/components/ajax-select";
import { TaskStatusKey, TASK_STATUSES } from "@/types/taskenums"

interface SlaTaskDetailReportFiltersProps {
    taskFilter: ReportFilter;
    setTaskFilter: (newFilter: Partial<ReportFilter>) => void;
    departments: Department[];
    slaPolicies: SlaPolicy[];
    taskStatuses: TaskStatusKey[];
    personalFilters?: boolean;
}

export default function SlaTaskDetailReportFilters({
    taskFilter,
    setTaskFilter,
    departments,
    slaPolicies,
    taskStatuses,
    personalFilters = false,
}: SlaTaskDetailReportFiltersProps) {

    // Ensure all filter properties are treated as potentially undefined for 'all' cases
    const { created_at, department_id, sla_policy_id, only_late_tasks, task_status, assignee_id, show_completed, q } = taskFilter;

    const formatStatusString = (status: string) => {
        return status.replace(/_/g, ' ').split(' ').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
    }

    return (
        <Card>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">



                {/* 2. Department Filter (Unchanged) */}
                <div className="space-y-2">
                    <Label htmlFor="department-select">Department</Label>
                    <Select
                        value={department_id?.toString() || 'all'}
                        onValueChange={(value) => setTaskFilter({ department_id: value === 'all' ? undefined : value })}
                    >
                        <SelectTrigger id="department-select">
                            <SelectValue placeholder="All Departments" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Departments</SelectItem>
                            {departments.map((d) => (
                                <SelectItem key={d.id} value={String(d.id)}>
                                    {d.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* 5. Assignee Filter (Unchanged) */}
                {!personalFilters && (
                    <div className="space-y-2">
                        <Label htmlFor="assignee-select">Assignee</Label>
                        <AjaxSelect
                            id="assignee-select"
                            placeholder="Filter by Assignee"
                            ajaxUrl={route("api.filters.users")}
                            loadedOptions={[]}
                            onSelectionChange={(selected) => {
                                setTaskFilter({ assignee_id: selected?.value })
                            }}
                            className="w-full"
                        />
                    </div>
                )}

                {/* 4. Task Status Filter (WITH CONSISTENCY FIX) */}
                {!personalFilters && (
                    <div className="space-y-2">
                        <Label htmlFor="status-select">Task Status</Label>
                        <Select
                            value={task_status?.toString() || 'all'}
                            onValueChange={(value) => {
                                const isCompletedOrCancelled = ['completed', 'cancelled'].includes(value);

                                setTaskFilter({
                                    task_status: value === 'all' ? undefined : value,
                                    // If a completed/cancelled status is chosen, ensure the show_completed flag is true
                                    show_completed: isCompletedOrCancelled ? true : show_completed
                                });
                            }}
                        >
                            <SelectTrigger id="status-select">
                                <SelectValue placeholder={taskStatuses.length > 0 ? "Filter by Status" : "Loading Statuses..."} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                {(taskStatuses.length > 0 ? taskStatuses : Object.keys(TASK_STATUSES)).map((status) => (
                                    <SelectItem key={status} value={status}>
                                        {formatStatusString(status)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}

                {/* 6. Created Date Range Picker (Unchanged) */}
                <div className="space-y-2">
                    <Label htmlFor="created-at-range">Created Date Range</Label>
                    <DateRangePicker
                        id="created-at-range"
                        placeholder="Created At Range"
                        defaultValue={taskFilter.created_at
                            ? JSON.parse(taskFilter.created_at.toString())
                            : undefined}
                        onDateRangeChange={(range) => {
                            setTaskFilter({
                                created_at: range?.from && range.to
                                    ? JSON.stringify(range)
                                    : undefined
                            })
                        }}
                    />
                </div>

                {/* 3. SLA Policy Filter (Unchanged) */}
                <div className="space-y-2">
                    <Label htmlFor="sla-select">SLA Policy</Label>
                    <Select
                        value={sla_policy_id?.toString() || 'all'}
                        onValueChange={(value) => setTaskFilter({ sla_policy_id: value === 'all' ? undefined : value })}
                    >
                        <SelectTrigger id="sla-select">
                            <SelectValue placeholder="All SLA Policies" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Policies</SelectItem>
                            {slaPolicies.map((s) => (
                                <SelectItem key={s.id} value={String(s.id)}>
                                    {s.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* 1. Search Input (Unchanged) */}
                <div className="relative space-y-2">
                    <Label htmlFor="search-input">Search Task</Label>
                    <SearchIcon className="absolute left-3 mt-0.5 transform translate-y-2 text-muted-foreground h-4 w-4" />
                    <Input
                        id="search-input"
                        placeholder="ID or Title..."
                        value={q || ''}
                        onChange={(e) => setTaskFilter({ q: e.target.value })}
                        className="pl-10"
                    />
                </div>

                {/* 7. Checkboxes (Show Completed - Consistency Check) */}
                <div className="relative space-y-2">
                    <div className="flex flex-col pt-4 sm:flex-row md:flex-row lg:flex-row xl:flex-row gap-4 xl:col-span-2 justify-start items-end">

                        {/* Show Completed Checkbox (WITH CONSISTENCY FIX) */}
                        <div className="flex items-center space-x-2 h-10">
                            <Checkbox
                                id="show-completed"
                                checked={show_completed}
                                onCheckedChange={(checked) => setTaskFilter({
                                    show_completed: !!checked,
                                    // Always reset the specific status filter when toggling the scope
                                    task_status: undefined
                                })}
                            />
                            <Label htmlFor="show-completed">
                                Show Completed/Cancelled
                            </Label>
                        </div>
                    </div>
                </div>
                <div className="relative space-y-2">
                    <div className="flex flex-col pt-4 sm:flex-row md:flex-row lg:flex-row xl:flex-row gap-4 xl:col-span-2 justify-start items-end">
                        {/* Only Late Checkbox (Unchanged) */}
                        <div className="flex items-center space-x-2 h-10">
                            <Checkbox
                                id="only-late"
                                checked={only_late_tasks}
                                onCheckedChange={(checked) => setTaskFilter({ only_late_tasks: !!checked })}
                            />
                            <Label htmlFor="only-late">
                                Only Late Tasks
                            </Label>
                        </div>
                    </div>
                </div>

            </CardContent>
        </Card>
    );
}
