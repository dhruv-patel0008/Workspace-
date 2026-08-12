import { Fragment, useCallback, useEffect, useMemo, useState } from "react"
import { Department, Service, SlaPolicy } from "@/types/workspace"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
    Layers,
    FileSpreadsheet,
} from "lucide-react"
import { debounce } from "lodash"
import { exportToExcel } from "@/lib/export-utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"
import { TaskType } from "@/types/task"
import useAuth from "@/hooks/use-auth"
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination"
import { router } from "@inertiajs/react"
import { toast } from "sonner"

interface TaskTypeSort {
    sort: string
    dir: "asc" | "desc"
}

interface TaskTypeTableProps {
    departments: Department[]
    sla_policies: SlaPolicy[]
    reloadTrigger: number
    onNavigateToEdit: (taskType: TaskType) => void
    onNavigateToDelete: (taskType: TaskType) => void
}

export default function TaskTypeTable({ departments, sla_policies, reloadTrigger, onNavigateToEdit, onNavigateToDelete }: TaskTypeTableProps) {
    const { can } = useAuth()
    const [searchTerm, setSearchTerm] = useState("")
    const [taskTypes, setTaskTypes] = useState<TaskType[]>([])
    const [sort, setSort] = useState<TaskTypeSort>({ sort: "name", dir: "asc" })
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [totalPages, setTotalPages] = useState<number>(1)
    const [totalTaskTypes, setTotalTaskTypes] = useState<number>(0)
    const [departmentFilter, setDepartmentFilter] = useState<string>("all")
    const [slaPolicyFilter, setSlaPolicyFilter] = useState<string>("all")
    const [counterFilter, setCounterFilter] = useState(false)
    const [validationFilter, setValidationFilter] = useState(false)
    const [feedbackFilter, setFeedbackFilter] = useState(false)
    const [reviewFilter, setReviewFilter] = useState(false)
    const [isExporting, setIsExporting] = useState(false)

    // Bulk selection
    const [selectedIds, setSelectedIds] = useState<number[]>([])
    const allOnPageSelected = taskTypes.length > 0 && taskTypes.every((t) => selectedIds.includes(t.id))
    const someOnPageSelected = taskTypes.some((t) => selectedIds.includes(t.id)) && !allOnPageSelected

    // Assign to service dialog
    const [assignDialogOpen, setAssignDialogOpen] = useState(false)
    const [services, setServices] = useState<Service[]>([])
    const [selectedServiceId, setSelectedServiceId] = useState<string>("")
    const [assignLoading, setAssignLoading] = useState(false)

    const debouncedFetch = useCallback(
        debounce(
            async (
                search: string,
                sort: TaskTypeSort,
                perPage: number,
                page: number,
                department: string,
                slaPolicy: string,
                counter: boolean,
                validation: boolean,
                feedback: boolean,
                review: boolean
            ) => {
                const u = new URL(route("api.task-types.index"), window.location.origin)
                u.searchParams.set("q", search)
                u.searchParams.set("sort", sort.sort)
                u.searchParams.set("dir", sort.dir)
                u.searchParams.set("per_page", perPage.toString())
                u.searchParams.set("page", page.toString())
                if (department !== "all") u.searchParams.set("department", department)
                if (slaPolicy !== "all") u.searchParams.set("sla_policy_id", slaPolicy)
                if (counter) u.searchParams.set("is_counter", "true")
                if (validation) u.searchParams.set("require_qa", "true")
                if (feedback) u.searchParams.set("require_feedback", "true")
                if (review) u.searchParams.set("skipped_hod_review", "false")

                const res = await fetch(u)
                const json = await res.json()
                setTaskTypes(json.data ?? [])
                setTotalPages(json.last_page ?? 1)
                setTotalTaskTypes(json.total ?? 0)
            },
            500
        ),
        []
    )

    useEffect(() => {
        debouncedFetch(
            searchTerm,
            sort,
            pageSize,
            currentPage,
            departmentFilter,
            slaPolicyFilter,
            counterFilter,
            validationFilter,
            feedbackFilter,
            reviewFilter
        )
        return () => debouncedFetch.cancel()
    }, [
        searchTerm,
        sort,
        pageSize,
        currentPage,
        departmentFilter,
        slaPolicyFilter,
        counterFilter,
        validationFilter,
        feedbackFilter,
        reviewFilter,
        debouncedFetch,
        reloadTrigger,
    ])

    const fetchExportData = async (): Promise<TaskType[]> => {
        const u = new URL(route("api.task-types.index"), window.location.origin)
        u.searchParams.set("q", searchTerm)
        u.searchParams.set("sort", sort.sort)
        u.searchParams.set("dir", sort.dir)
        u.searchParams.set("per_page", "100000")
        u.searchParams.set("page", "1")
        if (departmentFilter !== "all") u.searchParams.set("department", departmentFilter)
        if (slaPolicyFilter !== "all") u.searchParams.set("sla_policy_id", slaPolicyFilter)
        if (counterFilter) u.searchParams.set("is_counter", "true")
        if (validationFilter) u.searchParams.set("require_qa", "true")
        if (feedbackFilter) u.searchParams.set("require_feedback", "true")
        if (reviewFilter) u.searchParams.set("skipped_hod_review", "false")

        try {
            const res = await fetch(u)
            const json = await res.json()
            return json.data ?? []
        } catch (err) {
            console.error("Error fetching export task types:", err)
            toast.error("Failed to fetch all data for export.")
            return []
        }
    }

    const handleExport = async () => {
        if (isExporting) return
        setIsExporting(true)

        try {
            const allTaskTypes = await fetchExportData()

            if (allTaskTypes.length === 0) {
                toast.warning("No data found for export.")
                return
            }

            const headers = ["Name", "Counter", "Feedback", "Validation", "SLA Policy", "Est. Hours", "Review Required"]

            const groups = new Map<string, TaskType[]>()
            allTaskTypes.forEach((ty) => {
                const label = ty.department?.name ?? "Unassigned"
                if (!groups.has(label)) groups.set(label, [])
                groups.get(label)!.push(ty)
            })

            const data: (string | number)[][] = []
            Array.from(groups.entries())
                .sort(([a], [b]) => a.localeCompare(b))
                .forEach(([label, group]) => {
                    data.push([`${label} (${group.length} task type${group.length !== 1 ? "s" : ""})`, "", "", "", "", "", ""])
                    group.forEach((ty) => {
                        data.push([
                            ty.name,
                            ty.is_counter ? "Yes" : "No",
                            ty.require_feedback ? "Yes" : "No",
                            ty.require_qa ? "Yes" : "No",
                            ty.sla_policy?.name ?? "",
                            ty.default_estimate_hours ?? "",
                            ty.skipped_hod_review ? "No" : "Yes",
                        ])
                    })
                })

            exportToExcel(data, headers, "task_types_export")
        } catch (error) {
            console.error("Export error:", error)
            toast.error("Export failed. Please try again.")
        } finally {
            setIsExporting(false)
        }
    }

    const groupedTaskTypes = useMemo(() => {
        const map = new Map<string, { key: string; label: string; taskTypes: TaskType[] }>()
        taskTypes.forEach((ty) => {
            const key = ty.department_id?.toString() ?? "unassigned"
            const label = ty.department?.name ?? "Unassigned"
            if (!map.has(key)) {
                map.set(key, { key, label, taskTypes: [] })
            }
            map.get(key)!.taskTypes.push(ty)
        })
        return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label))
    }, [taskTypes])

    const fetchServices = async () => {
        const u = new URL(route("api.services.index"), window.location.origin)
        u.searchParams.set("per_page", "100")
        const res = await fetch(u)
        const json = await res.json()
        setServices(json.data ?? [])
    }

    const openAssignDialog = () => {
        fetchServices()
        setSelectedServiceId("")
        setAssignDialogOpen(true)
    }

    const handleAssignToService = () => {
        if (!selectedServiceId) return
        setAssignLoading(true)
        router.post(
            route("services.bulk_assign_task_types"),
            { service_id: Number(selectedServiceId), task_type_ids: selectedIds },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Task types assigned to service.")
                    setAssignDialogOpen(false)
                    setSelectedIds([])
                },
                onError: () => toast.error("Failed to assign task types."),
                onFinish: () => setAssignLoading(false),
            }
        )
    }

    const toggleSelectAll = () => {
        if (allOnPageSelected) {
            setSelectedIds((prev) => prev.filter((id) => !taskTypes.some((t) => t.id === id)))
        } else {
            setSelectedIds((prev) => [...new Set([...prev, ...taskTypes.map((t) => t.id)])])
        }
    }

    const toggleSelectRow = (id: number) => {
        setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
    }

    const handleSortChange = (column: string) =>
        setSort((prev) => ({
            sort: column,
            dir: prev.sort === column && prev.dir === "desc" ? "asc" : "desc",
        }))

    const getSortIcon = (column: string) => {
        if (sort.sort !== column) return <ArrowUpDown className="ml-2 h-4 w-4" />
        return sort.dir === "asc" ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />
    }

    const renderAttributeBadges = (ty: TaskType) => {
        const badges: { label: string; className: string }[] = []
        if (ty.is_counter) {
            badges.push({ label: "Counter", className: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" })
        }
        if (ty.require_feedback) {
            badges.push({ label: "Feedback", className: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200" })
        }
        if (ty.require_qa) {
            badges.push({ label: "Validation", className: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" })
        }
        if (ty.sla_policy_id) {
            badges.push({ label: "SLA", className: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" })
        }
        if (ty.default_estimate_hours) {
            badges.push({
                label: `Est: ${ty.default_estimate_hours}m`,
                className: "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200",
            })
        }

        if (badges.length === 0) {
            return <span className="text-muted-foreground">--</span>
        }

        return (
            <div className="flex flex-wrap gap-1">
                {badges.map((b) => (
                    <Badge key={b.label} className={b.className}>{b.label}</Badge>
                ))}
            </div>
        )
    }

    const renderReviewBadge = (ty: TaskType) =>
        ty.skipped_hod_review ? (
            <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200">Review Not Required</Badge>
        ) : (
            <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Review Required</Badge>
        )

    const startIndex = (currentPage - 1) * pageSize + 1
    const endIndex = Math.min(currentPage * pageSize, totalTaskTypes)
    const pageRangeDisplay = totalTaskTypes > 0
        ? `${startIndex}-${endIndex}`
        : taskTypes.length > 0 ? `1-${taskTypes.length}` : "0"

    return (
        <>
            <Card className="mb-4">
                <CardContent className="">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                        <div className="relative col-span-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search task types..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Filter by Department" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Departments</SelectItem>
                                {departments.map((d) => (
                                    <SelectItem key={d.id} value={String(d.id)}>
                                        {d.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={slaPolicyFilter} onValueChange={setSlaPolicyFilter}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Filter by SLA Policy" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All SLA Policies</SelectItem>
                                {sla_policies.map((p) => (
                                    <SelectItem key={p.id} value={String(p.id)}>
                                        {p.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 mt-4">
                        <div className="flex items-center gap-2">
                            <Checkbox id="filter-counter" checked={counterFilter} onCheckedChange={(c) => setCounterFilter(!!c)} />
                            <label htmlFor="filter-counter" className="text-sm text-muted-foreground whitespace-nowrap cursor-pointer">Counter Task</label>
                        </div>
                        <div className="flex items-center gap-2">
                            <Checkbox id="filter-validation" checked={validationFilter} onCheckedChange={(c) => setValidationFilter(!!c)} />
                            <label htmlFor="filter-validation" className="text-sm text-muted-foreground whitespace-nowrap cursor-pointer">Validation</label>
                        </div>
                        <div className="flex items-center gap-2">
                            <Checkbox id="filter-feedback" checked={feedbackFilter} onCheckedChange={(c) => setFeedbackFilter(!!c)} />
                            <label htmlFor="filter-feedback" className="text-sm text-muted-foreground whitespace-nowrap cursor-pointer">Feedback</label>
                        </div>
                        <div className="flex items-center gap-2">
                            <Checkbox id="filter-review" checked={reviewFilter} onCheckedChange={(c) => setReviewFilter(!!c)} />
                            <label htmlFor="filter-review" className="text-sm text-muted-foreground whitespace-nowrap cursor-pointer">Review Required</label>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Bulk action toolbar */}
            {selectedIds.length > 0 && can("services.edit") && (
                <div className="flex items-center gap-3 px-4 py-2 mb-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-md">
                    <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                        {selectedIds.length} selected
                    </span>
                    <Button size="sm" variant="outline" onClick={openAssignDialog} className="gap-1">
                        <Layers className="h-3.5 w-3.5" />
                        Assign to Service
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto text-muted-foreground"
                        onClick={() => setSelectedIds([])}
                    >
                        Clear selection
                    </Button>
                </div>
            )}

            <Card className="p-0">
                <CardContent className="p-0">
                    <div className="p-4 flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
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

                        <div className="flex items-center gap-4">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleExport}
                                disabled={isExporting || totalTaskTypes === 0}
                                title={`Export all ${totalTaskTypes} task types to Excel`}
                                className="h-8"
                            >
                                <FileSpreadsheet className="h-4 w-4 mr-1" />
                                {isExporting ? "Exporting..." : "Export to Excel"}
                            </Button>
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
                                <TableHead onClick={() => handleSortChange("name")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Name {getSortIcon("name")}</div>
                                </TableHead>
                                <TableHead>Attributes</TableHead>
                                <TableHead>Review</TableHead>
                                <TableHead className="text-center">Action</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {taskTypes.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                        No task types found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                groupedTaskTypes.map((group) => (
                                    <Fragment key={group.key}>
                                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                                            <TableCell colSpan={5} className="border-t-2 border-b-0 font-medium py-3">
                                                <div className="flex items-center gap-3">
                                                    <Badge variant="outline" className="bg-background">{group.label}</Badge>
                                                    <span className="text-sm text-muted-foreground">
                                                        ({group.taskTypes.length} task type{group.taskTypes.length !== 1 ? "s" : ""})
                                                    </span>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                        {group.taskTypes.map((ty) => (
                                            <TableRow key={ty.id} className="hover:bg-muted/50">
                                                <TableCell>
                                                    <Checkbox
                                                        checked={selectedIds.includes(ty.id)}
                                                        onCheckedChange={() => toggleSelectRow(ty.id)}
                                                        aria-label={`Select ${ty.name}`}
                                                    />
                                                </TableCell>
                                                <TableCell>{ty.name}</TableCell>
                                                <TableCell>{renderAttributeBadges(ty)}</TableCell>
                                                <TableCell>{renderReviewBadge(ty)}</TableCell>
                                                <TableCell className="text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => onNavigateToEdit(ty)}
                                                            className="h-8 w-8 p-0"
                                                            hidden={!can("task_types.edit")}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => onNavigateToDelete(ty)}
                                                            className="h-8 w-8 p-0"
                                                            hidden={!can("task_types.delete")}
                                                        >
                                                            <Trash className="h-4 w-4 text-red-500" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </Fragment>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {totalPages > 0 && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages}&nbsp;|&nbsp;
                                {totalTaskTypes > 0 ? (
                                    <>Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalTaskTypes}</span> task types</>
                                ) : (
                                    `Showing ${taskTypes.length} task types`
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

            {/* Assign to Service Dialog */}
            <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Assign to Service</DialogTitle>
                        <DialogDescription>
                            Assign <Badge variant="secondary">{selectedIds.length}</Badge> selected task type(s) to a service.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-2 space-y-2">
                        <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a service..." />
                            </SelectTrigger>
                            <SelectContent>
                                {services.map((svc) => (
                                    <SelectItem key={svc.id} value={String(svc.id)}>
                                        {svc.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleAssignToService} disabled={!selectedServiceId || assignLoading}>
                            {assignLoading ? "Assigning..." : "Assign"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
