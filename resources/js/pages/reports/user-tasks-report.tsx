import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Department } from "@/types/workspace"
import { BreadcrumbItem } from "@/types"
import { Head } from "@inertiajs/react"
import { TaskType } from "@/types/task"
import UserTaskReportTable from "@/components/workspace/usertask-report-table"

interface UserTaskReportPageProps {
    departments: Department[];
    taskTypes: TaskType[];
}

export default function UserTaskReportPage({ departments, taskTypes }: UserTaskReportPageProps) {


    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'User Task Report',
            href: route('userTaskReport.index'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="User Task Report" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <Heading
                        title="User Task Report"
                        description="Daily user task report"
                    />
                </div>

                <UserTaskReportTable
                    departments={departments}
                    taskTypes={taskTypes}
                    enableFilters={true}
                />
            </div>
        </AppLayout>
    )
}
