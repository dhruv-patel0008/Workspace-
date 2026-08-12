import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Department } from "@/types"
import { Head } from "@inertiajs/react"
import EmployeeUtilizationDashboard, { UtilizationFilter, EmployeeUtilizationDashboardHandle } from "@/components/workspace/table/employee-utilization-dashboard"
import { useRef, useState } from "react"
import { RefreshCw } from "lucide-react"
import EmployeeUtilizationFilters from "@/components/workspace/filter/employee-utilization-filters"
import IndeterminateBar from "@/components/ui/indeterminate-bar"

interface PageProps {
    departments: Department[];
}

export default function EmployeeUtilizationReportPage({
    departments = [],
}: PageProps) {

    const getDefaultDateRangeJson = () => {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const formatDt = (date: Date) => {
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        };

        return JSON.stringify({
            from: formatDt(yesterday),
            to: formatDt(yesterday),
        });
    };

    const [filter, setFilter] = useState<UtilizationFilter>({
        department_id: undefined,
        created_at: getDefaultDateRangeJson(),
    });

    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const dashboardRef = useRef<EmployeeUtilizationDashboardHandle>(null);

    const handleManualRefresh = () => {
        if (dashboardRef.current) {
            dashboardRef.current.refresh();
        }
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Employee Utilization', href: '#' }]}>
            <Head title="Employee Utilization Report" />
            <div className="container mx-auto px-4 py-6 space-y-6">

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <Heading
                        title="Employee Utilization Report"
                        description="Track shift hours, actual working duration, and idle time by department"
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

                <div className="w-full bg-card p-4 rounded-lg border shadow-sm">
                    <EmployeeUtilizationFilters
                        filter={filter}
                        setFilter={setFilter}
                        departments={departments}
                    />
                </div>

                <EmployeeUtilizationDashboard
                    ref={dashboardRef}
                    filter={filter}
                    onRefreshStateChange={setIsRefreshing}
                    onLastUpdatedChange={setLastUpdated}
                />
            </div>
        </AppLayout>
    )
}
