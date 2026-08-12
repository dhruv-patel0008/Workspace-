import { TaskFilter } from "@/types/taskenums"
import { Card, CardContent } from "@/components/ui/card"
import { DateRangePicker } from "../ui/date-range-picker";
import React from 'react';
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
        const toDate = (val?: string) => val ? new Date(`${val.split("T")[0]}T00:00:00Z`) : undefined

        return {
            from: toDate(parsed.from),
            to: toDate(parsed.to)
        }
    } catch (e) {
        return undefined;
    }
}

// Use a simple interface alias for clarity, though it maps to TaskFilter structure
interface UserTaskReportFilterProps {
    taskFilter: TaskFilter;
    setTaskFilter: (filter: TaskFilter) => void;
}

/**
 * Filter component specifically for the User Task Report,
 * containing only the mandatory 'created_at' date range filter.
 */
export default function UserTaskReportFilters({ taskFilter, setTaskFilter }: UserTaskReportFilterProps) {

    // Helper to extract the date range object from the JSON string for DateRangePicker.
    const getInitialDateRange = () => {
        try {
            return taskFilter.created_at
                ? JSON.parse(taskFilter.created_at)
                : undefined;
        } catch (e) {
            return undefined;
        }
    };

    return (
        <Card className="mb-4">
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <DateRangePicker
                    id="created-at-range"
                    placeholder="Task Received Date Range"
                    defaultValue={parseDateRange(taskFilter.created_at)}
                    onDateRangeChange={(range) => {
                        setTaskFilter({
                            ...taskFilter,
                            created_at: serializeDateRange(range)
                        })
                    }}
                />
            </CardContent>
        </Card>
    )
}
