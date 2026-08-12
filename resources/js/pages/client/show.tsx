import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Edit, Mail, Phone, RefreshCw, Zap, Building, Calendar, Trash2 } from "lucide-react"
import { Client } from "@/types/workspace"
import { Head, router } from "@inertiajs/react"
import AppLayout from "@/layouts/app-layout"
import { BreadcrumbItem } from "@/types"
import Heading from "@/components/heading"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { showFormErrors } from "@/lib/utils"
import TaskTable from "@/components/workspace/task-table"
import { can } from "@/hooks/use-auth"

export default function ViewClientPage({ client }: { client: Client }) {

    const getStatusBadge = (status: string) => {
        const variants = {
            active: { variant: "default" as const, color: "bg-green-500" },
            inactive: { variant: "secondary" as const, color: "bg-gray-400" },
        }
        return variants[status as keyof typeof variants] || variants.inactive
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        })
    }

    const onEdit = (client: Client) => {
        router.visit(route("clients.edit", client.id))
    }

    const onDelete = (client: Client) => {
        if (confirm(`Are you sure you want to delete ${client.name}? This action cannot be undone.`)) {
            router.delete(route("clients.destroy", client.id), {
                preserveScroll: true,
                onSuccess: () => {
                    router.visit(route("clients.index"))
                },
                onError: (error) => {
                    showFormErrors(error);
                },
            })
        }
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Clients',
            href: route("clients.index"),
        },
        {
            title: 'View Client',
            href: route("clients.show", client.id),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Clients" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <Heading title="View Client" description="Client relationships and contact information" />
                    </div>
                    {/* Client Summary Card */}
                    <Card className="mb-6">
                        <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                                <div className="flex items-start gap-6">
                                    <div className="flex items-center gap-4">
                                        {/* <div className="w-1 h-20 rounded-full" style={{ backgroundColor: client.accent_color || '#00f' }} /> */}
                                        <Avatar className="h-20 w-20" style={{ border: `3px dashed ${client.accent_color || '#00f'}` }}>
                                            <AvatarImage src={client.logo ? '/' + client.logo : "/placeholder.svg"} alt={client.name} />
                                            <AvatarFallback className="text-xl">
                                                {client.name
                                                    .split(" ")
                                                    .map((n) => n[0])
                                                    .join("")
                                                    .slice(0, 2)}
                                            </AvatarFallback>
                                        </Avatar>
                                    </div>

                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                            <h1 className="text-3xl font-bold">{client.name}</h1>
                                            <Badge variant={getStatusBadge(client.status).variant}>
                                                <div className={`w-2 h-2 rounded-full mr-2 ${getStatusBadge(client.status).color}`} />
                                                {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                                            </Badge>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4 text-sm">
                                            <div className="flex items-center gap-2">
                                                <Mail className="h-4 w-4 text-muted-foreground" />
                                                <a href={`mailto:${client.email}`} className="hover:underline">
                                                    {client.email}
                                                </a>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Phone className="h-4 w-4 text-muted-foreground" />
                                                <a href={`tel:${client.mobile}`} className="hover:underline">
                                                    {client.mobile}
                                                </a>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                                <span>Since {formatDate(client.onboarding_date)}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {client.service_type === "recurring" ? (
                                                    <>
                                                        <RefreshCw className="h-4 w-4 text-blue-600" />
                                                        <span>Recurring Service</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Zap className="h-4 w-4 text-green-600" />
                                                        <span>One-time Service</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button onClick={() => onEdit(client)} hidden={!can('clients.edit')}>
                                        <Edit className="h-4 w-4 mr-2" />
                                        Edit Client
                                    </Button>

                                    <AlertDialog>
                                        <AlertDialogTrigger asChild hidden={!can('clients.delete')}>
                                            <Button variant="destructive">
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                Delete Client
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete Client</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Are you sure you want to delete <strong>{client.name}</strong>? This action cannot be undone.
                                                    All associated tickets, contacts, and data will be permanently removed.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => onDelete(client)} className="bg-red-600 hover:bg-red-700">
                                                    Delete Client
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Tabbed Content */}
                    <Tabs defaultValue="contacts" className="space-y-6">
                        <TabsList className="grid grid-cols-3">
                            <TabsTrigger value="contacts">Contacts</TabsTrigger>
                            <TabsTrigger value="team">Our Team</TabsTrigger>
                            <TabsTrigger value="tickets">Task History</TabsTrigger>
                        </TabsList>

                        {/* Client Contacts Tab */}
                        <TabsContent value="contacts">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {client.client_contacts.map((contact) => (
                                    <Card key={contact.id}>
                                        <CardHeader className="pb-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-12 w-12">
                                                    <AvatarFallback>
                                                        {contact.name
                                                            .split(" ")
                                                            .map((n) => n[0])
                                                            .join("")}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <CardTitle className="text-lg">{contact.name}</CardTitle>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-3">
                                            <div className="flex items-center gap-2 text-sm">
                                                <Mail className="h-4 w-4 text-muted-foreground" />
                                                <a href={`mailto:${contact.email}`} className="hover:underline">
                                                    {contact.email}
                                                </a>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm">
                                                <Phone className="h-4 w-4 text-muted-foreground" />
                                                <a href={`tel:${contact.mobile}`} className="hover:underline">
                                                    {contact.mobile}
                                                </a>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </TabsContent>

                        {/* Our Team Tab */}
                        <TabsContent value="team">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {client.team?.lead && (
                                    <Card key={client.team.lead.id}>
                                        <CardHeader className="pb-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-12 w-12">
                                                    <AvatarImage src={client.team.lead.avatar || "/placeholder.svg"} />
                                                    <AvatarFallback>
                                                        {client.team.lead.name
                                                            .split(" ")
                                                            .map((n) => n[0])
                                                            .join("")}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <CardTitle className="text-lg">{client.team.lead.name}</CardTitle>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-3">
                                            <div className="flex items-center gap-2 text-sm">
                                                <Building className="h-4 w-4 text-muted-foreground" />
                                                <span>{client.team.lead.designation || '--'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm">
                                                <Mail className="h-4 w-4 text-muted-foreground" />
                                                <a href={`mailto:${client.team.lead.email}`} className="hover:underline">
                                                    {client.team.lead.email}
                                                </a>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}

                                {client.support_person1 && (
                                    <Card key={client.support_person1.id}>
                                        <CardHeader className="pb-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-12 w-12">
                                                    <AvatarImage src={client.support_person1.avatar || "/placeholder.svg"} />
                                                    <AvatarFallback>
                                                        {client.support_person1.name
                                                            .split(" ")
                                                            .map((n) => n[0])
                                                            .join("")}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <CardTitle className="text-lg">{client.support_person1.name}</CardTitle>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-3">
                                            <div className="flex items-center gap-2 text-sm">
                                                <Building className="h-4 w-4 text-muted-foreground" />
                                                <span>{client.support_person1.designation || '--'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm">
                                                <Mail className="h-4 w-4 text-muted-foreground" />
                                                <a href={`mailto:${client.support_person1.email}`} className="hover:underline">
                                                    {client.support_person1.email}
                                                </a>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}

                                {client.support_person2 && (
                                    <Card key={client.support_person2.id}>
                                        <CardHeader className="pb-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-12 w-12">
                                                    <AvatarImage src={client.support_person2.avatar || "/placeholder.svg"} />
                                                    <AvatarFallback>
                                                        {client.support_person2.name
                                                            .split(" ")
                                                            .map((n) => n[0])
                                                            .join("")}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <CardTitle className="text-lg">{client.support_person2.name}</CardTitle>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-3">
                                            <div className="flex items-center gap-2 text-sm">
                                                <Building className="h-4 w-4 text-muted-foreground" />
                                                <span>{client.support_person2.designation || '--'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm">
                                                <Mail className="h-4 w-4 text-muted-foreground" />
                                                <a href={`mailto:${client.support_person2.email}`} className="hover:underline">
                                                    {client.support_person2.email}
                                                </a>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        </TabsContent>

                        {/* Tickets Tab */}
                        <TabsContent value="tickets" className="space-y-6">
                            <TaskTable
                                departments={[]}
                                taskTypes={[]}
                                enableFilters={false}
                                defaultFilters={{client: client.id.toString()}}
                            />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </AppLayout>

    )
}
