import { useState } from "react"
import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Department, SlaPolicy } from "@/types/workspace"
import { BreadcrumbItem } from "@/types"
import { Head, router } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import TaskTypeTable from "@/components/workspace/task-type-table"
import { TaskTypeForm } from "@/components/workspace/task-type-form"
import { showFormErrors } from "@/lib/utils"
import { TaskType } from "@/types/task"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/components/ui/alert-dialog"

interface TaskTypesListPageProps {
    departments: Department[]
    sla_policies: SlaPolicy[]
}

export default function TaskTypesListPage({ departments, sla_policies }: TaskTypesListPageProps) {
    const blankType = {
        id: -1,
        name: '',
        department_id: null,
        is_counter: false,
        require_qa: false,
        require_feedback: false,
        created_by: -1,
        created_at: new Date().toISOString(),
    } as TaskType

    const [selectedType, setSelectedType] = useState<TaskType>({
        ...blankType
    })
    const [modalOpen, setModalOpen] = useState(false)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    const [tableReloadTrigger, setTableReloadTrigger] = useState(0)

    const onNavigateToCreate = () => {
        setSelectedType(blankType)
        setModalOpen(true)
    }

    const onEdit = (taskType: TaskType) => {
        setSelectedType(taskType)
        setModalOpen(true)
    }

    const onDeletePrompt = (taskType: TaskType) => {
        setSelectedType(taskType)
        setDeleteModalOpen(true)
    }

    const onTableReload = () => {
        setTableReloadTrigger(prev => prev + 1)
    }

    const onDeleteConfirm = () => {
        router.delete(route("task-types.destroy", selectedType.id), {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteModalOpen(false)
                onTableReload()
            },
            onError: (error) => {
                showFormErrors(error)
            },
        })
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'All Task Types',
            href: route('task-types.index'),
        },
    ]

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Task Types" />
            <div className="container mx-auto px-4 py-6 space-y-4">
                <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <Heading title="Task Types" description="Manage all task types here" />
                        <Button className="mb-auto" onClick={onNavigateToCreate}>
                            <Plus className="h-4 w-4 mr-2" />
                            Create New Task Type
                        </Button>
                    </div>
                </div>

                <TaskTypeTable
                    departments={departments}
                    sla_policies={sla_policies}
                    reloadTrigger={tableReloadTrigger}
                    onNavigateToEdit={onEdit}
                    onNavigateToDelete={onDeletePrompt}
                />
            </div>

            <TaskTypeForm
                departments={departments}
                sla_policies={sla_policies}
                formData={selectedType}
                setFormData={setSelectedType}
                isDialogOpen={modalOpen}
                setIsDialogOpen={setModalOpen}

                onSuccess={() => {
                    setModalOpen(false)
                    onTableReload()
                }}
            />

            <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Type</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{selectedType.name}</strong>? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={onDeleteConfirm} className="bg-red-600 hover:bg-red-700">
                            Delete Type
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    )
}
