// src/pages/templates/edit.tsx
import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import Heading from '@/components/heading';
import { TemplateJsonForm } from '@/components/workspace/template-json-form';
import { showFormErrors } from '@/lib/utils';
import { Client } from '@/types/workspace';
import type { User } from '@/types';
import { TaskType } from '@/types/task';
import type { Template, TemplateData, RecurringData, Subtask } from '@/types/template';

interface PageProps {
    template: Template;
    clients: Client[];
    users: User[];
    taskTypes: TaskType[];
    headsAndLeads: User[];
}

export default function TemplateEdit({ template, clients, users, taskTypes, headsAndLeads }: PageProps) {
    const [status, setStatus] = useState<'idle' | 'submitting'>('idle');
    const [name, setName] = useState(template.name);
    const [isRecurring, setIsRecurring] = useState(template.is_recurring);
    const [templateData, setTemplateData] = useState<TemplateData>(template.template_data);
    const [showRecDialog, setShowRecDialog] = useState(false);

    // Correctly initialize subtasks to handle potential null values
    const [subtasks, setSubtasks] = useState<Subtask[]>(template.template_data.subtasks || []);

    const [recurringData, setRecurringData] = useState<RecurringData | null>(
        template.recurring_data
            ? {
                rrule: template.recurring_data.rrule ?? '',
                recur_until: template.recurring_data.recur_until?.slice(0, 10) ?? '',
                target_count: template.recurring_data.target_count ?? undefined,
            }
            : { rrule: '', recur_until: '', target_count: undefined }
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (status === 'submitting') return;
        setStatus('submitting');

        router.put(
            route('api.templates.update', { template: template.id }),
            {
                name,
                is_recurring: isRecurring,
                template_data: { ...templateData, subtasks },
                recurring_data: isRecurring ? recurringData : null,
            } as any,
            {
                onSuccess: () => router.visit(route('templates.index')),
                onError: (errs) => {
                    showFormErrors(errs);
                    setStatus('idle');
                },
            }
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Templates', href: route('templates.index') },
                { title: 'Edit', href: route('templates.edit', { template: template.id }) },
            ]}
        >
            <Head title="Edit Template" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <Heading title="Edit Template" description="Update JSON blobs" />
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
