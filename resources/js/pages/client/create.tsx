import { useState } from "react"
import { ClientPayload, Service, Team } from "@/types/workspace"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem, User } from "@/types"
import Heading from "@/components/heading"
import { accentColors } from "@/lib/accent-colors"
import ClientForm from "@/components/workspace/client-form"
import { showFormErrors } from "@/lib/utils"

const accent_colors = accentColors;

export default function AddClientPage({ teams, support_managers, services = [] }: { teams: Team[], support_managers: User[], services?: Service[] }) {
    const [formData, setFormData] = useState<ClientPayload>({
        id: Date.now(), // Temporary ID, will be replaced by backend
        name: "",
        status: "active", // Default to active
        service_type: "recurring",
        services: "",
        service_ids: [],
        email: "",
        mobile: "",
        accent_color: accent_colors[0].color,
        logo: "",
        logoFile: null,
        onboarding_date: new Date().toISOString().split("T")[0],
        client_contacts: [{ id: 1, name: "", email: "", mobile: "" }],
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (formData.payload_status === "submitting") return;
        setFormData({ ...formData, payload_status: "submitting" });
        // save the client data to the server
        router.post(route("clients.store"), formData, {
            onSuccess: () => {
                console.log("Client created!");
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
            title: 'Add Client',
            href: route("clients.create"),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Add New Client" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Add New Client" description="Create a new client profile" />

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
