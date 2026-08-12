import { useState } from "react"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem, User, UserPayload } from "@/types"
import Heading from "@/components/heading"
import { Department, Role } from "@/types/workspace"
import UserForm from "@/components/workspace/user-form"
import { showFormErrors } from "@/lib/utils"

export default function EditUserPage({ user, departments, managers, roles }: { user: User, departments: Department[], managers: User[], roles: Role[] }) {
    const [formData, setFormData] = useState<UserPayload>({
        ...user,
        role: user.roles && user.roles?.length > 0 ? user.roles[0] : undefined,
        payload_status: "idle",
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (formData.payload_status === "submitting") return;
        setFormData({ ...formData, payload_status: "submitting" });
        // save the data to the server
        router.post(route("users.update", formData.id), formData,{
            onSuccess: () => {
                console.log("User updated!");
            },
            onError: (errors) => {
                showFormErrors(errors);
                setFormData({ ...formData, payload_status: "error" });
            },
        });
    }

    const onBack = () => {
        router.visit(route("users.index"))
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Users',
            href: route("users.index"),
        },
        {
            title: 'Edit User',
            href: route("users.edit", user.id),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit User" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Edit User" description="Update user profile" />

                <UserForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={onBack}
                    departments={departments}
                    managers={managers}
                    roles={roles}
                />
            </div>
        </AppLayout>
    )
}
