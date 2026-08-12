import { useState, useEffect } from "react"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem } from "@/types"
import Heading from "@/components/heading"
import SlaPolicyForm from "@/components/workspace/sla-policy-form"
import { showFormErrors } from "@/lib/utils"

interface SlaPolicy {
    id: number
    name: string
    working_minutes: number
    created_at: string
    updated_at: string
}

interface SlaPolicyPayload {
    id?: number
    name: string
    working_minutes: number
    payload_status?: "idle" | "submitting" | "error"
}

interface Props {
    slaPolicy: SlaPolicy
}

export default function SlaPolicyEditPage({ slaPolicy }: Props) {
    console.log("Editing policy:", slaPolicy);

    const [formData, setFormData] = useState<SlaPolicyPayload>({
        name: "",
        working_minutes: 480,
        payload_status: "idle",
    })

    // Initialize form data when policy is available
    useEffect(() => {
        if (slaPolicy) {
            setFormData({
                id: slaPolicy.id,
                name: slaPolicy.name,
                working_minutes: slaPolicy.working_minutes,
                payload_status: "idle",
            })
        }
    }, [slaPolicy])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (formData.payload_status === "submitting" || !slaPolicy) return;
        setFormData({ ...formData, payload_status: "submitting" });

        router.put(route("sla_policies.update", slaPolicy.id), formData, {
            onSuccess: () => {
                console.log("SLA Policy updated!");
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

    // Show loading state if policy is not available yet
    if (!slaPolicy) {
        return (
            <AppLayout breadcrumbs={[]}>
                <Head title="Edit SLA Policy" />
                <div className="container mx-auto px-4 py-6 space-y-6">
                    <Heading title="Edit SLA Policy" description="Update service level agreement policy" />
                    <div className="text-center py-8">Loading policy...</div>
                </div>
            </AppLayout>
        )
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'SLA Policies',
            href: route("sla_policies.index"),
        },
        {
            title: 'Edit SLA Policy',
            href: route("sla_policies.edit", slaPolicy.id),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit SLA Policy" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Edit SLA Policy" description="Update service level agreement policy" />

                <SlaPolicyForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={onBack}
                    isEditing={true}
                />
            </div>
        </AppLayout>
    )
}
