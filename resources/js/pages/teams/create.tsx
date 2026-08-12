import { useState } from "react"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem, User } from "@/types"
import Heading from "@/components/heading"
import { TeamPayload } from "@/types/workspace"
import TeamForm from "@/components/workspace/team-form"
import { showFormErrors } from "@/lib/utils"

export default function AddUserPage({ users, managers }: { users: User[], managers: User[] }) {
    const [formData, setFormData] = useState<TeamPayload>({
        id: Date.now(),
        name: "",
        description: null,
        lead: null,
        members: [],
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (formData.payload_status === "submitting") return;
        setFormData({ ...formData, payload_status: "submitting" });
        // save the data to the server
        router.post(route("teams.store"), formData, {
            onSuccess: () => {
                console.log("Team created!");
            },
            onError: (errors) => {
                showFormErrors(errors);
                setFormData({ ...formData, payload_status: "error" });
            },
        });
    }

    const onBack = () => {
        router.visit(route("teams.index"))
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Teams',
            href: route("teams.index"),
        },
        {
            title: 'Create Team',
            href: route("teams.create"),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create New Team" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Create New Team" description="Set up a new team" />

                <TeamForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={onBack}
                    users={users}
                    managers={managers}
                />
            </div>
        </AppLayout>
    )
}
