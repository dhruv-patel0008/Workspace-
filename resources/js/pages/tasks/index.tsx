import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Department } from "@/types/workspace"
import { BreadcrumbItem } from "@/types"
import { Head, router } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { TaskType } from "@/types/task"
import TaskTable from "@/components/workspace/task-table"

interface TasksListPageProps {
    departments: Department[];
    taskTypes: TaskType[];
}

export default function TasksListPage({ departments, taskTypes }: TasksListPageProps) {

    const onNavigateToCreate = () => {
        router.visit(route('tasks.create'))
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'All Tasks',
            href: route('tasks.index'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tasks" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <Heading title="Tasks" description="Manage tasks across team" />
                        <Button className="mb-auto" onClick={onNavigateToCreate}>
                            <Plus className="h-4 w-4 mr-2" />
                            Create New Task
                        </Button>
                    </div>
                </div>

                <TaskTable
                    departments={departments}
                    taskTypes={taskTypes}
                    enableFilters={true}
                    showArchiveToggle={true}
                />
            </div>
        </AppLayout>
    )
}
