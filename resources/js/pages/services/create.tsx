import { useState } from "react"
import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { BreadcrumbItem } from "@/types"
import { Head, router } from "@inertiajs/react"
import ServiceForm, { ServiceFormData } from "@/components/workspace/service-form"
import { TaskType } from "@/types/task"
import { showFormErrors } from "@/lib/utils"

interface Props {
    taskTypes: TaskType[]
}

export default function ServiceCreatePage({ taskTypes }: Props) {
    const [formData, setFormData] = useState<ServiceFormData>({
        name: "",
        description: "",
        task_type_ids: [],
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        router.post(route("services.store"), formData as any, {
            onError: (errors) => showFormErrors(errors),
        })
    }

    const breadcrumbs: BreadcrumbItem[] = [
        { title: "Services", href: route("services.index") },
        { title: "Create Service", href: route("services.create") },
    ]

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create Service" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Create Service" description="Define a new service offering" />
                <ServiceForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={() => router.visit(route("services.index"))}
                    taskTypes={taskTypes}
                />
            </div>
        </AppLayout>
    )
}
