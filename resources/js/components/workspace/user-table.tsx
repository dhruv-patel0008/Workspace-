import { useCallback, useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Search,
    Phone,
    Mail,
    Edit,
    Eye,
    UserX,
    UserCheck,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    LogIn,
    MoreHorizontal
} from "lucide-react"
import { debounce } from "lodash"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { router } from "@inertiajs/react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { showFormErrors } from "@/lib/utils"
import useAuth from "@/hooks/use-auth"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { UserDetailsModal } from "@/components/workspace/user-details-modal" // Assuming this exists
import { User } from "@/types" // Assuming User type is imported
import { PAGE_SIZE_OPTIONS } from "@/constants/pagination"

interface Department {
    id: number
    name: string
}
interface Role {
    id: number
    name: string
}
interface Props {
    departments: Department[]
    roles: Role[]
}

interface UserRow {
    id: number
    name: string
    email: string
    mobile: string | null
    employee_id: string | null
    avatar: string | null
    department?: Department | null
    designation: string | null
    manager?: { id: number; name: string } | null
    roles?: { id: number; name: string }[]
    status: "active" | "inactive"
    created_at: string
}

export default function UserTable({ departments, roles }: Props) {
    const { can } = useAuth();

    /* -------------------- state ---------------------------------- */
    const [search, setSearch] = useState("")
    const [dept, setDept] = useState<string>("all")
    const [role, setRole] = useState<string>("all")
    const [status, setStatus] = useState<"all" | "active" | "inactive">("all")
    const [selectedUser, setSelectedUser] = useState(null as UserRow | null)
    const [users, setUsers] = useState<UserRow[]>([])
    const [sort, setSort] = useState<{ sort: string; dir: "asc" | "desc" }>({ sort: "name", dir: "asc" })
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0])
    const [page, setPage] = useState<number>(1)
    const [lastPage, setLastPage] = useState<number>(1)
    const [totalUsers, setTotalUsers] = useState<number>(0) // Total count state
    const [modalOpen, setModalOpen] = useState(false)
    const [toggleTarget, setToggleTarget] = useState<UserRow | null>(null)
    const [menuOpenId, setMenuOpenId] = useState<number | undefined>(undefined);

    const onNavigateToView = (user: UserRow) => {
        setSelectedUser(user)
        setModalOpen(true)
    }
    const onLoginAs = (user: UserRow) => {
        // NOTE: Changed confirm() to a more standard check/action
        if (window.confirm(`Are you sure you want to log in as ${user.name}?`)) {
            router.post(route('users.login_as', user.id), {}, {
                preserveScroll: true,
                onError: (error) => {
                    showFormErrors(error);
                }
            })
        }
    }
    /* -------------------- fetch ---------------------------------- */
    const debFetch = useCallback(
        debounce(async (q: string, d: string, r: string, st: string, sort: string, dir: string, ps: number, p: number) => {
            const u = new URL(route("api.users.index"), window.location.origin)
            u.searchParams.set("q", q)
            u.searchParams.set("department", d)
            u.searchParams.set("role", r)
            u.searchParams.set("status", st)
            u.searchParams.set("sort", sort)
            u.searchParams.set("dir", dir)
            u.searchParams.set("per_page", String(ps))
            u.searchParams.set("page", String(p))

            const res = await fetch(u)
            const json = await res.json()
            setUsers(json.data ?? [])
            setLastPage(json.last_page ?? 1)
            setTotalUsers(json.total ?? 0) // Capture total
        }, 500),
        []
    )

    useEffect(() => {
        debFetch(search, dept, role, status, sort.sort, sort.dir, pageSize, page)
        return () => debFetch.cancel()
    }, [search, dept, role, status, sort, pageSize, page, debFetch])

    /* -------------------- helpers -------------------------------- */
    const handleSort = (col: string) =>
        setSort((prev) => ({ sort: col, dir: prev.sort === col && prev.dir === "desc" ? "asc" : "desc" }))

    const sortIcon = (col: string) =>
        sort.sort !== col ? <ArrowUpDown className="ml-2 h-4 w-4" /> : sort.dir === "asc" ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />

    const goto = (routeName: string, id: number) => router.visit(route(routeName, id))

    const onToggleStatus = (user: UserRow) => {
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setToggleTarget(null)
                setMenuOpenId(undefined)
                // Re-fetch users to update the table
                debFetch(search, dept, role, status, sort.sort, sort.dir, pageSize, page)
            },
            onError: (e: Record<string, string>) => showFormErrors(e),
        }

        if (user.status === "active") {
            router.delete(route("users.destroy", user.id), opts)
        } else {
            router.post(route("users.activate", user.id), {}, opts)
        }
    }

    const onNavigateToEdit = (userId: number) => {
        setMenuOpenId(undefined)
        goto("users.edit", userId)
    }

    const startIndex = (page - 1) * pageSize + 1;
    const endIndex = Math.min(page * pageSize, totalUsers);
    const pageRangeDisplay = totalUsers > 0
        ? `${startIndex}-${endIndex}`
        : users.length > 0 ? `1-${users.length}` : '0';

    /* -------------------- render --------------------------------- */
    return (
        <div className="space-y-4">
            {/* Filters Card */}
            <Card className="">
                <CardContent className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    <div className="relative col-span-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
                    </div>

                    <Select value={dept} onValueChange={setDept}>
                        <SelectTrigger>
                            <SelectValue placeholder="Department" />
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

                    <Select value={role} onValueChange={setRole}>
                        <SelectTrigger>
                            <SelectValue placeholder="Role" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Roles</SelectItem>
                            {roles.map((r) => (
                                <SelectItem key={r.id} value={String(r.id)}>
                                    {r.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={status} onValueChange={(v) => setStatus(v as "all" | "active" | "inactive")}>
                        <SelectTrigger>
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>
                </CardContent>
            </Card>

            {/* Table Card */}
            <Card className="p-0">
                <CardContent className="p-0">
                    {/* Page-size bar */}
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
                                <TableHead onClick={() => handleSort("name")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">User {sortIcon("name")}</div>
                                </TableHead>
                                <TableHead onClick={() => handleSort("email")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Contact Info {sortIcon("email")}</div>
                                </TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead>Designation</TableHead>
                                <TableHead>Head</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                                <TableHead onClick={() => handleSort("created_at")} className="cursor-pointer hover:bg-muted/50">
                                    <div className="flex items-center">Created On {sortIcon("created_at")}</div>
                                </TableHead>
                                <TableHead className="text-center">Actions</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {users.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                                        No users found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                users.map((user) => (
                                    <TableRow key={user.id} className="hover:bg-muted/50">
                                        <TableCell>
                                            <div className="flex items-center space-x-3">
                                                <Avatar className="h-10 w-10">
                                                    <AvatarImage src={user.avatar || "/placeholder.svg"} alt={user.name} />
                                                    <AvatarFallback>
                                                        {user.name
                                                            .split(" ")
                                                            .map((n) => n[0])
                                                            .join("")
                                                            .slice(0, 2)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <div className="font-medium">{user.name}</div>
                                                    <div className="text-sm text-muted-foreground">ID: {user.employee_id || "--"}</div>
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-1 text-sm">
                                                <div className="flex items-center">
                                                    <Mail className="h-3 w-3 mr-2 text-muted-foreground" />
                                                    <a href={`mailto:${user.email}`} className="hover:underline">
                                                        {user.email}
                                                    </a>
                                                </div>
                                                <div className="flex items-center">
                                                    <Phone className="h-3 w-3 mr-2 text-muted-foreground" />
                                                    <a href={`tel:${user.mobile}`} className="hover:underline">
                                                        {user.mobile || "--"}
                                                    </a>
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <Badge variant="outline">{user.roles?.[0]?.name ?? "--"}</Badge>
                                        </TableCell>

                                        <TableCell>{user.department?.name ?? "--"}</TableCell>

                                        <TableCell>{user.designation ?? "--"}</TableCell>

                                        <TableCell>{user.manager?.name ?? "--"}</TableCell>

                                        <TableCell className="text-center">
                                            <Badge variant={user.status === "active" ? "default" : "secondary"}>
                                                {user.status === "active" ? "Active" : "Inactive"}
                                            </Badge>
                                        </TableCell>

                                        <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>


                                        {/* Action Dropdown Cell */}
                                        <TableCell className="text-center">
                                            <DropdownMenu
                                                open={menuOpenId === user.id}
                                                onOpenChange={(open) => setMenuOpenId(open ? user.id : undefined)}
                                            >
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                    <DropdownMenuSeparator />

                                                    {/* View Action */}
                                                    {can('users.view') && (
                                                        <DropdownMenuItem
                                                            onClick={() => {
                                                                setMenuOpenId(undefined) // Close menu on click
                                                                onNavigateToView(user)
                                                            }}
                                                        >
                                                            <Eye className="h-4 w-4 mr-2" /> View
                                                        </DropdownMenuItem>
                                                    )}

                                                    {/* Edit Action */}
                                                    {can('users.edit') && (
                                                        <DropdownMenuItem
                                                            onClick={() => onNavigateToEdit(user.id)}
                                                        >
                                                            <Edit className="h-4 w-4 mr-2" /> Edit
                                                        </DropdownMenuItem>
                                                    )}

                                                    {/* Login As Action */}
                                                    <DropdownMenuItem
                                                        hidden={!can('users.is_admin')}
                                                        onClick={() => {
                                                            setMenuOpenId(undefined)
                                                            onLoginAs(user)
                                                        }}
                                                        className="text-amber-500 hover:text-amber-600 focus:text-amber-600"
                                                    >
                                                        <LogIn className="h-4 w-4 mr-2" /> Login As
                                                    </DropdownMenuItem>

                                                    {/* Activate / Deactivate Action */}
                                                    {can('users.delete') && (
                                                        <DropdownMenuItem
                                                            onSelect={(e) => {
                                                                e.preventDefault() // Prevent default close behavior
                                                                setToggleTarget(user) // Open confirmation dialog
                                                            }}
                                                            className={user.status === "active"
                                                                ? "text-red-500 hover:text-red-600 focus:text-red-600"
                                                                : "text-emerald-600 hover:text-emerald-700 focus:text-emerald-700"}
                                                        >
                                                            {user.status === "active" ? (
                                                                <><UserX className="h-4 w-4 mr-2" /> Deactivate</>
                                                            ) : (
                                                                <><UserCheck className="h-4 w-4 mr-2" /> Activate</>
                                                            )}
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
                            <div className="text-sm text-muted-foreground">Page {page} of {lastPage} |&nbsp;
                                {totalUsers > 0 ? (
                                    <>
                                        Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalUsers}</span> users
                                    </>
                                ) : (
                                    `Showing ${users.length} users`
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => setPage(1)} disabled={page === 1} className="h-8 w-8 p-0">
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>

                                <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1} className="h-8 w-8 p-0">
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
            <UserDetailsModal
                user={selectedUser as User | null} // Cast back to User type for the modal, assuming it accepts the fields from UserRow
                open={modalOpen}
                onOpenChange={setModalOpen}
            />
            {/* Activate/Deactivate confirmation */}
            <AlertDialog open={!!toggleTarget} onOpenChange={(open) => {
                if (!open) {
                    setToggleTarget(null)
                    setMenuOpenId(undefined)
                }
            }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {toggleTarget?.status === "active" ? "Deactivate User" : "Activate User"}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {toggleTarget?.status === "active"
                                ? "This user will no longer be able to log in or be selected as an assignee. Their existing tasks and history are kept."
                                : "This user will be able to log in again and can be selected as an assignee."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => toggleTarget && onToggleStatus(toggleTarget)}
                            className={toggleTarget?.status === "active" ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"}
                        >
                            {toggleTarget?.status === "active" ? "Deactivate" : "Activate"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
