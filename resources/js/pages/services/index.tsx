import { useState } from "react"
import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { BreadcrumbItem } from "@/types"
import { Head, router } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import ServiceTable from "@/components/workspace/service-table"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Service } from "@/types/workspace"
import useAuth from "@/hooks/use-auth"
import { showFormErrors } from "@/lib/utils"

export default function ServicesIndexPage() {
    const { can } = useAuth()
    const [selectedService, setSelectedService] = useState<Service | null>(null)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    const [tableReloadTrigger, setTableReloadTrigger] = useState(0)

    const onDeletePrompt = (service: Service) => {
        setSelectedService(service)
        setDeleteModalOpen(true)
    }

    const onDeleteConfirm = () => {
        if (!selectedService) return
        router.delete(route("services.destroy", selectedService.id), {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteModalOpen(false)
                setTableReloadTrigger((p) => p + 1)
            },
            onError: (errors) => showFormErrors(errors),
        })
    }

    const breadcrumbs: BreadcrumbItem[] = [
        { title: "Services", href: route("services.index") },
    ]

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Services" />
            <div className="container mx-auto px-4 py-6 space-y-4">
                <div className="flex items-center justify-between">
                    <Heading title="Services" description="Manage service offerings and assign them to clients" />
                    {can("services.create") && (
                        <Button className="mb-auto" onClick={() => router.visit(route("services.create"))}>
                            <Plus className="h-4 w-4 mr-2" />
                            Create New Service
                        </Button>
                    )}
                </div>

                <ServiceTable
                    reloadTrigger={tableReloadTrigger}
                    onNavigateToEdit={(svc) => router.visit(route("services.edit", svc.id))}
                    onNavigateToDelete={onDeletePrompt}
                />
            </div>

            <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Service</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{selectedService?.name}</strong>? This will remove it from all assigned clients.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={onDeleteConfirm} className="bg-red-600 hover:bg-red-700">
                            Delete Service
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    )
}
