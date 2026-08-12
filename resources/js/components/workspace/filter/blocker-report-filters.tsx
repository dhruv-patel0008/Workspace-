import { TASK_PRIORITIES, TASK_STATUSES, TaskFilter } from "@/types/taskenums"
import { AjaxSelect } from "@/components/ajax-select"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Department } from "@/types/workspace";
import { TaskType } from "@/types/task";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";

const toUtcDateString = (date: Date) => {
    const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    return utcDate.toISOString().split("T")[0]
}

const serializeDateRange = (range?: DateRange) => {
    if (!range?.from || !range?.to) return undefined
    return JSON.stringify({
        from: toUtcDateString(range.from),
        to: toUtcDateString(range.to)
    })
}

const parseDateRange = (value?: string): DateRange | undefined => {
    if (!value) return undefined
    try {
        const parsed = JSON.parse(value)
        const toDate = (val?: string) => {
            if (!val) return undefined
            const datePart = val.includes("T") ? val.split("T")[0] : val
            return new Date(`${datePart}T00:00:00Z`)
        }
        return { from: toDate(parsed.from), to: toDate(parsed.to) }
    } catch (e) {
        return undefined
    }
}

interface ExtendedTaskFilter extends TaskFilter {
    project_manager?: string | number;
    department?: string | number;
    taskType?: string | number;
}

interface BlockerReportFiltersProps {
    taskFilter: ExtendedTaskFilter;
    setTaskFilter: (filter: ExtendedTaskFilter) => void;
    departments: Department[];
    taskTypes: TaskType[];
}

export default function BlockerReportFilters({
    taskFilter,
    setTaskFilter,
    departments,
    taskTypes
}: BlockerReportFiltersProps) {

    return (
        <Card>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 p-4">
                <Select value={taskFilter?.status || "all"} onValueChange={(value) => { setTaskFilter({ ...taskFilter, status: value }) }}>
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Filter by Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        {Object.entries(TASK_STATUSES).map(([key, text]) => (
                            <SelectItem key={key} value={key}>{text}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select value={taskFilter?.priority || "all"} onValueChange={(value) => { setTaskFilter({ ...taskFilter, priority: value }) }}>
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Filter by Priority" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Priorities</SelectItem>
                        {Object.entries(TASK_PRIORITIES).map(([key, text]) => (
                            <SelectItem key={key} value={key}>{text}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <AjaxSelect
                    id="client-select"
                    placeholder="Filter by Client"
                    ajaxUrl={route("api.filters.clients")}
                    loadedOptions={[]}
                    onSelectionChange={(selected) => { setTaskFilter({ ...taskFilter, client: selected?.value }) }}
                    className="w-full"
                />

                <AjaxSelect
                    id="assignee-select"
                    placeholder="Filter by Assignee"
                    ajaxUrl={route("api.filters.users")}
                    loadedOptions={[]}
                    onSelectionChange={(selected) => { setTaskFilter({ ...taskFilter, assignee: selected?.value }) }}
                    className="w-full"
                />

                <AjaxSelect
                    id="pm-select"
                    placeholder="Filter by Project Manager"
                    ajaxUrl={route("api.filters.project-managers")}
                    loadedOptions={[]}
                    onSelectionChange={(selected) => { setTaskFilter({ ...taskFilter, project_manager: selected?.value }) }}
                    className="w-full"
                />

                <Select value={taskFilter?.department ? taskFilter.department.toString() : "all"} onValueChange={(value) => { setTaskFilter({ ...taskFilter, department: value }) }}>
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Filter by Department" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {departments.map((dept) => (
                            <SelectItem key={dept.id} value={dept.id.toString()}>{dept.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select value={taskFilter?.taskType ? taskFilter.taskType.toString() : "all"} onValueChange={(value) => { setTaskFilter({ ...taskFilter, taskType: value }) }}>
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Filter by Type" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {taskTypes.map((type) => (
                            <SelectItem key={type.id} value={type.id.toString()}>{type.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <DateRangePicker
                    id="created-at-range"
                    placeholder="Received Date Range"
                    onDateRangeChange={(range) => {
                        setTaskFilter({ ...taskFilter, created_at: serializeDateRange(range) })
                    }}
                    className=""
                    defaultValue={parseDateRange(taskFilter.created_at)}
                />

                <DateRangePicker
                    id="due-date-range"
                    placeholder="Due Date Range"
                    onDateRangeChange={(range) => {
                        setTaskFilter({ ...taskFilter, due_date: serializeDateRange(range) })
                    }}
                    className=""
                    defaultValue={parseDateRange(taskFilter.due_date)}
                />
            </CardContent>
        </Card>
    )
}
