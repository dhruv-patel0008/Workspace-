// resources/js/Pages/Clients/Index.tsx
import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Head } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { Link } from "@inertiajs/react"
import { can } from "@/hooks/use-auth"
import ClientTable from "@/components/workspace/client-table"
import { BreadcrumbItem } from "@/types"
import { Department } from "@/types/workspace" // not used here, but keep if needed

interface Props {
    teams: Pick<Department, "id" | "name">[] // same shape you already had
}

export default function ClientIndexPage({ teams }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: "Clients", href: route("clients.index") },
    ]

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Clients" />
            <div className="container mx-auto px-4 py-6 space-y-4">
                <div className="flex justify-between">
                    <Heading
                        title="Clients"
                        description="Manage your client relationships and contact information"
                    />
                    {can("clients.create") && (
                        <Button asChild>
                            <Link href={route("clients.create")}>
                                <Plus className="h-4 w-4 mr-2" />
                                Add New Client
                            </Link>
                        </Button>
                    )}
                </div>

                {/* Re-usable table component */}
                <ClientTable teams={teams} />
            </div>
        </AppLayout>
    )
}
