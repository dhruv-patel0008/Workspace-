import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Head } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { Link } from "@inertiajs/react"
import { can } from "@/hooks/use-auth"
import UserTable from "@/components/workspace/user-table"
import { BreadcrumbItem } from "@/types"

interface Props {
    departments: { id: number; name: string }[]
    roles: { id: number; name: string }[]
}

export default function UsersIndexPage({ departments, roles }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [{ title: "Users", href: route("users.index") }]

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Users" />
            <div className="container mx-auto px-4 py-6 space-y-4">
                <div className="flex justify-between">
                    <Heading title="Users" description="Manage your user information" />
                    {can("users.create") && (
                        <Button asChild>
                            <Link href={route("users.create")}>
                                <Plus className="h-4 w-4 mr-2" />
                                Add New User
                            </Link>
                        </Button>
                    )}
                </div>

                {/* Re-usable table */}
                <UserTable departments={departments} roles={roles} />
            </div>
        </AppLayout>
    )
}
