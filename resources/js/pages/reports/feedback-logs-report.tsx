import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { BreadcrumbItem } from "@/types"
import { Head } from "@inertiajs/react"
import FeedbackLogsTable from "@/components/workspace/table/feedback-logs-table"

interface FeedbackLogsReportPageProps {
    departments: string[];
}

export default function FeedbackLogsReportPage({ departments }: FeedbackLogsReportPageProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Reports',
            href: '#',
        },
        {
            title: 'Feedback Email Logs',
            href: route('feedbackLogs.index'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Feedback Email Logs" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading
                    title="Feedback Email Logs"
                    description="Clients who were sent a department feedback survey email, and when"
                />

                <FeedbackLogsTable departments={departments} />
            </div>
        </AppLayout>
    )
}
