import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Department } from "@/types/workspace"
import { BreadcrumbItem } from "@/types"
import { Head } from "@inertiajs/react"
import { TaskType } from "@/types/task"
import ChecklistReportTable, { ChecklistReportTableHandle } from "@/components/workspace/checklist-report-table"
import { useRef, useState } from "react"
import { RefreshCw } from "lucide-react"
import IndeterminateBar from "@/components/ui/indeterminate-bar"

interface ChecklistReportPageProps {
    departments: Department[];
    taskTypes: TaskType[];
}

export default function ChecklistReportPage({ departments, taskTypes }: ChecklistReportPageProps) {
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const tableRef = useRef<ChecklistReportTableHandle>(null);

    const handleManualRefresh = () => {
        if (tableRef.current) {
            tableRef.current.refresh();
        }
    };

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Checklist Report',
            href: route('checklist.index'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Checklist Report" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                {/* Header with Loader and Refresh Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <Heading
                        title="Checklist Report"
                        description="Daily task checklist report"
                    />

                    <div className="flex items-center gap-3">
                        {lastUpdated && (
                            <div className="flex items-center gap-3 bg-card border px-3 py-1.5 rounded-full shadow-sm">
                                <div className="text-xs text-muted-foreground flex items-center gap-1">
                                    {isRefreshing ? (
                                        <>
                                            <RefreshCw className="h-3 w-3 animate-spin" />
                                            <span>Refreshing data...</span>
                                        </>
                                    ) : (
                                        <span>Last synced: {lastUpdated.toLocaleTimeString()}</span>
                                    )}
                                </div>
                                <button
                                    onClick={handleManualRefresh}
                                    disabled={isRefreshing}
                                    className="p-1 rounded-full hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
                                    title="Sync now"
                                >
                                    <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-primary' : 'text-foreground'}`} />
                                </button>
                            </div>
                        )}
                        {!lastUpdated && (
                            <button
                                onClick={handleManualRefresh}
                                disabled={isRefreshing}
                                className="p-2 rounded-full hover:bg-muted transition-colors"
                                title="Refresh Data"
                            >
                                <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin text-primary' : 'text-foreground'}`} />
                            </button>
                        )}
                    </div>
                </div>

                <ChecklistReportTable
                    ref={tableRef}
                    departments={departments}
                    taskTypes={taskTypes}
                    enableFilters={true}
                    onRefreshStateChange={setIsRefreshing}
                    onLastUpdatedChange={setLastUpdated}
                    loadingBar={isRefreshing ? <IndeterminateBar /> : null}
                />
            </div>
        </AppLayout>
    )
}
