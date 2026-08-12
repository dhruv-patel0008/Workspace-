import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, ListChecks, XCircle, BarChart } from "lucide-react";

// Helper function to format delay/remaining minutes into H:M format
const formatTimeDelta = (minutes: number): string => {
    minutes = Math.abs(minutes);
    if (minutes === 0) return '0 minutes';

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    let parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (remainingMinutes > 0) parts.push(`${remainingMinutes}m`);

    if (parts.length === 0) return 'N/A';
    return parts.join(' ');
};

interface SummaryData {
    total_tasks: number;
    total_late_tasks: number;
    percent_late: number;
    avg_delay_minutes: number;
}

interface SummaryCardsProps {
    data: SummaryData | null;
    isLoading: boolean;
}

export default function SlaReportSummaryCards({ data, isLoading }: SummaryCardsProps) {

    const { total_tasks, total_late_tasks, percent_late, avg_delay_minutes } = data || {};
    const formattedAvgDelay = avg_delay_minutes ? formatTimeDelta(avg_delay_minutes) : 'N/A';

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Total Tasks
                    </CardTitle>
                    <ListChecks className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                {(isLoading || !data) ? (
                    <CardContent>
                        <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/3 mt-1"></div>
                    </CardContent>
                ) : (
                    <CardContent>
                        <div className="text-2xl font-bold">{total_tasks}</div>
                        <p className="text-xs text-muted-foreground">Tasks matching current filters</p>
                    </CardContent>
                )}
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        SLA Late Tasks
                    </CardTitle>
                    <XCircle className="h-4 w-4 text-red-500" />
                </CardHeader>
                {(isLoading || !data) ? (
                    <CardContent>
                        <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/3 mt-1"></div>
                    </CardContent>
                ) : (
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{total_late_tasks}</div>
                        <p className="text-xs text-muted-foreground">Tasks exceeding SLA limit</p>
                    </CardContent>
                )}
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Late Percentage
                    </CardTitle>
                    <BarChart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                {(isLoading || !data) ? (
                    <CardContent>
                        <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/3 mt-1"></div>
                    </CardContent>
                ) : (
                    <CardContent>
                        <div className="text-2xl font-bold">{percent_late?.toFixed(1)}%</div>
                        <p className="text-xs text-muted-foreground">Of total tasks are late</p>
                    </CardContent>
                )}
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Avg. Delay (Late Tasks)
                    </CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                {(isLoading || !data) ? (
                    <CardContent>
                        <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/3 mt-1"></div>
                    </CardContent>
                ) : (
                    <CardContent>
                        <div className="text-2xl font-bold">{formattedAvgDelay}</div>
                        <p className="text-xs text-muted-foreground">Average time past SLA limit</p>
                    </CardContent>
                )}
            </Card>
        </div>
    );
}
