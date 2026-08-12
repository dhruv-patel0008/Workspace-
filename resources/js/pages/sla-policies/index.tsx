import AppLayout from "@/layouts/app-layout"
import Heading from "@/components/heading"
import { Head } from "@inertiajs/react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { Link } from "@inertiajs/react"
import { can } from "@/hooks/use-auth"
import SlaPolicyTable from "@/components/workspace/sla-policy-table"
import { BreadcrumbItem } from "@/types"

interface SlaPolicy {
    id: number;
    name: string;
    working_minutes: number;
    created_at: string;
}

interface Props {
    data: SlaPolicy[];
}

export default function SlaPolicyIndexPage({ data }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [{ title: "SLA Policies", href: route("sla_policies.index") }]

    return (
        <AppLayout breadcrumbs={breadcrumbs}>

            <Head title="SLA Policies" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex justify-between">
                    <Heading title="SLA Policies" description="Define service-level expectations" />
                    {can("sla_policies.create") && (
                        <Button asChild>
                            <Link href={route("sla_policies.create")}>
                                <Plus className="h-4 w-4 mr-2" />
                                Create New Policy
                            </Link>
                        </Button>
                    )}
                </div>

                {/* Re-usable table component */}
                <SlaPolicyTable initialData={data} />
            </div>
        </AppLayout>
    )
}
