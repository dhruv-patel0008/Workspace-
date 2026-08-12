import { useCallback, useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Search,
    Users,
    Phone,
    Mail,
    Calendar,
    RefreshCw,
    Zap,
    Edit,
    Eye,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    Layers,
} from "lucide-react"
import { debounce } from "lodash"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"
import { router } from "@inertiajs/react"
import { formatDate } from "@/types/taskenums"
import useAuth from "@/hooks/use-auth"
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination"
import { Service } from "@/types/workspace"
import { toast } from "sonner"

interface Team {
    id: number
    name: string
}

interface Props {
    teams: Team[]
}

interface ClientRow {
    id: number
    name: string
    email: string
    mobile: string
    status: "active" | "inactive"
    service_type: "recurring" | "one_time"
    onboarding_date: string | null
    accent_color?: string | null
    logo?: string | null
    team?: Team | null
    client_contacts?: {
        id: number
        name: string
        email: string
        mobile: string
    }[]
}

export default function ClientTable({ teams }: Props) {
    const { can } = useAuth()
    /* -------------------- state ---------------------------------- */
    const [search, setSearch] = useState("")
    const [status, setStatus] = useState<"all" | "active" | "inactive">("all")
    const [service, setService] = useState<"all" | "recurring" | "one_time">("all")
    const [team, setTeam] = useState<string>("all")

    const [clients, setClients] = useState<ClientRow[]>([])
    const [sort, setSort] = useState<{ sort: string; dir: "asc" | "desc" }>({ sort: "name", dir: "asc" })
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [page, setPage] = useState<number>(1)
    const [lastPage, setLastPage] = useState<number>(1)
    const [totalClients, setTotalClients] = useState<number>(0)

    // Bulk selection
    const [selectedIds, setSelectedIds] = useState<number[]>([])
    const allOnPageSelected = clients.length > 0 && clients.every((c) => selectedIds.includes(c.id))
    const someOnPageSelected = clients.some((c) => selectedIds.includes(c.id)) && !allOnPageSelected

    // Assign services dialog
    const [assignDialogOpen, setAssignDialogOpen] = useState(false)
    const [availableServices, setAvailableServices] = useState<Service[]>([])
    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([])
    const [assignLoading, setAssignLoading] = useState(false)

    /* -------------------- fetch ---------------------------------- */
    const debFetch = useCallback(
        debounce(async (s: string, st: string, sv: string, t: string, sort: string, dir: string, ps: number, p: number) => {
            const u = new URL(route("api.clients.index"), window.location.origin)
            u.searchParams.set("q", s)
            u.searchParams.set("status", st)
            u.searchParams.set("service_type", sv)
            u.searchParams.set("team", t)
            u.searchParams.set("sort", sort)
            u.searchParams.set("dir", dir)
            u.searchParams.set("per_page", String(ps))
            u.searchParams.set("page", String(p))

            const res = await fetch(u)
            const json = await res.json()
            setClients(json.data ?? [])
            setLastPage(json.last_page ?? 1)
            setTotalClients(json.total ?? 0)
        }, 500),
        []
    )

    useEffect(() => {
        debFetch(search, status, service, team, sort.sort, sort.dir, pageSize, page)
        return () => debFetch.cancel()
    }, [search, status, service, team, sort, pageSize, page, debFetch])

    /* -------------------- helpers -------------------------------- */
    const handleSort = (col: string) =>
        setSort((prev) => ({ sort: col, dir: prev.sort === col && prev.dir === "desc" ? "asc" : "desc" }))

    const sortIcon = (col: string) =>
        sort.sort !== col ? <ArrowUpDown className="ml-2 h-4 w-4" /> : sort.dir === "asc" ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />

    const goto = (routeName: string, id: number) => router.visit(route(routeName, id))

    const toggleSelectAll = () => {
        if (allOnPageSelected) {
            setSelectedIds((prev) => prev.filter((id) => !clients.some((c) => c.id === id)))
        } else {
            setSelectedIds((prev) => [...new Set([...prev, ...clients.map((c) => c.id)])])
        }
    }

    const toggleSelectRow = (id: number) => {
        setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
    }

    const fetchAvailableServices = async () => {
        const u = new URL(route("api.services.index"), window.location.origin)
        u.searchParams.set("per_page", "100")
        const res = await fetch(u)
        const json = await res.json()
        setAvailableServices(json.data ?? [])
    }

    const openAssignServicesDialog = () => {
        fetchAvailableServices()
        setSelectedServiceIds([])
        setAssignDialogOpen(true)
    }

    const toggleServiceSelection = (id: number) => {
        setSelectedServiceIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
    }

    const handleAssignServices = () => {
        if (selectedServiceIds.length === 0) return
        setAssignLoading(true)
        router.post(
            route("services.bulk_assign_clients"),
            { service_ids: selectedServiceIds, client_ids: selectedIds },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Services assigned to clients.")
                    setAssignDialogOpen(false)
                    setSelectedIds([])
                },
                onError: () => toast.error("Failed to assign services."),
                onFinish: () => setAssignLoading(false),
            }
        )
    }

    const serviceIcon = (t: string) =>
        t === "recurring" ? (
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 mx-auto" title="Recurring">
                <RefreshCw className="h-4 w-4" />
            </div>
        ) : (
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-600 mx-auto" title="One-time">
                <Zap className="h-4 w-4" />
            </div>
        )

    const startIndex = (page - 1) * pageSize + 1;
    const endIndex = Math.min(page * pageSize, totalClients);
    const pageRangeDisplay = totalClients > 0
        ? `${startIndex}-${endIndex}`
        : clients.length > 0 ? `1-${clients.length}` : '0';

    /* -------------------- render --------------------------------- */
    return (
        <div className="space-y-4">

            {/* Filters Card */}
            <Card>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search clients..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
                    </div>

                    <Select value={status} onValueChange={(v) => setStatus(v as any)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={service} onValueChange={(v) => setService(v as any)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Service Type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Services</SelectItem>
                            <SelectItem value="recurring">Recurring</SelectItem>
                            <SelectItem value="one_time">One-time</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={team} onValueChange={setTeam}>
                        <SelectTrigger>
                            <SelectValue placeholder="Team" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Teams</SelectItem>
                            {teams.map((t) => (
                                <SelectItem key={t.id} value={String(t.id)}>
                                    {t.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </CardContent>
            </Card>

            {/* Bulk action toolbar */}
            {selectedIds.length > 0 && can("services.edit") && (
                <div className="flex items-center gap-3 px-4 py-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-md">
                    <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                        {selectedIds.length} selected
                    </span>
                    <Button size="sm" variant="outline" onClick={openAssignServicesDialog} className="gap-1">
                        <Layers className="h-3.5 w-3.5" />
                        Assign Services
                    </Button>
                    <Button size="sm" variant="ghost" className="ml-auto text-muted-foreground" onClick={() => setSelectedIds([])}>
                        Clear selection
                    </Button>
                </div>
            )}

            {/* Table Card */}
            <Card className="p-0">
                <CardContent className="p-0">
                    {/* Page-Size + Summary Bar */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>Show:</span>
                            <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                                <SelectTrigger className="w-20 h-8">
                                    <SelectValue />
                                </SelectTrigger>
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

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-10">
                                    <Checkbox
                                        checked={allOnPageSelected}
                                        data-state={someOnPageSelected ? "indeterminate" : allOnPageSelected ? "checked" : "unchecked"}
                                        onCheckedChange={toggleSelectAll}
                                        aria-label="Select all on page"
                                    />
                                </TableHead>
                                <TableHead onClick={() => handleSort("name")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Client {sortIcon("name")}</div>
                                </TableHead>
                                <TableHead onClick={() => handleSort("status")} className="cursor-pointer hover:bg-muted/50 text-center">
                                    <div className="flex items-center justify-center">Status {sortIcon("status")}</div>
                                </TableHead>
                                <TableHead>Contact Info</TableHead>
                                <TableHead>Contact Persons</TableHead>
                                <TableHead onClick={() => handleSort("onboarding_date")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Onboarding {sortIcon("onboarding_date")}</div>
                                </TableHead>
                                <TableHead className="text-center">Service Type</TableHead>
                                <TableHead className="text-center">Actions</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {clients.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                        No clients found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                clients.map((client) => (
                                    <TableRow key={client.id} className="hover:bg-muted/50">
                                        <TableCell>
                                            <Checkbox
                                                checked={selectedIds.includes(client.id)}
                                                onCheckedChange={() => toggleSelectRow(client.id)}
                                                aria-label={`Select ${client.name}`}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center space-x-3">
                                                <div className="w-2 h-12 rounded-full" style={{ backgroundColor: client.accent_color ?? "#00F" }} />
                                                <Avatar className="h-10 w-10">
                                                    <AvatarImage src={client.logo ? "/" + client.logo : "/placeholder.svg"} alt={client.name} />
                                                    <AvatarFallback>
                                                        {client.name
                                                            .split(" ")
                                                            .map((n) => n[0])
                                                            .join("")
                                                            .slice(0, 2)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <div className="font-medium">{client.name}</div>
                                                    {client.team && <div className="text-sm text-muted-foreground">{client.team.name}</div>}
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell className="text-center">
                                            <Badge variant={client.status === "active" ? "default" : "secondary"}>
                                                {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                                            </Badge>
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-1 text-sm">
                                                <div className="flex items-center">
                                                    <Mail className="h-3 w-3 mr-2 text-muted-foreground" />
                                                    <a href={`mailto:${client.email}`} className="hover:underline">
                                                        {client.email}
                                                    </a>
                                                </div>
                                                <div className="flex items-center">
                                                    <Phone className="h-3 w-3 mr-2 text-muted-foreground" />
                                                    <a href={`tel:${client.mobile}`} className="hover:underline">
                                                        {client.mobile}
                                                    </a>
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            {client.client_contacts?.length ? (
                                                <Popover>
                                                    <PopoverTrigger asChild>
                                                        <Button variant="outline" size="sm">
                                                            <Users className="h-4 w-4 mr-2" />
                                                            {client.client_contacts.length} Contact{client.client_contacts.length === 1 ? "" : "s"}
                                                        </Button>
                                                    </PopoverTrigger>
                                                    <PopoverContent className="w-80" align="start">
                                                        <div className="space-y-4">
                                                            <h4 className="font-medium">Contact Persons</h4>
                                                            <div className="space-y-3">
                                                                {client.client_contacts.map((c) => (
                                                                    <div key={c.id} className="border rounded-lg p-3">
                                                                        <div className="font-medium text-sm">{c.name}</div>
                                                                        <div className="space-y-1 mt-2 text-xs text-muted-foreground">
                                                                            <div className="flex items-center">
                                                                                <Mail className="h-3 w-3 mr-2" />
                                                                                <a href={`mailto:${c.email}`} className="hover:underline">
                                                                                    {c.email}
                                                                                </a>
                                                                            </div>
                                                                            <div className="flex items-center">
                                                                                <Phone className="h-3 w-3 mr-2" />
                                                                                <a href={`tel:${c.mobile}`} className="hover:underline">
                                                                                    {c.mobile}
                                                                                </a>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </PopoverContent>
                                                </Popover>
                                            ) : (
                                                <span className="text-sm text-muted-foreground">—</span>
                                            )}
                                        </TableCell>

                                        <TableCell>
                                            <div className="flex items-center text-sm">
                                                <Calendar className="h-3 w-3 mr-2 text-muted-foreground" />
                                                {client.onboarding_date ? formatDate(client.onboarding_date) : "N/A"}
                                            </div>
                                        </TableCell>

                                        <TableCell className="text-center">{serviceIcon(client.service_type)}</TableCell>

                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button variant="ghost" size="sm" onClick={() => goto("clients.show", client.id)} className="h-8 w-8 p-0" hidden={!can("clients.view")}>
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="sm" onClick={() => goto("clients.edit", client.id)} className="h-8 w-8 p-0" hidden={!can("clients.edit")}>
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Assign Services Dialog */}
                    <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
                        <DialogContent className="max-w-sm">
                            <DialogHeader>
                                <DialogTitle>Assign Services</DialogTitle>
                                <DialogDescription>
                                    Assign services to <Badge variant="secondary">{selectedIds.length}</Badge> selected client(s).
                                </DialogDescription>
                            </DialogHeader>

                            <div className="py-2 space-y-2 max-h-64 overflow-y-auto">
                                {availableServices.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-4">No services available</p>
                                ) : (
                                    availableServices.map((svc) => (
                                        <label key={svc.id} className="flex items-center gap-3 px-2 py-1.5 rounded cursor-pointer hover:bg-muted/50">
                                            <Checkbox
                                                checked={selectedServiceIds.includes(svc.id)}
                                                onCheckedChange={() => toggleServiceSelection(svc.id)}
                                            />
                                            <span className="text-sm">{svc.name}</span>
                                        </label>
                                    ))
                                )}
                            </div>

                            <DialogFooter className="gap-2">
                                <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
                                <Button onClick={handleAssignServices} disabled={selectedServiceIds.length === 0 || assignLoading}>
                                    {assignLoading ? "Assigning..." : `Assign ${selectedServiceIds.length > 0 ? `(${selectedServiceIds.length})` : ""}`}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

                    {/* Pagination Controls */}
                    {lastPage > 0 && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">Page {page} of {lastPage}
                                &nbsp;|&nbsp;
                                {totalClients > 0 ? (
                                    <>
                                        Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalClients}</span> clients
                                    </>
                                ) : (
                                    `Showing ${clients.length} clients`
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => setPage(1)} disabled={page === 1} className="h-8 w-8 p-0">
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>

                                <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1} className="h-8 w-8 p-0">
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>

                                {/* Numbered buttons */}
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.min(5, lastPage) }, (_, i) => {
                                        let pageNumber: number
                                        if (lastPage <= 5) {
                                            pageNumber = i + 1
                                        } else if (page <= 3) {
                                            pageNumber = i + 1
                                        } else if (page >= lastPage - 2) {
                                            pageNumber = lastPage - 4 + i
                                        } else {
                                            pageNumber = page - 2 + i
                                        }

                                        return (
                                            <Button
                                                key={pageNumber}
                                                variant={page === pageNumber ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => setPage(pageNumber)}
                                                className="h-8 w-8 p-0"
                                            >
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
        </div>
    )
}
