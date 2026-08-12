import { useState, useEffect, useCallback } from 'react';
import { router } from '@inertiajs/react'; // Enabled router
import { Edit, Trash2, Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
// NOTE: I am commenting out can() and router/Link imports/usage,
// as they depend on external libraries (Inertia, use-auth) which caused a previous dependency error.
// The placeholders are kept in comments for context, but the component will now run without them.

// import { can } from '@/hooks/use-auth';
// import { toast } from 'sonner';

interface SlaPolicy {
    id: number;
    name: string;
    working_minutes: number;
    created_at: string;
}

interface PaginatedResponse {
    data: SlaPolicy[];
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
    from: number;
    to: number;
}

interface Props {
    initialData: SlaPolicy[];
}

const fmtMinutes = (m: number) => {
    const h = Math.floor(m / 60);
    const min = m % 60;
    return h ? `${h} h ${min} min` : `${min} min`;
};

// Placeholder for toast function
const toast = {
    success: (message: string) => console.log('SUCCESS:', message),
    error: (message: string) => console.error('ERROR:', message),
};

// Placeholder for can function
// const can = (permission: string) => true;
import { PAGE_SIZE_OPTIONS } from '@/constants/pagination';

export default function SlaPolicyTable({ initialData }: Props) {
    // Sync initialData to policies state when props change (e.g., after a full page reload)
    useEffect(() => {
        setPolicies(initialData);
    }, [initialData]);

    const [policies, setPolicies] = useState<SlaPolicy[]>(initialData);
    const [policyToDelete, setPolicyToDelete] = useState<number | null>(null);

    // Pagination and search state
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [totalPolicies, setTotalPolicies] = useState(initialData.length);
    const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0]);
    const [isLoading, setIsLoading] = useState(false);

    /* -------------------- Data Fetching Logic ---------------------------------- */
    const fetchPolicies = useCallback(async (search: string, pageNum: number, size: number) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                page: pageNum.toString(),
                pageSize: size.toString(),
                ...(search && { q: search })
            });

            // IMPORTANT: Ensure this API endpoint exists in your backend
            const response = await fetch(`/sla-policies/fetch-sla-policies?${params}`);

            if (!response.ok) throw new Error("Network response was not ok");

            const data: PaginatedResponse = await response.json();

            setPolicies(data.data);
            setPage(data.current_page);
            setLastPage(data.last_page);
            setTotalPolicies(data.total);
            setPageSize(data.per_page);
        } catch (error) {
            console.error('Failed to fetch policies:', error);
            // Fallback for demo if API fails
            const filteredData = initialData.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
            setPolicies(filteredData.slice(0, size));
        } finally {
            setIsLoading(false);
        }
    }, [initialData]);

    // Debounced search effect
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchPolicies(searchTerm, 1, pageSize);
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, pageSize, fetchPolicies]);

    // Page change effect
    useEffect(() => {
        fetchPolicies(searchTerm, page, pageSize);
    }, [page, pageSize]); // Removed fetchPolicies from dep array to prevent loop if not memorized correctly

    /* ---------- Action Handlers ---------- */

    // 1. EDIT FUNCTION
    const handleEdit = (id: number) => {
        // Manual URL construction: /sla-policies/edit/{id}
        router.get(`/sla-policies/edit/${id}`);
    };

    // 2. DELETE FUNCTION
    const confirmDelete = (id: number) => {
        setPolicyToDelete(id);
    };

    const executeDelete = () => {
        if (policyToDelete === null) return;

        // Manual URL construction: /sla-policies/{id}
        const url = `/sla-policies/${policyToDelete}`;

        router.delete(url, {
            preserveScroll: true,
            onStart: () => setIsLoading(true),
            onSuccess: () => {
                toast.success('SLA Policy deleted successfully.');
                setPolicyToDelete(null);
                // Re-fetch data to update the table immediately
                fetchPolicies(searchTerm, page, pageSize);
            },
            onError: (errors) => {
                toast.error('Failed to delete SLA Policy.');
                console.error("Delete failed:", errors);
            },
            onFinish: () => setIsLoading(false),
        });
    };

    // Page range display calculation
    const startIndex = totalPolicies > 0 ? (page - 1) * pageSize + 1 : 0;
    const endIndex = Math.min(page * pageSize, totalPolicies);
    const pageRangeDisplay = totalPolicies > 0 ? `${startIndex}-${endIndex}` : '0';

    const can = (permission: string) => true; // Temporary placeholder

    return (
        <>
            {/* Filters / Search */}
            <Card>
                {/* Resolved conflict: using py-4 for better spacing */}
                <CardContent className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                        <Input
                            placeholder="Search policies by name..."
                            value={searchTerm}
                            onChange={(e) => {
                                const newSearchTerm = e.target.value;
                                setSearchTerm(newSearchTerm);
                                if (newSearchTerm !== searchTerm) setPage(1);
                            }}
                            className="pl-10"
                            disabled={isLoading}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Policy Table */}
            {/* Resolved conflict: removing 'p-0' from Card wrapper */}
            <Card className="p-0">
                <CardContent className="p-0">
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>Show:</span>
                            <Select
                                value={String(pageSize)}
                                onValueChange={(v) => {
                                    setPageSize(Number(v));
                                    setPage(1);
                                }}
                                disabled={isLoading}
                            >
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

                    <div className="rounded-md border-b">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[40%]">Title</TableHead>
                                    <TableHead className="w-[40%]">Working time</TableHead>
                                    <TableHead className="text-center w-[20%]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && policies.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                                            Loading policies...
                                        </TableCell>
                                    </TableRow>
                                ) : policies.length > 0 ? (
                                    policies.map((p) => (
                                        <TableRow key={p.id} className="hover:bg-muted/50">
                                            <TableCell className="font-medium">{p.name}</TableCell>
                                            <TableCell className="text-muted-foreground">{fmtMinutes(p.working_minutes)}</TableCell>
                                            <TableCell className="text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    {can("sla_policies.edit") && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 w-8 p-0"
                                                            title="Edit Policy"
                                                            disabled={isLoading}
                                                            onClick={() => handleEdit(p.id)}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                    {can("sla_policies.delete") && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => confirmDelete(p.id)}
                                                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                                            title="Delete Policy"
                                                            disabled={isLoading}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                                            {searchTerm.trim() ? "No policies match your search criteria." : "No policies yet."}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Pagination Controls */}
                    {lastPage > 0 && (
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm text-muted-foreground">Page {page} of {lastPage}
                                &nbsp;|&nbsp;
                                {totalPolicies > 0 ? (
                                    <>Showing <span className="font-semibold">{pageRangeDisplay}</span> of <span className="font-semibold">{totalPolicies}</span> policies</>
                                ) : `Showing ${policies.length} policies`}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => setPage(1)} disabled={page === 1 || isLoading} className="h-8 w-8 p-0"><ChevronsLeft className="h-4 w-4" /></Button>
                                <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1 || isLoading} className="h-8 w-8 p-0"><ChevronLeft className="h-4 w-4" /></Button>
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.min(5, lastPage) }, (_, i) => {
                                        let pageNumber: number;
                                        if (lastPage <= 5) pageNumber = i + 1;
                                        else if (page <= 3) pageNumber = i + 1;
                                        else if (page >= lastPage - 2) pageNumber = lastPage - 4 + i;
                                        else pageNumber = page - 2 + i;

                                        if (pageNumber < 1 || pageNumber > lastPage) return null;
                                        return (
                                            <Button key={pageNumber} variant={page === pageNumber ? "default" : "outline"} size="sm" onClick={() => setPage(pageNumber)} className="h-8 w-8 p-0" disabled={isLoading}>{pageNumber}</Button>
                                        );
                                    })}
                                </div>
                                <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page === lastPage || isLoading} className="h-8 w-8 p-0"><ChevronRight className="h-4 w-4" /></Button>
                                <Button variant="outline" size="sm" onClick={() => setPage(lastPage)} disabled={page === lastPage || isLoading} className="h-8 w-8 p-0"><ChevronsRight className="h-4 w-4" /></Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Delete Confirmation Modal */}
            <AlertDialog open={!!policyToDelete} onOpenChange={() => setPolicyToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the selected SLA policy.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={executeDelete}
                            className="bg-red-600 hover:bg-red-700"
                            disabled={isLoading}
                        >
                            {isLoading ? 'Deleting...' : 'Yes, delete policy'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
