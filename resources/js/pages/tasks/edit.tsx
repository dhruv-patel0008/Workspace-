import type React from "react"
import { useState } from "react"
import { TaskPayload, TaskType } from "@/types/task"
import { Client } from "@/types/workspace"
import { BreadcrumbItem, User as UserType } from "@/types/index"
import AppLayout from "@/layouts/app-layout"
import { Head, router } from "@inertiajs/react"
import Heading from "@/components/heading"
import TaskForm from "@/components/workspace/task-form"
import { showFormErrors } from "@/lib/utils"

interface CreateTaskPageProps {
    task: TaskPayload,
    clients: Client[],
    users: UserType[],
    headsAndLeads: UserType[];
    taskTypes: TaskType[],
    enforceServiceRules?: boolean,
    clientServiceMap?: Record<number, number[]>,
}

export default function EditTaskPage({ task, clients, users, headsAndLeads, taskTypes, enforceServiceRules = false, clientServiceMap = {} }: CreateTaskPageProps) {

    const [payload_status, setPayloadStatus] = useState<"idle" | "submitting" | "error">("idle")
    const [formData, setFormData] = useState<TaskPayload>({
        ...task,
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (payload_status === "submitting") return;
        setPayloadStatus("submitting");
        // save the data to the server
        router.post(route("api.tasks.update", { task: formData.id }), formData as any, {
            onSuccess: () => {
                console.log("task updated!");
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
            title: 'Edit Task',
            href: route('tasks.edit', { task: task.id }),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tasks" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Edit Task" description="Edit task details" />

                <TaskForm
                    clients={clients}
                    users={users}
                    headsAndLeads={headsAndLeads}
                    taskTypes={taskTypes}
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onBack={() => router.visit(route('tasks.index'))}
                    enforceServiceRules={enforceServiceRules}
                    clientServiceMap={clientServiceMap}
                />
            </div>
        </AppLayout>
    )
}
