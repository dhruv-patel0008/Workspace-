import { useState, useMemo, useEffect } from "react"
import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Role } from "@/types/workspace"
import { BreadcrumbItem } from "@/types"
import { Head, Link, router } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Edit, Plus, Search, Trash, Users, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { showFormErrors } from "@/lib/utils"
import { can } from "@/hooks/use-auth"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination"

export default function RolesListPage({ roles }: { roles: Role[] }) {
    const [searchTerm, setSearchTerm] = useState("")
    const [selectedRole, setSelectedRole] = useState<Role | null>(null)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    // Pagination State
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [page, setPage] = useState<number>(1)

    // --- Derived State (Memoized Filtering and Pagination) ---

    // 1. Filter roles based on search term
    const filteredRoles = useMemo(() => {
        return roles.filter((role) =>
            role.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
    }, [roles, searchTerm])

    const filteredCount = filteredRoles.length
    // Calculate lastPage, ensuring it's at least 1 if there are roles
    const lastPage = Math.max(1, Math.ceil(filteredCount / pageSize))

    // 2. Adjust page number if filtered results change
    useEffect(() => {
        if (page > lastPage) {
            setPage(lastPage)
        }
        // If results exist but the page state is 0/invalid, reset to 1
        if (filteredCount > 0 && page === 0) {
            setPage(1);
        }
    }, [filteredCount, pageSize, lastPage, page])

    // 3. Slice the filtered results for the current page
    const startIndex = (page - 1) * pageSize
    const endIndex = Math.min(startIndex + pageSize, filteredCount)
    const paginatedRoles = filteredRoles.slice(startIndex, endIndex)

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

    const onNavigateToEdit = (role: Role) => {
        router.visit(route('roles.edit', role.id))
    }

    const onNavigateToDelete = (role: Role) => {
        setSelectedRole(role);
        setDeleteModalOpen(true);
    }

    const onDelete = (role: Role | null) => {
        if (!role) return;
        if (role.users_count && role.users_count > 0) {
            // NOTE: Using a simple JS alert() here, consider replacing with a custom shadcn toast or dialog if possible.
            alert("Cannot delete role assigned to users.");
            return;
        }
        setSelectedRole(null);
        router.delete(route("roles.destroy", role.id), {
            preserveScroll: true,
            onSuccess: () => {
                // If the last item on the page was deleted, move back one page
                if (paginatedRoles.length === 1 && page > 1) {
                    setPage(page - 1);
                }
            },
            onError: (error) => {
                showFormErrors(error);
            },
        })
    }

    // --- Static Data ---
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Roles',
            href: route('roles.index'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Roles" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <Heading title="Roles" description="Manage user roles and permission" />
                        {can('roles.create') && (
                            <Button asChild className="mb-auto">
                                <Link href={route('roles.create')}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create New Role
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
                                    placeholder="Search roles..."
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    className="pl-10"
                                />
                            </div>
                        </CardContent>
                    </Card>


                </div>

                {/* Role Table */}
                <Card className={filteredRoles.length === 0 && searchTerm === "" ? "hidden p-0"  : "p-0"}>
                    <CardContent className="p-0">
                        {/* Page Size Selector and Total Count Display */}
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
                                    <TableHead>Role</TableHead>
                                    <TableHead>Users</TableHead>
                                    <TableHead className="text-center">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedRoles.map((role) => ( // Use paginatedRoles
                                    <TableRow key={role.id} className="hover:bg-muted/50">
                                        <TableCell>
                                            {role.name}
                                        </TableCell>
                                        <TableCell>
                                            {role.users_count || 0}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => onNavigateToEdit?.(role)}
                                                    className="h-8 w-8 p-0"
                                                    hidden={!can('roles.edit')}
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => onNavigateToDelete?.(role)}
                                                    className="h-8 w-8 p-0"
                                                    hidden={!can('roles.delete')}
                                                >
                                                    <Trash className="h-4 w-4 text-red-500" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        {/* Pagination Controls */}
                        {lastPage > 0 && (
                            <div className="flex justify-between items-center p-4">
                                <div className="text-sm text-muted-foreground mr-4">Page {page} of {lastPage}
                                    &nbsp;|&nbsp;
                                    {filteredCount > 0 ? (
                                        <>
                                            Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{filteredCount}</span> roles
                                        </>
                                    ) : (
                                        `No roles match the search criteria`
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
                                                    // Hide page buttons that don't exist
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
                        {filteredRoles.length === 0 && searchTerm !== "" && (
                            <div className="p-4 text-center text-muted-foreground">
                                No roles match your search criteria.
                            </div>
                        )}


                    </CardContent>
                </Card>

                {filteredRoles.length === 0 && searchTerm === "" && (
                    <Card>
                        <CardContent className="text-center py-12">
                            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-medium mb-2">No roles found</h3>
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
            </div>

            <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Role</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{selectedRole?.name}</strong>? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setDeleteModalOpen(false)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => {
                            setDeleteModalOpen(false); // Close modal before calling onDelete
                            onDelete(selectedRole);
                        }} className="bg-red-600 hover:bg-red-700">
                            Delete Role
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout >
    )
}
