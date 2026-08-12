import React, { useCallback, useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import {
    Search,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Eye,
    Edit,
    Trash2,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    MoreHorizontal,
    Mail
} from 'lucide-react'
import { debounce } from 'lodash'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { router } from '@inertiajs/react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { showFormErrors } from '@/lib/utils'
import useAuth from '@/hooks/use-auth'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { DateRange } from 'react-day-picker'
import SendMinutesEmailDialog from './send-minutes-email-dialog'
import { PAGE_SIZE_OPTIONS } from '@/constants/pagination'
import IndeterminateBar from '../ui/indeterminate-bar'
import { formatDuration } from '@/lib/meeting-duration'

/* ---------- types ---------- */
interface Client {
    id: number;
    name: string
}

interface Creator {
    id: number;
    name: string
}

interface Props {
    clients: Client[]
    creators: Creator[]
}

interface MinutesRow {
    id: number
    client: { id: number; name: string; email?: string }
    meeting_date: string
    meeting_time: string
    meeting_end_date: string | null
    meeting_end_time: string | null
    creator: { id: number; name: string }
    created_at: string
    raw_minutes: string
    professional_mom: string
}

interface MinutesSort {
    sort: string;
    dir: "asc" | "desc";
}

interface MinutesFilter {
    client_id: string;
    created_by: string;
    meeting_date_range?: string;
}

const parseDateRange = (dateRangeString?: string): DateRange | undefined => {
    if (!dateRangeString) return undefined;
    try {
        const parsed = JSON.parse(dateRangeString);
        return {
            from: parsed.from ? new Date(parsed.from) : undefined,
            to: parsed.to ? new Date(parsed.to) : undefined
        };
    } catch (e) {
        return undefined;
    }
};

const formatDateForAPI = (date: Date | string): string => {
    if (typeof date === 'string') {
        const parsedDate = new Date(date);
        return parsedDate.toISOString().split('T')[0];
    }
    return date.toISOString().split('T')[0];
};

export default function MinutesIndexTable({ clients, creators }: Props) {
    const { can } = useAuth()

    /* ---------- state ---------- */
    const [search, setSearch] = useState('')
    const [minutesFilter, setMinutesFilter] = useState<MinutesFilter>({
        client_id: 'all',
        created_by: 'all',
    })
    const [minutes, setMinutes] = useState<MinutesRow[]>([])
    const [sort, setSort] = useState<MinutesSort>({ sort: 'meeting_date', dir: 'desc' })
    const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0])
    const [page, setPage] = useState(1)
    const [lastPage, setLastPage] = useState(1)
    const [menuOpenId, setMenuOpenId] = useState<number | undefined>(undefined)
    const [delId, setDelId] = useState<number | null>(null)
    const [isLoading, setIsLoading] = useState<boolean>(false)

    const [emailOpen, setEmailOpen] = useState(false)
    const [selectedMinute, setSelectedMinute] = useState<MinutesRow | null>(null)

    const debFetch = useCallback(
        debounce(async (q: string, filter: MinutesFilter, sort: string, dir: string, ps: number, p: number) => {
            const u = new URL(route('minutes.api'), window.location.origin)
            u.searchParams.set("q", q)
            u.searchParams.set("sort", sort)
            u.searchParams.set("dir", dir)
            u.searchParams.set("per_page", String(ps))
            u.searchParams.set("page", String(p))

            Object.entries(filter).forEach(([key, value]) => {
                if (value && value !== "all") {
                    if (key === 'meeting_date_range' && value) {
                        try {
                            const dateRange = parseDateRange(value);
                            if (dateRange?.from) u.searchParams.set("from", formatDateForAPI(dateRange.from));
                            if (dateRange?.to) u.searchParams.set("to", formatDateForAPI(dateRange.to));
                        } catch (e) { }
                    } else {
                        u.searchParams.set(key, value);
                    }
                }
            })

            try {
                setIsLoading(true)
                const res = await fetch(u)
                const json = await res.json()
                setMinutes(json.data ?? [])
                setLastPage(json.last_page ?? 1)
            } catch (err) {
                console.error("Error fetching minutes:", err)
            } finally {
                setIsLoading(false)
            }
        }, 500),
        []
    )

    useEffect(() => {
        debFetch(search, minutesFilter, sort.sort, sort.dir, pageSize, page)
        return () => debFetch.cancel()
    }, [search, minutesFilter, sort, pageSize, page, debFetch])

    const handleFilterChange = (key: keyof MinutesFilter, value: string) => {
        setMinutesFilter(prev => ({ ...prev, [key]: value }))
        setPage(1)
    }

    const handleDateRangeChange = (range: DateRange | undefined) => {
        setMinutesFilter(prev => ({
            ...prev,
            meeting_date_range: range?.from && range?.to ? JSON.stringify(range) : undefined
        }))
        setPage(1)
    }

    const handleSort = (col: string) => {
        setSort((prev) => ({
            sort: col,
            dir: prev.sort === col && prev.dir === "desc" ? "asc" : "desc"
        }))
    }
    const onEmailClick = (minute: MinutesRow) => {
        setMenuOpenId(undefined)
        setSelectedMinute(minute)
        setEmailOpen(true)
    }

    const sortIcon = (col: string) => {
        if (sort.sort !== col) return <ArrowUpDown className="ml-2 h-4 w-4" />
        return sort.dir === "asc" ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />
    }

    const formatTimeForDisplay = (timeString: string) => {
        const [hours, minutes] = timeString.split(':');
        const hoursNum = parseInt(hours, 10);
        const hour12 = hoursNum % 12 || 12;
        const ampm = hoursNum >= 12 ? 'PM' : 'AM';
        return `${hour12}:${minutes} ${ampm}`;
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
    }

    return (
        <div className="space-y-4">
            {/* Filters Card */}
            <Card>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        <div className="relative col-span-2">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search minutes..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        <Select
                            value={minutesFilter.client_id}
                            onValueChange={(value) => handleFilterChange('client_id', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Client" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Clients</SelectItem>
                                {clients.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)}>
                                        {c.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={minutesFilter.created_by}
                            onValueChange={(value) => handleFilterChange('created_by', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Created by" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Creators</SelectItem>
                                {creators.map((cr) => (
                                    <SelectItem key={cr.id} value={String(cr.id)}>
                                        {cr.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <DateRangePicker
                            id="meeting-date-range"
                            placeholder="Meeting Date Range"
                            defaultValue={parseDateRange(minutesFilter.meeting_date_range)}
                            onDateRangeChange={handleDateRangeChange}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Table Card */}
            <Card className="p-0">
                <CardContent className="p-0">
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>Show:</span>
                            <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(1); }}>
                                <SelectTrigger className="w-20 h-8"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {PAGE_SIZE_OPTIONS.map((size) => (
                                        <SelectItem key={size} value={String(size)}>
                                            {size}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <span>per page</span>
                        </div>
                    </div>

                    {isLoading && <IndeterminateBar />}

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead onClick={() => handleSort("client")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Client {sortIcon("client")}</div>
                                </TableHead>
                                <TableHead onClick={() => handleSort("meeting_date")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Meeting Date {sortIcon("meeting_date")}</div>
                                </TableHead>
                                <TableHead>Time</TableHead>
                                <TableHead>Duration</TableHead>
                                <TableHead onClick={() => handleSort("created_by")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Created By {sortIcon("created_by")}</div>
                                </TableHead>
                                <TableHead onClick={() => handleSort("created_at")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Created On {sortIcon("created_at")}</div>
                                </TableHead>
                                <TableHead className="text-center">Actions</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {minutes.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No minutes found</TableCell>
                                </TableRow>
                            ) : (
                                minutes.map((minute) => (
                                    <TableRow key={minute.id} className="hover:bg-muted/50">
                                        <TableCell><div className="font-medium">{minute.client.name}</div></TableCell>
                                        <TableCell>{formatDate(minute.meeting_date)}</TableCell>
                                        <TableCell>{formatTimeForDisplay(minute.meeting_time)}</TableCell>
                                        <TableCell>
                                            {formatDuration(
                                                minute.meeting_date,
                                                minute.meeting_time,
                                                minute.meeting_end_date ?? undefined,
                                                minute.meeting_end_time ?? undefined,
                                            ) ?? '—'}
                                        </TableCell>
                                        <TableCell>{minute.creator.name}</TableCell>
                                        <TableCell>{formatDate(minute.created_at)}</TableCell>
                                        <TableCell className="text-center">
                                            <DropdownMenu open={menuOpenId === minute.id} onOpenChange={(open) => setMenuOpenId(open ? minute.id : undefined)}>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem onClick={() => router.visit(route('minutes.show', minute.id))}>
                                                        <Eye className="h-4 w-4 mr-2" /> View
                                                    </DropdownMenuItem>

                                                    {/* Send Email Action */}
                                                    <DropdownMenuItem onClick={() => onEmailClick(minute)}>
                                                        <Mail className="h-4 w-4 mr-2" /> Send Email
                                                    </DropdownMenuItem>

                                                    {can('minutes.edit') && (
                                                        <DropdownMenuItem onClick={() => router.visit(route('minutes.edit', minute.id))}>
                                                            <Edit className="h-4 w-4 mr-2" /> Edit
                                                        </DropdownMenuItem>
                                                    )}
                                                    {can('minutes.delete') && (
                                                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setDelId(minute.id); }} className="text-red-500 hover:text-red-600 focus:text-red-600">
                                                            <Trash2 className="h-4 w-4 mr-2" /> Delete
                                                        </DropdownMenuItem>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination */}
                    {lastPage > 0 && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">
                                Page {page} of {lastPage}
                            </div>

                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => setPage(1)} disabled={page === 1} className="h-8 w-8 p-0">
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1} className="h-8 w-8 p-0">
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.min(5, lastPage) }, (_, i) => {
                                        let pageNumber: number
                                        if (lastPage <= 5) pageNumber = i + 1
                                        else if (page <= 3) pageNumber = i + 1
                                        else if (page >= lastPage - 2) pageNumber = lastPage - 4 + i
                                        else pageNumber = page - 2 + i
                                        return (
                                            <Button key={pageNumber} variant={page === pageNumber ? "default" : "outline"} size="sm" onClick={() => setPage(pageNumber)} className="h-8 w-8 p-0">
                                                {pageNumber}
                                            </Button>
                                        )
                                    })}
                                </div>
                                <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page === lastPage} className="h-8 w-8 p-0">
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setPage(lastPage)} disabled={page === lastPage} className="h-8 w-8 p-0">
                                    <ChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Delete Confirmation */}
            <AlertDialog open={!!delId} onOpenChange={(open) => { if (!open) { setDelId(null); setMenuOpenId(undefined); } }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Minutes</AlertDialogTitle>
                        <AlertDialogDescription>Are you sure you want to delete these minutes? This action cannot be undone.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => {
                            if (delId) {
                                router.delete(route('minutes.destroy', delId), {
                                    preserveScroll: true,
                                    onSuccess: () => { setDelId(null); setMenuOpenId(undefined); debFetch(search, minutesFilter, sort.sort, sort.dir, pageSize, page); },
                                    onError: (e) => showFormErrors(e),
                                })
                            }
                        }} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <SendMinutesEmailDialog
                open={emailOpen}
                onOpenChange={setEmailOpen}
                minute={selectedMinute}
            />
        </div>
    )
}
