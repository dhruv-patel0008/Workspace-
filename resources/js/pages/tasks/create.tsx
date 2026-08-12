import type React from "react"
import { useState } from "react"
import { TaskPayload, TaskType } from "@/types/task"
import { Client } from "@/types/workspace"
import { BreadcrumbItem, SharedData, User as UserType } from "@/types/index"
import AppLayout from "@/layouts/app-layout"
import { Head, router, usePage } from "@inertiajs/react"
import Heading from "@/components/heading"
import TaskForm from "@/components/workspace/task-form"
import { showFormErrors } from "@/lib/utils"
import { can } from "@/hooks/use-auth"

interface CreateTaskPageProps {
    clients: Client[],
    users: UserType[],
    headsAndLeads: UserType[];
    taskTypes: TaskType[],
    enforceServiceRules?: boolean,
    clientServiceMap?: Record<number, number[]>,
}

export default function CreateTaskPage({ clients, users, headsAndLeads, taskTypes, enforceServiceRules = false, clientServiceMap = {} }: CreateTaskPageProps) {
    const { auth } = usePage<SharedData>().props;

    const [payload_status, setPayloadStatus] = useState<"idle" | "submitting" | "error">("idle")
    const [formData, setFormData] = useState<TaskPayload>({
        id: -1,
        client_id: null,
        title: "",
        description: "",
        type_id: null,
        status: "assigned",
        priority: "P2",
        assignee_id: auth.user.id,
        assignee: users.find(user => user.id === auth.user.id),
        assigned_by_id: auth.user.id,
        assigned_by: headsAndLeads.find(user => user.id === auth.user.id),
        due_date: null,
        estimated_hours: null,
        is_recurring: false,
        rrule: null,
        recur_until: null,
        current_count: 0,
        target_count: null,
        depends_on_task_id: "",
        blocker_text: "",
        tags: "",
        send_client_email: false,
    })

    const handleSubmit = (e: React.FormEvent, taskPayload?: TaskPayload) => {
        const submitData = taskPayload ?? formData;
        e.preventDefault()
        if (payload_status === "submitting") return;
        setPayloadStatus("submitting");
        // save the data to the server
        router.post(route("api.tasks.store"), submitData as any, {
            onSuccess: () => {
                console.log("task created!");
            },
            onError: (errors) => {
                showFormErrors(errors);
                setPayloadStatus("error");
            },
        });
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Tasks',
            href: route('tasks.index'),
        },
        {
            title: 'Create Task',
            href: route('tasks.create'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tasks" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Create Task" description="Create a new task" />

                <TaskForm
                    clients={clients}
                    users={users}
                    headsAndLeads={headsAndLeads}
                    taskTypes={taskTypes}
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={() => router.visit(route('tasks.index'))}
                    taskGroup={can('tasks.create_group_task')}
                    enforceServiceRules={enforceServiceRules}
                    clientServiceMap={clientServiceMap}
                />
            </div>
        </AppLayout>
    )
}
