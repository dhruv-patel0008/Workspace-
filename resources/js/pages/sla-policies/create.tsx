import { useState } from "react"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem } from "@/types"
import Heading from "@/components/heading"
import SlaPolicyForm from "@/components/workspace/sla-policy-form"
import { showFormErrors } from "@/lib/utils"

interface SlaPolicyPayload {
    id?: number
    name: string
    working_minutes: number
    payload_status?: "idle" | "submitting" | "error"
}

export default function SlaPolicyCreatePage() {
    const [formData, setFormData] = useState<SlaPolicyPayload>({
        name: "",
        working_minutes: 480, // Default 8 hours in minutes
        payload_status: "idle",
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (formData.payload_status === "submitting") return;
        setFormData({ ...formData, payload_status: "submitting" });

        router.post(route("sla_policies.store"), formData, {
            onSuccess: () => {
                console.log("SLA Policy created!");
            },
            onError: (errors) => {
                showFormErrors(errors);
                setFormData({ ...formData, payload_status: "error" });
            },
        });
    }

    const onBack = () => {
        router.visit(route("sla_policies.index"))
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'SLA Policies',
            href: route("sla_policies.index"),
        },
        {
            title: 'Create SLA Policy',
            href: route("sla_policies.create"),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create SLA Policy" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Create SLA Policy" description="Define a new service level agreement policy" />

                <SlaPolicyForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={onBack}
                    isEditing={false}
                />
            </div>
        </AppLayout>
    )
}
