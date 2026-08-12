import { useState, useMemo, useEffect } from "react"
import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Department, DepartmentPayload } from "@/types/workspace"
import { BreadcrumbItem } from "@/types"
import { Head, router } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Edit, Plus, Search, Trash, Users, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DepartmentForm } from "@/components/workspace/department-form"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { showFormErrors } from "@/lib/utils"
import { can } from "@/hooks/use-auth"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination"

export default function DepartmentsListPage({ departments }: { departments: Department[] }) {
    const [searchTerm, setSearchTerm] = useState("")

    // Pagination State
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [page, setPage] = useState<number>(1)

    const blankDept = { id: -1, name: '', description: null } as Department
    const [selectedDepartment, setSelectedDepartment] = useState<DepartmentPayload>({
        ...blankDept
    })
    const [modalOpen, setModalOpen] = useState(false)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)

    // --- Derived State (Memoized Filtering and Pagination) ---

    // 1. Filter departments based on search term
    const filteredDepartments = useMemo(() => {
        return departments.filter((department) =>
            department.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
    }, [departments, searchTerm])

    const filteredCount = filteredDepartments.length
    // Calculate lastPage, ensuring it's at least 1 if there are departments
    const lastPage = Math.max(1, Math.ceil(filteredCount / pageSize))

    // 2. Adjust page number if filtered results change or page size changes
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
    const paginatedDepartments = filteredDepartments.slice(startIndex, endIndex)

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

    const onNavigateToCreate = () => {
        setSelectedDepartment(blankDept);
        setModalOpen(true);
    }

    const onNavigateToEdit = (department: Department) => {
        setSelectedDepartment(department);
        setModalOpen(true);
    }

    const onNavigateToDelete = (department: Department) => {
        setSelectedDepartment(department);
        setDeleteModalOpen(true);
    }

    const onDelete = (department: DepartmentPayload) => {
        if (department.users_count && department.users_count > 0) {
            alert("Cannot delete a department with assigned users.");
            setDeleteModalOpen(false);
            return;
        }

        router.delete(route("departments.destroy", department.id), {
            preserveScroll: true,
            onSuccess: () => {
                // If the last item on the page was deleted, move back one page
                if (paginatedDepartments.length === 1 && page > 1) {
                    setPage(page - 1);
                }
                setDeleteModalOpen(false);
            },
            onError: (error) => {
                showFormErrors(error);
                setDeleteModalOpen(false);
            },
        })
    }

    // --- Static Data ---
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Departments',
            href: route('departments.index'),
        },
    ];


    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Departments" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <Heading title="Departments" description="Manage your departments" />
                        {can('departments.create') && (
                            <Button className="mb-auto" onClick={onNavigateToCreate}>
                                <Plus className="h-4 w-4 mr-2" />
                                Create New Department
                            </Button>
                        )}
                    </div>

                    {/* Filters */}
                    <Card>
                        <CardContent className="flex flex-col sm:flex-row gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                    placeholder="Search departments..."
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    className="pl-10"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Records Table */}
                <Card className={filteredDepartments.length === 0 && searchTerm === "" ? "hidden p-0" : "p-0"}>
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
                                    <TableHead>Name</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Members</TableHead>
                                    <TableHead className="text-center">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedDepartments.map((department) => (
                                    <TableRow key={department.id} className="hover:bg-muted/50">
                                        <TableCell>
                                            {department.name}
                                        </TableCell>
                                        <TableCell>
                                            {department.description || "--"}
                                        </TableCell>
                                        <TableCell>
                                            {department.users_count || 0}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-4">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => onNavigateToEdit?.(department)}
                                                    className="h-8 w-8 p-0"
                                                    hidden={!can('departments.edit')}
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => onNavigateToDelete?.(department)}
                                                    className="h-8 w-8 p-0"
                                                    hidden={!can('departments.delete')}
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
                            <div className="flex items-center justify-between p-4">
                                <div className="text-sm text-muted-foreground mr-4">Page {page} of {lastPage} |&nbsp;

                                    {filteredCount > 0 ? (
                                        <>
                                            Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{filteredCount}</span> departments
                                        </>
                                    ) : (
                                        `No departments match the search criteria`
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
                        {filteredDepartments.length === 0 && searchTerm !== "" && (
                            <div className="p-4 text-center text-muted-foreground">
                                No departments match your search criteria.
                            </div>
                        )}

                    </CardContent>
                </Card>

                {filteredDepartments.length === 0 && searchTerm === "" && (
                    <Card>
                        <CardContent className="text-center py-12">
                            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-medium mb-2">No departments found</h3>
                            <p className="text-muted-foreground mb-4">You can create the first department or adjust your search criteria.</p>
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setSearchTerm("")
                                }}
                            >
                                Clear Search
                            </Button>
                        </CardContent>
                    </Card>
                )}
            </div>

            <DepartmentForm
                formData={selectedDepartment}
                setFormData={setSelectedDepartment}
                isDialogOpen={modalOpen}
                setIsDialogOpen={setModalOpen}
            />

            <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Department</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{selectedDepartment.name}</strong>? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setDeleteModalOpen(false)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDelete(selectedDepartment)} className="bg-red-600 hover:bg-red-700">
                            Delete Department
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    )
}
