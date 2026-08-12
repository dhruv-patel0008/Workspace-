"use client"

import { useState } from "react"
import { Calendar, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { DateRange as ReactDayPickerDateRange, SelectRangeEventHandler } from "react-day-picker"
import { format } from "date-fns"

interface DateRange {
    from: Date | undefined
    to: Date | undefined
}

interface DateRangePickerProps {
    id?: string
    placeholder?: string
    onDateRangeChange?: (dateRange: DateRange | undefined) => void
    className?: string
    defaultValue?: DateRange
}

export function DateRangePicker({
    id,
    placeholder = "Select date range...",
    onDateRangeChange,
    className,
    defaultValue,
}: DateRangePickerProps) {
    const [dateRange, setDateRange] = useState<DateRange>(defaultValue || { from: undefined, to: undefined })
    const [isOpen, setIsOpen] = useState(false)

    const handleDateRangeSelect: SelectRangeEventHandler = (range: ReactDayPickerDateRange | undefined) => {
        if (!range) {
            const newRange = { from: undefined, to: undefined }
            setDateRange(newRange)
            onDateRangeChange?.(undefined)
            return
        }

        const newDateRange = {
            from: range.from,
            to: range.to
        };

        setDateRange(newDateRange)

        // Only call onDateRangeChange when both dates are selected
        if (range.from && range.to) {
            onDateRangeChange?.(newDateRange)
            // Close popover when both dates are selected
            setIsOpen(false)
        } else if (range.from) {
            // If only from date is selected, update the state but don't call onDateRangeChange yet
            setDateRange(newDateRange)
        }
    }

    const clearDateRange = (e: React.MouseEvent) => {
        e.stopPropagation()
        const newRange = { from: undefined, to: undefined }
        setDateRange(newRange)
        onDateRangeChange?.(undefined)
    }

    const formatDateRange = (range: DateRange) => {
        if (!range.from) return ""
        if (!range.to) return format(range.from, 'LLL dd, y')
        return `${format(range.from, 'LLL dd, y')} - ${format(range.to, 'LLL dd, y')}`
    }

    const displayValue = formatDateRange(dateRange)

    return (
        <div className={cn("relative", className)}>
            <Popover open={isOpen} onOpenChange={setIsOpen}>
                <PopoverTrigger asChild>
                    <Button
                        id={id}
                        variant="outline"
                        className={cn(
                            "w-full justify-start text-left font-normal",
                            !displayValue && "text-muted-foreground"
                        )}
                    >
                        <Calendar className="mr-2 h-4 w-4" />
                        {displayValue || placeholder}
                        {dateRange.from && (
                            <X
                                className="ml-auto h-4 w-4 text-muted-foreground hover:text-foreground"
                                onClick={clearDateRange}
                            />
                        )}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                        initialFocus
                        mode="range"
                        defaultMonth={dateRange.from}
                        selected={dateRange}
                        onSelect={handleDateRangeSelect}
                        numberOfMonths={2}
                    />
                </PopoverContent>
            </Popover>
        </div>
    )
}
