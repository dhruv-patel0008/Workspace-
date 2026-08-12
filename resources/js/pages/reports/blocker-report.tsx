import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Department } from "@/types/workspace"
import { BreadcrumbItem, User } from "@/types"
import { Head, usePage } from "@inertiajs/react"
import { TaskType } from "@/types/task"
import { useRef, useState } from "react"
import { RefreshCw } from "lucide-react"
import IndeterminateBar from "@/components/ui/indeterminate-bar"
import BlockerReportTable, { BlockerReportTableHandle } from "@/components/workspace/table/blocker-report-table"

interface BlockerReportPageProps {
    departments: Department[];
    taskTypes: TaskType[];
}

export default function BlockerReportPage({ departments, taskTypes }: BlockerReportPageProps) {
    const { auth } = usePage().props;
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const tableRef = useRef<BlockerReportTableHandle>(null);

    const handleManualRefresh = () => {
        if (tableRef.current) {
            tableRef.current.refresh();
        }
    };

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Reports',
            href: '#',
        },
        {
            title: 'Blocker Text Report',
            href: route('blocker.index'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Blocker Text Report" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <Heading
                        title="Blocker Text Report"
                        description="View tasks blocked by specific issues or blockers"
                    />

                    <div className="flex items-center gap-3">
                        {lastUpdated && (
                            <div className="flex items-center gap-3 bg-card border px-3 py-1.5 rounded-full shadow-sm">
                                <div className="text-xs text-muted-foreground flex items-center gap-1">
                                    {isRefreshing ? (
                                        <>
                                            <RefreshCw className="h-3 w-3 animate-spin" />
                                            <span>Refreshing...</span>
                                        </>
                                    ) : (
                                        <span>Synced: {lastUpdated.toLocaleTimeString()}</span>
                                    )}
                                </div>
                                <button
                                    onClick={handleManualRefresh}
                                    disabled={isRefreshing}
                                    className="p-1 rounded-full hover:bg-muted transition-colors focus:outline-none"
                                    title="Sync now"
                                >
                                    <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-primary' : 'text-foreground'}`} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <BlockerReportTable
                    ref={tableRef}
                    departments={departments}
                    taskTypes={taskTypes}
                    onRefreshStateChange={setIsRefreshing}
                    onLastUpdatedChange={setLastUpdated}
                    loadingBar={isRefreshing ? <IndeterminateBar /> : null}
                    user={auth}
                />
            </div>
        </AppLayout>
    )
}
