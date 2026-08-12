import { useState } from "react"
import { Client, ClientPayload, Service, Team } from "@/types/workspace"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem, User } from "@/types"
import Heading from "@/components/heading"
import ClientForm from "@/components/workspace/client-form"
import { showFormErrors } from "@/lib/utils"

export default function EditClientPage({ client, teams, support_managers, services = [] }: { client: Client, teams: Team[], support_managers: User[], services?: Service[] }) {
    const [formData, setFormData] = useState<ClientPayload>({
        ...client,
        logoFile: null,
        logo: client.logo ? '/' + client.logo : null,
        service_ids: (client.assigned_services ?? []).map((s) => s.id),
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (formData.payload_status === "submitting") return;
        setFormData({ ...formData, payload_status: "submitting" });
        // save the client data to the server
        router.post(route("clients.update", formData.id), formData, {
            onSuccess: () => {
                console.log("Client updated!");
                router.visit(route("clients.index"));
            },
            onError: (errors) => {
                showFormErrors(errors);
                setFormData({ ...formData, payload_status: "error" });
            },
        });
    }

    const onBack = () => {
        router.visit(route("clients.index"))
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Clients',
            href: route("clients.index"),
        },
        {
            title: 'Edit Client',
            href: route("clients.edit", formData.id),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Client" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Edit Client" description="Edit client profile" />

                <ClientForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={onBack}
                    support_managers={support_managers}
                    teams={teams}
                    services={services}
                />
            </div>
        </AppLayout>
    )
}
