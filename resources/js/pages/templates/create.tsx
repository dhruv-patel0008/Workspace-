import { useState } from "react";
import { Head, router } from "@inertiajs/react";
import AppLayout from "@/layouts/app-layout";
import Heading from "@/components/heading";
import { TemplateJsonForm } from "@/components/workspace/template-json-form";
import { showFormErrors } from "@/lib/utils";
import type { BreadcrumbItem, User } from "@/types";
import { TaskPayload, TaskType, Subtask } from "@/types/task"; // Added Subtask import
import { Client } from "@/types/workspace";
import type { TemplateData, RecurringData } from "@/types/template";

interface Props {
    clients: Client[];
    users: User[];
    taskTypes: TaskType[];
    headsAndLeads: User[];
}

const blankTemplateData = (): TemplateData => ({
    title: '',
    description: '',
    client_id: undefined,
    assignee_id: undefined,
    type_id: undefined,
    priority: 'P2',
    estimated_hours: undefined,
    tags: '',
    send_client_email: false,
});

const blankRecurringData = (): RecurringData => ({
    rrule: 'FREQ=WEEKLY;BYDAY=MO',
    recur_until: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    target_count: undefined,
});
const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Templates',
        href: route("templates.index"),
    },
    {
        title: 'Add Template',
        href: route("templates.create"),
    },
];
export default function TemplateCreate({ clients, users, taskTypes, headsAndLeads }: Props) {
    const [status, setStatus] = useState<'idle' | 'submitting'>('idle');
    const [name, setName] = useState('');
    const [isRecurring, setIsRecurring] = useState(false);
    const [templateData, setTemplateData] = useState<TemplateData>(blankTemplateData());
    const [recurringData, setRecurringData] = useState<RecurringData>(blankRecurringData());
    const [showRecDialog, setShowRecDialog] = useState(false);
    const [subtasks, setSubtasks] = useState<Subtask[]>([]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (status === 'submitting') return;
        setStatus('submitting');
        router.post(route('api.templates.store'), {
            name,
            is_recurring: isRecurring,
            template_data: { ...templateData, subtasks },
            recurring_data: isRecurring ? recurringData : null,
        } as any, {
            onSuccess: () => router.visit(route('templates.index')),
            onError: (errs) => { showFormErrors(errs); setStatus('idle'); },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create Template" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Create Template" description="Store everything inside JSON blobs" />
                <TemplateJsonForm
                    clients={clients}
                    users={users}
                    headsAndLeads={headsAndLeads}
                    taskTypes={taskTypes}
                    name={name}
                    setName={setName}
                    isRecurring={isRecurring}
                    setIsRecurring={setIsRecurring}
                    templateData={templateData}
                    setTemplateData={setTemplateData}
                    recurringData={recurringData}
                    setRecurringData={setRecurringData}
                    subtasks={subtasks}
                    setSubtasks={setSubtasks}
                    onSubmit={handleSubmit}
                    onBack={() => router.visit(route('templates.index'))}
                    showRecDialog={showRecDialog}
                    setShowRecDialog={setShowRecDialog}
                />
            </div>
        </AppLayout>
    );
}
