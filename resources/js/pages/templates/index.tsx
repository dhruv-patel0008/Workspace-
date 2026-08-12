import { Head, router } from '@inertiajs/react';
import { useState, useCallback, useEffect } from 'react';
import { debounce } from 'lodash';
import { Edit, Plus, Search, MoreHorizontal, Eye, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Trash2, Pickaxe } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useTemplates } from '@/hooks/use-templates';
import { PAGE_SIZE_OPTIONS } from '@/constants/pagination';
import { TaskType } from '@/types/task';
import { Template } from '@/types/template';

interface Props {
    taskTypes: TaskType[];
}

interface TemplateSort {
    sort: string;
    dir: "asc" | "desc";
}

export default function TemplateIndex({ taskTypes }: Props) {
    const { templates, loading } = useTemplates();
    const [searchTerm, setSearchTerm] = useState("");
    const [filteredTemplates, setFilteredTemplates] = useState<Template[]>([]);
    const [sort, setSort] = useState<TemplateSort>({
        sort: "created_at",
        dir: "desc",
    });
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(1);
    const [menuOpenId, setMenuOpenId] = useState<string>();

    // Filter and sort templates
    const processTemplates = useCallback(() => {
        let processed = [...templates];

        // Search filter
        if (searchTerm) {
            processed = processed.filter(template =>
                template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                template.template_data?.title?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Sort
        processed.sort((a, b) => {
            let aValue: any, bValue: any;

            switch (sort.sort) {
                case "name":
                    aValue = a.name;
                    bValue = b.name;
                    break;
                case "title":
                    aValue = a.template_data?.title || '';
                    bValue = b.template_data?.title || '';
                    break;
                case "recurring":
                    aValue = a.is_recurring;
                    bValue = b.is_recurring;
                    break;
                case "created_at":
                    aValue = new Date(a.created_at);
                    bValue = new Date(b.created_at);
                    break;
                default:
                    aValue = a[sort.sort as keyof Template];
                    bValue = b[sort.sort as keyof Template];
            }

            if (aValue < bValue) return sort.dir === "asc" ? -1 : 1;
            if (aValue > bValue) return sort.dir === "asc" ? 1 : -1;
            return 0;
        });

        // Pagination
        const startIndex = (currentPage - 1) * pageSize;
        const endIndex = startIndex + pageSize;
        const paginated = processed.slice(startIndex, endIndex);

        setFilteredTemplates(paginated);
        setTotalPages(Math.ceil(processed.length / pageSize));
    }, [templates, searchTerm, sort, currentPage, pageSize]);

    // Debounced search
    const debouncedProcess = useCallback(
        debounce(() => {
            processTemplates();
        }, 300),
        [processTemplates]
    );

    useEffect(() => {
        debouncedProcess();
        return debouncedProcess.cancel;
    }, [debouncedProcess]);

    const handleSortChange = (newSort: TemplateSort["sort"]) => {
        setSort((prev) => ({
            sort: newSort,
            dir: prev.sort === newSort && prev.dir === "desc" ? "asc" : "desc",
        }));
    };

    const getSortIcon = (column: TemplateSort["sort"]) => {
        if (sort.sort !== column) {
            return <ChevronLeft className="ml-2 h-4 w-4 rotate-90" />;
        }
        return sort.dir === "asc" ? <ChevronLeft className="ml-2 h-4 w-4 -rotate-90" /> : <ChevronLeft className="ml-2 h-4 w-4 rotate-90" />;
    };

    const getRecurringBadge = (isRecurring: boolean) => {
        return (
            <Badge variant={isRecurring ? "default" : "secondary"}>
                {isRecurring ? "Recurring" : "One-time"}
            </Badge>
        );
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    const onCreate = () => router.visit(route('templates.create'));
    const onView = (templateId: number) => router.visit(route('templates.show', templateId));
    const onEdit = (templateId: number) => router.visit(route('templates.edit', templateId));
    const onCreateTeamplate = (templateId: number) => router.visit(route('templates.createTaskManually', templateId));
    const onDelete = (templateId: number) => {
        if (confirm('Are you sure you want to delete this template? This action cannot be undone.')) {
            router.delete(route('api.templates.destroy', { template: templateId }));
            window.location.reload();
        }
    };
    return (
        <AppLayout breadcrumbs={[{ title: 'Templates', href: route('templates.index') }]}>
            <Head title="Templates" />

            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex justify-between">
                    <Heading title="Templates" description="Manage reusable task templates" />
                    <Button onClick={onCreate}>
                        <Plus className="h-4 w-4 mr-2" />
                        New Template
                    </Button>
                </div>

                {/* Records Table */}
                <Card className="p-0">
                    <CardContent className="p-0">
                        <div className="p-4 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <span>Show:</span>
                                <Select
                                    value={pageSize.toString()}
                                    onValueChange={(value) => {
                                        setPageSize(Number(value));
                                        setCurrentPage(1);
                                    }}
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
                            <div className="relative w-[250px]">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                    placeholder="Search templates..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>

                        {loading ? (
                            <div className="p-4 space-y-2">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead
                                            className="cursor-pointer hover:bg-muted/50"
                                            onClick={() => handleSortChange("name")}
                                        >
                                            <div className="flex items-center">
                                                Name
                                                {getSortIcon("name")}
                                            </div>
                                        </TableHead>
                                        <TableHead
                                            className="cursor-pointer hover:bg-muted/50"
                                            onClick={() => handleSortChange("title")}
                                        >
                                            <div className="flex items-center">
                                                Title
                                                {getSortIcon("title")}
                                            </div>
                                        </TableHead>
                                        <TableHead
                                            className="cursor-pointer hover:bg-muted/50"
                                            onClick={() => handleSortChange("recurring")}
                                        >
                                            <div className="flex items-center">
                                                Type
                                                {getSortIcon("recurring")}
                                            </div>
                                        </TableHead>
                                        <TableHead
                                            className="cursor-pointer hover:bg-muted/50"
                                            onClick={() => handleSortChange("created_at")}
                                        >
                                            <div className="flex items-center">
                                                Created
                                                {getSortIcon("created_at")}
                                            </div>
                                        </TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredTemplates.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={5}
                                                className="text-center py-8 text-muted-foreground"
                                            >
                                                {templates.length === 0 ? "No templates found" : "No templates match your search"}
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredTemplates.map((template) => (
                                            <TableRow key={template.id}>
                                                <TableCell>
                                                    <div className="font-medium">{template.name}</div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="max-w-xs truncate">
                                                        {template.template_data?.title || '—'}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {getRecurringBadge(template.is_recurring)}
                                                </TableCell>
                                                <TableCell>
                                                    {formatDate(template.created_at)}
                                                </TableCell>
                                                <TableCell>
                                                    <DropdownMenu
                                                        open={menuOpenId === template.id.toString()}
                                                        onOpenChange={(open) => setMenuOpenId(open ? template.id.toString() : undefined)}
                                                    >
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="sm">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem onClick={() => onView(template.id)}>
                                                                <Eye className="h-4 w-4 mr-2" /> View
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => onEdit(template.id)}>
                                                                <Edit className="h-4 w-4 mr-2" /> Edit
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => onCreateTeamplate(template.id)}>
                                                                <Pickaxe className="h-4 w-4 mr-2" /> Create Task
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => onDelete(template.id)}>
                                                                <Trash2 className="h-4 w-4 mr-2 text-red-600" /> <span className='text-red-600'> Delete</span>
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        )}

                        {/* Pagination Controls */}
                        {!loading && totalPages > 0 && (
                            <div className="flex items-center justify-between p-4">
                                <div className="text-sm text-muted-foreground">
                                    Page {currentPage} of {totalPages}
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(1)}
                                        disabled={currentPage === 1}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronsLeft className="h-4 w-4" />
                                    </Button>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>

                                    {/* Page Numbers */}
                                    <div className="flex items-center gap-1">
                                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                            let pageNumber;
                                            if (totalPages <= 5) {
                                                pageNumber = i + 1;
                                            } else if (currentPage <= 3) {
                                                pageNumber = i + 1;
                                            } else if (currentPage >= totalPages - 2) {
                                                pageNumber = totalPages - 4 + i;
                                            } else {
                                                pageNumber = currentPage - 2 + i;
                                            }

                                            return (
                                                <Button
                                                    key={pageNumber}
                                                    variant={currentPage === pageNumber ? "default" : "outline"}
                                                    size="sm"
                                                    onClick={() => setCurrentPage(pageNumber)}
                                                    className="h-8 w-8 p-0"
                                                >
                                                    {pageNumber}
                                                </Button>
                                            );
                                        })}
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(totalPages)}
                                        disabled={currentPage === totalPages}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronsRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
