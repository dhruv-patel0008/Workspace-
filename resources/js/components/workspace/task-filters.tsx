import { TASK_PRIORITIES, TASK_STATUSES, TaskFilter } from "@/types/taskenums"
import { AjaxSelect } from "../ajax-select"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Department } from "@/types/workspace";
import { TaskType } from "@/types/task";
import { DateRangePicker } from "../ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { Checkbox } from "@/components/ui/checkbox";

const toUtcDateString = (date: Date) => {
    // Preserve the selected calendar day, but normalize to midnight UTC and drop the time portion
    const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    return utcDate.toISOString().split("T")[0] // YYYY-MM-DD in UTC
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

        return {
            from: toDate(parsed.from),
            to: toDate(parsed.to)
        }
    } catch (e) {
        console.error("Invalid date range filter", e)
        return undefined
    }
}

interface TaskFiltersProps {
    taskFilter: TaskFilter;
    setTaskFilter: (filter: TaskFilter) => void;
    departments: Department[];
    taskTypes: TaskType[];
    personalFilters?: boolean;
    showArchiveToggle?: boolean;
}

function groupTaskTypesByDepartment(taskTypes: TaskType[]) {
    const map = new Map<string, { name: string; types: TaskType[] }>();

    for (const type of taskTypes) {
        const key = type.department_id?.toString() ?? "unassigned";
        const name = type.department?.name ?? "Unassigned";

        if (!map.has(key)) {
            map.set(key, { name, types: [] });
        }
        map.get(key)!.types.push(type);
    }

    return Array.from(map.values());
}

export default function TaskFilters({ taskFilter, setTaskFilter, departments, taskTypes, personalFilters = false, showArchiveToggle = false }: TaskFiltersProps) {

    const archiveValue = taskFilter?.archived ?? "active";
    const taskTypesByDepartment = groupTaskTypesByDepartment(taskTypes);

    return (
        <>
            <Card>
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {!personalFilters && (
                        <Select value={taskFilter?.status} onValueChange={(value) => { setTaskFilter({ ...taskFilter, status: value }) }}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Filter by Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                {Object.entries(TASK_STATUSES).map(([key, text]) => (
                                    <SelectItem key={key} value={key}>
                                        {text}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                    <Select value={taskFilter?.priority} onValueChange={(value) => { setTaskFilter({ ...taskFilter, priority: value }) }}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Filter by Priority" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            {Object.entries(TASK_PRIORITIES).map(([key, text]) => (
                                <SelectItem key={key} value={key}>
                                    {text}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <AjaxSelect
                        id="country-select-2"
                        placeholder="Filter by Client"
                        ajaxUrl={route("api.filters.clients")}
                        loadedOptions={[]}
                        onSelectionChange={(selected) => { setTaskFilter({ ...taskFilter, client: selected?.value }) }}
                        className="w-full"
                    />
                    {!personalFilters && (
                        <AjaxSelect
                            id="country-select-2"
                            placeholder="Filter by Assignee"
                            ajaxUrl={route("api.filters.users")}
                            loadedOptions={[]}
                            onSelectionChange={(selected) => { setTaskFilter({ ...taskFilter, assignee: selected?.value }) }}
                            className="w-full"
                        />
                    )}
                    {!personalFilters && (
                        <Select value={taskFilter?.department} onValueChange={(value) => { setTaskFilter({ ...taskFilter, department: value }) }}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Filter by Department" />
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
                    )}
                    <Select value={taskFilter?.taskType} onValueChange={(value) => { setTaskFilter({ ...taskFilter, taskType: value }) }}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Filter by Type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Types</SelectItem>
                            {taskTypesByDepartment.map((group) => (
                                <SelectGroup key={group.name}>
                                    <SelectLabel>{group.name}</SelectLabel>
                                    {group.types.map((type) => (
                                        <SelectItem key={type.id} value={type.id.toString()}>
                                            {type.name}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            ))}
                        </SelectContent>
                    </Select>

                    <DateRangePicker
                        id="created-at-range"
                        placeholder="Created At Range"
                        defaultValue={parseDateRange(taskFilter.created_at)}
                        onDateRangeChange={(range) => {
                            setTaskFilter({
                                ...taskFilter,
                                created_at: serializeDateRange(range)
                            })
                        }}
                    />

                    {/* Due Date Range */}
                    <DateRangePicker
                        id="due-date-range"
                        placeholder="Due Date Range"
                        defaultValue={parseDateRange(taskFilter.due_date)}
                        onDateRangeChange={(range) => {
                            setTaskFilter({
                                ...taskFilter,
                                due_date: serializeDateRange(range)
                            })
                        }}
                    />
                    {showArchiveToggle && !personalFilters && (
                        <div className="flex items-center gap-3">
                            <Checkbox
                                id="toggle-archived"
                                checked={archiveValue === "archived"}
                                onCheckedChange={(checked) => {
                                    setTaskFilter({
                                        ...taskFilter,
                                        archived: checked ? "archived" : "active"
                                    })
                                }}
                            />
                            <label htmlFor="toggle-archived" className="text-sm text-muted-foreground whitespace-nowrap">
                                Include archived tasks
                            </label>
                        </div>
                    )}

                    {showArchiveToggle && !personalFilters && (
                        <div className="flex items-center gap-3">
                            <Checkbox
                                id="toggle-overdue"
                                checked={taskFilter?.overdue === true || taskFilter?.overdue === "true"}
                                onCheckedChange={(checked) => {
                                    setTaskFilter({
                                        ...taskFilter,
                                        overdue: checked === true ? true : undefined
                                    })
                                }}
                            />
                            <label htmlFor="toggle-overdue" className="text-sm text-muted-foreground whitespace-nowrap">
                                Show overdue tasks
                            </label>
                        </div>
                    )}

                    <div className="flex items-center gap-3">
                        <Checkbox
                            id="toggle-flagged"
                            checked={taskFilter?.flagged === true || taskFilter?.flagged === "true"}
                            onCheckedChange={(checked) => {
                                setTaskFilter({
                                    ...taskFilter,
                                    flagged: checked === true ? true : undefined
                                })
                            }}
                        />
                        <label htmlFor="toggle-flagged" className="text-sm text-muted-foreground whitespace-nowrap">
                            Flagged only
                        </label>
                    </div>
                </CardContent>
            </Card>
        </>
    )
}
