import { useState } from "react"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem } from "@/types"
import Heading from "@/components/heading"
import { PermissionGroupConfig, Role } from "@/types/workspace"
import RoleForm from "@/components/workspace/role-form"
import { showFormErrors } from "@/lib/utils"

export default function AddRolePage({ userPermissions }: { userPermissions: PermissionGroupConfig[] }) {
    const [formData, setFormData] = useState<Role>({
        id: Date.now(),
        name: "",
    })
    const [payload_status, setPayloadStatus] = useState<"submitting" | "success" | "error" | null>(null)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (payload_status === "submitting") return;
        setPayloadStatus("submitting");
        // save the data to the server
        router.post(route("roles.store"), formData as any, {
            onSuccess: () => {
                console.log("Role created!");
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
            title: 'Create Role',
            href: route("roles.create"),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create New Role" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Create New Role" description="Set up a new role" />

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
