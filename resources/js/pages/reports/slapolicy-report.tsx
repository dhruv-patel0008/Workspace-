import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Department, SlaPolicy } from "@/types/workspace"
import { BreadcrumbItem } from "@/types"
import { Head } from "@inertiajs/react"
import { TaskType } from "@/types/task"
import { TaskStatusKey } from "@/types/taskenums"
import SlaReportDashboard, { ReportFilter, SlaReportDashboardHandle } from "@/components/workspace/table/SlaReportDashboard"
import { User } from "@/types"
import SlaTaskDetailReportFilters from "@/components/workspace/filter/SlaTaskDetailReportFilters"
import { useRef, useState } from "react"
import { RefreshCw } from "lucide-react"

interface SlaTaskDetailReportPageProps {
    departments: Department[];
    taskTypes: TaskType[];
    slaPolicies: SlaPolicy[];
    users: User[];
    taskStatuses: TaskStatusKey[];
}

export default function SlaPolicyReportPage({
    departments = [],
    taskTypes = [],
    slaPolicies = [],
    users = [],
    taskStatuses = [],
}: SlaTaskDetailReportPageProps) {

    // Helper to generate default date range
    const getDefaultDateRangeJson = () => {
        const today = new Date();
        const formatDt = (date: Date) => {
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        };
        const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

        return JSON.stringify({
            from: formatDt(lastWeek),
            to: formatDt(today),
        });
    };

    // State
    const [reportFilter, setReportFilter] = useState<ReportFilter>({
        department_id: undefined,
        sla_policy_id: undefined,
        created_at: getDefaultDateRangeJson(),
        only_late_tasks: false,
        task_status: undefined,
        assignee_id: undefined,
        show_completed: false,
        q: undefined,
    });

    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Ref to access child component methods
    const dashboardRef = useRef<SlaReportDashboardHandle>(null);

    const handleManualRefresh = () => {
        if (dashboardRef.current) {
            dashboardRef.current.refresh();
        }
    };

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'SLA Policy Dashboard',
            href: route('slapolicylistReport.index'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="SLA Policy Dashboard" />
            <div className="container mx-auto px-4 py-6 space-y-6">

                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:justify-between gap-4">
                    <div className="shrink-0">
                        <Heading
                            title="SLA Policy Dashboard"
                            description="View aggregate metrics and detailed task performance"
                        />
                    </div>

                    {/* LAST UPDATED / REFRESH UI (Top Right) */}
                    {lastUpdated && (
                        <div className="flex items-center gap-3 bg-card border px-3 py-1.5 rounded-full shadow-sm mb-auto">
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
                </div>

                {/* Filters moved back to main content flow */}
                <div className="w-full">
                    <SlaTaskDetailReportFilters
                        taskFilter={reportFilter}
                        setTaskFilter={(newFilter) => setReportFilter((prev) => ({ ...prev, ...newFilter }))}
                        departments={departments}
                        slaPolicies={slaPolicies}
                        taskStatuses={taskStatuses}
                    />
                </div>

                {/* Dashboard receives the filter state from props */}
                <SlaReportDashboard
                    ref={dashboardRef}
                    departments={departments}
                    taskTypes={taskTypes}
                    slaPolicies={slaPolicies}
                    assignees={users.map(u => ({ id: u.id, name: u.name }))}
                    taskStatuses={taskStatuses}
                    reportFilter={reportFilter}
                    setReportFilter={setReportFilter}
                    onRefreshStateChange={setIsRefreshing}
                    onLastUpdatedChange={setLastUpdated}
                />
            </div>
        </AppLayout>
    )
}
