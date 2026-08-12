import AppleActivityCard from '@/components/kokonutui/apple-activity-card';
import { Card, CardContent } from '@/components/ui/card';
import { ChartPieDonutText } from '@/components/ui/chart-pie-donut';
import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { can } from '@/hooks/use-auth';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

type TaskActivityStat = {
    label: string;
    total: number;
    completed: number;
};

type DepartmentCompletionStat = {
    name: string;
    value: number;
};

export default function Dashboard({
    taskActivity = [],
    departmentCompletions = [],
}: {
    taskActivity?: TaskActivityStat[];
    departmentCompletions?: DepartmentCompletionStat[];
}) {
    const canViewCharts = can('dashboard.view_charts');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="container mx-auto px-4 py-6 space-y-6 flex h-full flex-1 flex-col rounded-xl overflow-x-auto">
                {canViewCharts ? (
                    <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                        <Card className="col-span-2">
                            <CardContent>
                                <AppleActivityCard title='Task Activity' data={taskActivity} />
                            </CardContent>
                        </Card>
                        <div className="">
                            <ChartPieDonutText data={departmentCompletions} />
                        </div>
                    </div>
                ) : (
                    <>
                    </>
                )}
                <div className="grid auto-rows-min gap-4 lg:grid-cols-3">
                    <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                    </div>
                    <div className="relative overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                    </div>
                    <div className="relative overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
