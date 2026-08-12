import { useState } from "react"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem } from "@/types"
import Heading from "@/components/heading"
import { PermissionGroupConfig, Role } from "@/types/workspace"
import RoleForm from "@/components/workspace/role-form"
import { showFormErrors } from "@/lib/utils"

export default function EditRolePage({ role, userPermissions }: { role: Role, userPermissions: PermissionGroupConfig[] }) {
    const [formData, setFormData] = useState<Role>({
        ...role
    })
    const [payload_status, setPayloadStatus] = useState<"submitting" | "success" | "error" | null>(null)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (payload_status === "submitting") return;
        setPayloadStatus("submitting");
        // save the data to the server
        router.post(route("roles.update", formData.id), formData as any, {
            onSuccess: () => {
                console.log("Role updated!");
            },
            onError: (errors) => {
                showFormErrors(errors);
                setPayloadStatus("error");
            },
        });
    }

    const onBack = () => {
        router.visit(route("roles.index"))
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Roles',
            href: route("roles.index"),
        },
        {
            title: 'Edit Role',
            href: route("roles.edit", role.id),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Role" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Edit Role" description="Update role permissions" />

                <RoleForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={onBack}
                    userPermissions={userPermissions}
                />
            </div>
        </AppLayout>
    )
}
