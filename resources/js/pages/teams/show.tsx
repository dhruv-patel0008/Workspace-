import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Edit, Mail, Phone, Building, Trash2, User } from "lucide-react"
import { Team, User as TeamMember } from "@/types/workspace"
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

interface TeamWithClients extends Team {
    clients: {
        id: number;
        name: string;
        status: string;
        email: string;
    }[];
    members: TeamMember[];
    lead: TeamMember;
}

export default function ViewTeamPage({ team }: { team: TeamWithClients }) {

    const getStatusBadge = (status: string) => {
        const variants = {
            active: { variant: "default" as const, color: "bg-green-500" },
            inactive: { variant: "secondary" as const, color: "bg-gray-400" },
        }
        return variants[status as keyof typeof variants] || variants.inactive
    }

    const onEdit = (team: Team) => {
        router.visit(route("teams.edit", team.id))
    }

    const onDelete = (team: Team) => {
        if (confirm(`Are you sure you want to delete ${team.name}? This action cannot be undone.`)) {
            // router.delete(route("teams.destroy", team.id), {
            //     preserveScroll: true,
            //     onSuccess: () => {
            //         router.visit(route("teams.index"))
            //     },
            //     onError: (error) => {
            //         showFormErrors(error);
            //     },
            // })
        }
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Teams',
            href: route("teams.index"),
        },
        {
            title: 'View Team',
            href: route("teams.show", team.id),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="View Team" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <Heading title="View Team" description="Team lead and members information" />
                    </div>

                    {/* Team Summary Card */}
                    <Card className="mb-6">
                        <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                                <div className="flex items-start gap-6">

                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                            <h1 className="text-3xl font-bold">{team.name}</h1>
                                        </div>

                                        <div className="mt-5 mb-3">
                                            <b className="text-lg">Team Lead</b>
                                        </div>
                                        {team.lead ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4 text-sm">
                                                <div className="flex items-center gap-2">
                                                    <User className="h-4 w-4 text-muted-foreground" />
                                                    {team.lead.name}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                                    <a href={`mailto:${team.lead.email}`} className="hover:underline">
                                                        {team.lead.email}
                                                    </a>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                                    {team.lead.mobile ? (
                                                        <a href={`tel:${team.lead.mobile}`} className="hover:underline">
                                                            {team.lead.mobile}
                                                        </a>
                                                    ) : (
                                                        <span>--</span>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <p className="text-sm text-muted-foreground">No team lead assigned.</p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button onClick={() => onEdit(team)} hidden={!can('teams.edit')}>
                                        <Edit className="h-4 w-4 mr-2" />
                                        Edit Team
                                    </Button>

                                    <AlertDialog>
                                        <AlertDialogTrigger asChild hidden={!can('teams.delete')}>
                                            <Button variant="destructive">
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                Delete Team
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete Team</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Are you sure you want to delete <strong>{team.name}</strong>? This action cannot be undone.
                                                    All associated data will be permanently removed.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => onDelete(team)} className="bg-red-600 hover:bg-red-700">
                                                    Delete Team
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Tabbed Content */}
                    <Tabs defaultValue="members" className="space-y-6">
                        <TabsList className="grid grid-cols-3">
                            <TabsTrigger value="members">Members</TabsTrigger>
                            <TabsTrigger value="clients">Clients</TabsTrigger>
                            <TabsTrigger value="tasks">Task History</TabsTrigger>
                        </TabsList>

                        {/* Team Members Tab */}
                        <TabsContent value="members">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {team.members && team.members.length > 0 ? (
                                    team.members.map((member) => (
                                        <Card key={member.id}>
                                            <CardHeader className="pb-3">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-12 w-12">
                                                        <AvatarImage src={member.avatar || "/placeholder.svg"} />
                                                        <AvatarFallback>
                                                            {member.name
                                                                .split(" ")
                                                                .map((n) => n[0])
                                                                .join("")}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div>
                                                        <CardTitle className="text-lg">{member.name}</CardTitle>
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <CardContent className="space-y-3">
                                                <div className="flex items-center gap-2 text-sm">
                                                    <Building className="h-4 w-4 text-muted-foreground" />
                                                    <span>{member.designation || '--'}</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-sm">
                                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                                    <a href={`mailto:${member.email}`} className="hover:underline">
                                                        {member.email}
                                                    </a>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))
                                ) : (
                                    <p className="text-muted-foreground col-span-full">No additional team members found.</p>
                                )}
                            </div>
                        </TabsContent>

                        {/* Clients Tab */}
                        <TabsContent value="clients">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {team.clients && team.clients.length > 0 ? (
                                    team.clients.map((client) => (
                                        <Card key={client.id}>
                                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                                <CardTitle className="text-lg font-medium">
                                                    {client.name}
                                                </CardTitle>
                                                <Badge variant={getStatusBadge(client.status).variant}>
                                                    <div className={`w-2 h-2 rounded-full mr-2 ${getStatusBadge(client.status).color}`} />
                                                    {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                                                </Badge>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="flex items-center gap-2 text-sm">
                                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                                    <a href={`mailto:${client.email}`} className="hover:underline">
                                                        {client.email}
                                                    </a>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))
                                ) : (
                                    <p className="text-muted-foreground col-span-full">This team is not currently assigned to any clients.</p>
                                )}
                            </div>
                        </TabsContent>

                        {/* Task History Tab */}
                        <TabsContent value="tasks" className="space-y-6">
                            <TaskTable
                                departments={[]}
                                taskTypes={[]}
                                enableFilters={false}
                                defaultFilters={{ team: team.id.toString() }}
                            />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </AppLayout>

    )
}
