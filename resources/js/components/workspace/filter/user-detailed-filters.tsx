import { Department } from "@/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";

export interface UserDetailedFilter {
    department_id: string | number | undefined;
    created_at: string | undefined;
    show_empty: boolean;
}

interface Props {
    filter: UserDetailedFilter;
    setFilter: (f: UserDetailedFilter) => void;
    departments: Department[];
}

export default function UserDetailedFilters({ filter, setFilter, departments }: Props) {

    if (!filter) return null;

    const dateRange: DateRange | undefined = filter.created_at ? (() => {
        try {
            const parsed = JSON.parse(filter.created_at);
            return {
                from: parsed.from ? new Date(parsed.from) : undefined,
                to: parsed.to ? new Date(parsed.to) : undefined,
            };
        } catch { return undefined; }
    })() : undefined;

    const onDateSelect = (range: DateRange | undefined) => {
        if (!range?.from) return;
        const formatDate = (d: Date) => format(d, 'yyyy-MM-dd');
        const json = JSON.stringify({
            from: formatDate(range.from),
            to: range.to ? formatDate(range.to) : formatDate(range.from)
        });
        setFilter({ ...filter, created_at: json });
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="space-y-1 col-span-3">
                <Label>Date Range</Label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant={"outline"}
                            className={cn(
                                "w-full justify-start text-left font-normal",
                                !dateRange && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from ? (
                                dateRange.to ? (
                                    <>{format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}</>
                                ) : (format(dateRange.from, "LLL dd, y"))
                            ) : (<span>Pick a date</span>)}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            initialFocus
                            mode="range"
                            defaultMonth={dateRange?.from}
                            selected={dateRange}
                            onSelect={onDateSelect}
                            numberOfMonths={2}
                        />
                    </PopoverContent>
                </Popover>
            </div>

            <div className="space-y-1 col-span-3">
                <Label>Department</Label>
                <Select
                    value={filter.department_id?.toString() || "all"}
                    onValueChange={(val) => setFilter({ ...filter, department_id: val === "all" ? undefined : val })}
                >
                    <SelectTrigger><SelectValue placeholder="All Departments" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {departments.map((d) => (
                            <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="flex items-center space-x-2 col-span-3 mb-2">
                <Checkbox
                    id="show_empty"
                    checked={filter.show_empty}
                    onCheckedChange={(checked) => setFilter({ ...filter, show_empty: checked === true })}
                />
                <Label htmlFor="show_empty" className="cursor-pointer">Show users with 0 data</Label>
            </div>
        </div>
    );
}
