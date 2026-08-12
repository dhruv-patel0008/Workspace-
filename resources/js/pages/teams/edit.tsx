import { useState } from "react"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem, User } from "@/types"
import Heading from "@/components/heading"
import { Team, TeamPayload } from "@/types/workspace"
import TeamForm from "@/components/workspace/team-form"
import { showFormErrors } from "@/lib/utils"

export default function EditUserPage({ team, users, managers }: { team: Team, users: User[], managers: User[] }) {
    const [formData, setFormData] = useState<TeamPayload>({
        ...team,
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (formData.payload_status === "submitting") return;
        setFormData({ ...formData, payload_status: "submitting" });
        // save the data to the server
        router.post(route("teams.update", formData.id), formData, {
            onSuccess: () => {
                console.log("Team updated!");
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
            title: 'Edit Team',
            href: route("teams.edit", team.id),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Team" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Edit Team" description="Update team information" />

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
