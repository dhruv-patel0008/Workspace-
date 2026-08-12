import { useState, useMemo, useEffect } from "react"
import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Team } from "@/types/workspace"
import { BreadcrumbItem } from "@/types"
import { Head, Link, router } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Edit, Eye, Plus, Search, Users, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { can } from "@/hooks/use-auth"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination"

export default function TeamsListPage({ teams }: { teams: Team[] }) {
    const [searchTerm, setSearchTerm] = useState("")
    // Pagination State
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [page, setPage] = useState<number>(1)

    // --- Derived State (Memoized Filtering and Pagination) ---

    // 1. Filter teams based on search term
    const filteredTeams = useMemo(() => {
        return teams.filter((team) => {
            const matchesSearch =
                team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (team.lead && team.lead.name.toLowerCase().includes(searchTerm.toLowerCase()))

            return matchesSearch
        })
    }, [teams, searchTerm])

    const filteredCount = filteredTeams.length
    // Calculate lastPage, ensuring it's at least 1 if there are teams
    const lastPage = Math.max(1, Math.ceil(filteredCount / pageSize))

    // 2. Adjust page number if filtered results change
    useEffect(() => {
        if (page > lastPage) {
            setPage(lastPage)
        }
        if (filteredCount > 0 && page === 0) {
            setPage(1);
        }
    }, [filteredCount, pageSize, lastPage, page])

    // 3. Slice the filtered results for the current page
    const startIndex = (page - 1) * pageSize
    const endIndex = Math.min(startIndex + pageSize, filteredCount)
    const paginatedTeams = filteredTeams.slice(startIndex, endIndex)

    // Page range display calculation
    const displayStartIndex = filteredCount > 0 ? startIndex + 1 : 0
    const displayEndIndex = endIndex
    const pageRangeDisplay = filteredCount > 0
        ? `${displayStartIndex}-${displayEndIndex}`
        : '0'

    // --- Event Handlers ---

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value)
        setPage(1) // Reset to first page on search
    }

    const handlePageSizeChange = (v: string) => {
        setPageSize(Number(v))
        setPage(1) // Reset to first page on size change
    }

    const onNavigateToEdit = (team: Team) => {
        router.visit(route('teams.edit', team.id))
    }

    const onNavigateToView = (team: Team) => {
        router.visit(route('teams.show', team.id))
    }

    // --- Static Data ---
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Teams',
            href: route('teams.index'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Teams" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <Heading title="Teams" description="Manage your teams" />
                        {can('teams.create') && (
                            <Button asChild className="mb-auto">
                                <Link href={route('teams.create')}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create New Team
                                </Link>
                            </Button>
                        )}
                    </div>

                    {/* Filters */}
                    <Card>
                        <CardContent className="flex flex-col sm:flex-row gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                    placeholder="Search teams..."
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    className="pl-10"
                                />
                            </div>
                        </CardContent>
                    </Card>


                </div>

                {/* Team Table */}
                <Card className={filteredTeams.length === 0 && searchTerm === "" ? "hidden p-0" : "p-0"}>
                    <CardContent className="p-0">
                        {/* Page Size Selector and Total Count Display (Header) */}
                        <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <span>Show:</span>
                                <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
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
                                    <TableHead className="w-[300px]">Team</TableHead>
                                    <TableHead>Team Lead</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Members</TableHead>
                                    <TableHead className="text-center">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedTeams.map((team) => ( // Use paginatedTeams
                                    <TableRow key={team.id} className="hover:bg-muted/50">
                                        <TableCell>
                                            {team.name}
                                        </TableCell>
                                        <TableCell>
                                            {team.lead ? team.lead.name : "--"}
                                        </TableCell>
                                        <TableCell>
                                            {team.description || "--"}
                                        </TableCell>
                                        <TableCell>
                                            {team.members_count || 0}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => onNavigateToView?.(team)}
                                                    className="h-8 w-8 p-0"
                                                    hidden={!can('teams.view')}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => onNavigateToEdit?.(team)}
                                                    className="h-8 w-8 p-0"
                                                    hidden={!can('teams.edit')}
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        {/* Pagination Controls */}
                        {lastPage > 0 && (
                            <div className="flex items-center justify-between p-4">
                                <div className="text-sm text-muted-foreground mr-4">Page {page} of {lastPage}
                                    &nbsp;|&nbsp;
                                    {filteredCount > 0 ? (
                                        <>
                                            Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{filteredCount}</span> teams
                                        </>
                                    ) : (
                                        `No teams match the search criteria`
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="outline" size="sm" onClick={() => setPage(1)} disabled={page === 1} className="h-8 w-8 p-0">
                                        <ChevronsLeft className="h-4 w-4" />
                                    </Button>

                                    <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1} className="h-8 w-8 p-0">
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>

                                    {/* numbered page buttons */}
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
                                                    hidden={pageNumber <= 0 || pageNumber > lastPage}
                                                >
                                                    {pageNumber}
                                                </Button>
                                            )
                                        })}
                                    </div>

                                    <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page === lastPage} className="h-8 w-8 p-0">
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

                {filteredTeams.length === 0 && searchTerm === "" && (
                    <Card>
                        <CardContent className="text-center py-12">
                            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-medium mb-2">No teams found</h3>
                            <p className="text-muted-foreground mb-4">Try adjusting your search or filter criteria</p>
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setSearchTerm("")
                                }}
                            >
                                Clear Filters
                            </Button>
                        </CardContent>
                    </Card>
                )}
                {filteredTeams.length === 0 && searchTerm !== "" && (
                    <Card>
                        <CardContent className="p-4 text-center text-muted-foreground">
                            No teams match your search criteria.
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    )
}
