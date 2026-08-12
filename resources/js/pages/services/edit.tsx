import { useState } from "react"
import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { BreadcrumbItem } from "@/types"
import { Head, router } from "@inertiajs/react"
import ServiceForm, { ServiceFormData } from "@/components/workspace/service-form"
import { TaskType } from "@/types/task"
import { Service } from "@/types/workspace"
import { showFormErrors } from "@/lib/utils"

interface Props {
    service: Service
    taskTypes: TaskType[]
}

export default function ServiceEditPage({ service, taskTypes }: Props) {
    const [formData, setFormData] = useState<ServiceFormData>({
        id: service.id,
        name: service.name,
        description: service.description ?? "",
        task_type_ids: (service.task_types ?? []).map((tt) => tt.id),
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        router.post(route("services.update", service.id), formData as any, {
            onError: (errors) => showFormErrors(errors),
        })
    }

    const breadcrumbs: BreadcrumbItem[] = [
        { title: "Services", href: route("services.index") },
        { title: `Edit: ${service.name}`, href: route("services.edit", service.id) },
    ]

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit Service: ${service.name}`} />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title={`Edit Service: ${service.name}`} description="Update service details and task type assignments" />
                <ServiceForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={() => router.visit(route("services.index"))}
                    taskTypes={taskTypes}
                    isEdit
                />
            </div>
        </AppLayout>
    )
}
