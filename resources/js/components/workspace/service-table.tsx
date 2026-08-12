import { useCallback, useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    Search,
    Edit,
    Trash,
} from "lucide-react"
import { debounce } from "lodash"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Service } from "@/types/workspace"
import useAuth from "@/hooks/use-auth"
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination"

interface ServiceSort {
    sort: string
    dir: "asc" | "desc"
}

interface ServiceTableProps {
    reloadTrigger: number
    onNavigateToEdit: (service: Service) => void
    onNavigateToDelete: (service: Service) => void
}

export default function ServiceTable({ reloadTrigger, onNavigateToEdit, onNavigateToDelete }: ServiceTableProps) {
    const { can } = useAuth()
    const [searchTerm, setSearchTerm] = useState("")
    const [services, setServices] = useState<Service[]>([])
    const [sort, setSort] = useState<ServiceSort>({ sort: "name", dir: "asc" })
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [totalPages, setTotalPages] = useState<number>(1)
    const [totalServices, setTotalServices] = useState<number>(0)

    const debouncedFetch = useCallback(
        debounce(
            async (search: string, sort: ServiceSort, perPage: number, page: number) => {
                const u = new URL(route("api.services.index"), window.location.origin)
                u.searchParams.set("q", search)
                u.searchParams.set("sort", sort.sort)
                u.searchParams.set("dir", sort.dir)
                u.searchParams.set("per_page", perPage.toString())
                u.searchParams.set("page", page.toString())

                const res = await fetch(u)
                const json = await res.json()
                setServices(json.data ?? [])
                setTotalPages(json.last_page ?? 1)
                setTotalServices(json.total ?? 0)
            },
            500
        ),
        []
    )

    useEffect(() => {
        debouncedFetch(searchTerm, sort, pageSize, currentPage)
        return () => debouncedFetch.cancel()
    }, [searchTerm, sort, pageSize, currentPage, debouncedFetch, reloadTrigger])

    const handleSortChange = (column: string) =>
        setSort((prev) => ({
            sort: column,
            dir: prev.sort === column && prev.dir === "desc" ? "asc" : "desc",
        }))

    const getSortIcon = (column: string) => {
        if (sort.sort !== column) return <ArrowUpDown className="ml-2 h-4 w-4" />
        return sort.dir === "asc" ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />
    }

    const startIndex = (currentPage - 1) * pageSize + 1
    const endIndex = Math.min(currentPage * pageSize, totalServices)
    const pageRangeDisplay = totalServices > 0
        ? `${startIndex}-${endIndex}`
        : services.length > 0 ? `1-${services.length}` : "0"

    return (
        <>
            <Card className="mb-4">
                <CardContent className="">
                    <div className="relative max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search services..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </CardContent>
            </Card>

            <Card className="p-0">
                <CardContent className="p-0">
                    <div className="p-4 flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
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
                                <TableHead onClick={() => handleSortChange("name")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Name {getSortIcon("name")}</div>
                                </TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead>Task Types</TableHead>
                                <TableHead>Clients</TableHead>
                                <TableHead onClick={() => handleSortChange("created_at")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Created {getSortIcon("created_at")}</div>
                                </TableHead>
                                <TableHead className="text-center">Actions</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {services.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                        No services found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                services.map((svc) => (
                                    <TableRow key={svc.id} className="hover:bg-muted/50">
                                        <TableCell className="font-medium">{svc.name}</TableCell>
                                        <TableCell className="text-muted-foreground text-sm max-w-xs truncate">
                                            {svc.description ?? "—"}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary">{svc.task_types_count ?? 0}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{svc.clients_count ?? 0}</Badge>
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {new Date(svc.created_at).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {can("services.edit") && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => onNavigateToEdit(svc)}
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                {can("services.delete") && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => onNavigateToDelete(svc)}
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <Trash className="h-4 w-4 text-red-500" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {totalPages > 0 && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages}&nbsp;|&nbsp;
                                {totalServices > 0 ? (
                                    <>Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalServices}</span> services</>
                                ) : (
                                    `Showing ${services.length} services`
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setCurrentPage((p) => p - 1)} disabled={currentPage === 1}>
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setCurrentPage((p) => p + 1)} disabled={currentPage === totalPages}>
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>
                                    <ChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </>
    )
}
