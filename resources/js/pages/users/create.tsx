import { useState } from "react"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem, User, UserPayload } from "@/types"
import Heading from "@/components/heading"
import { Department, Role } from "@/types/workspace"
import UserForm from "@/components/workspace/user-form"
import { showFormErrors } from "@/lib/utils"

export default function AddUserPage({ departments, managers, roles }: { departments: Department[], managers: User[], roles: Role[] }) {
    const [formData, setFormData] = useState<UserPayload>({
        id: Date.now(),
        name: "",
        email: "",
        email_verified_at: null,
        avatar: "",
        mobile: "",
        employee_id: "",
        designation: "",
        manager: null,
        is_department_head: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (formData.payload_status === "submitting") return;
        setFormData({ ...formData, payload_status: "submitting" });
        // save the data to the server
        router.post(route("users.store"), formData, {
            onSuccess: () => {
                console.log("User created!");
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
            title: 'Add User',
            href: route("users.create"),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Add New User" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Add New User" description="Create a new user profile" />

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
