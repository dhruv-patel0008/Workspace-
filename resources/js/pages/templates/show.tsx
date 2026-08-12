import { Head, router } from '@inertiajs/react';
import { Edit, Plus, Calendar, User, Clock, Tag, Mail, Repeat, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Template } from '@/types/template';
import { TaskType } from '@/types/task';
import { priorityColors, TASK_PRIORITIES } from '@/types/taskenums';
import { Subtask } from '@/types/task';

interface Props {
    template: Template;
    taskTypes: TaskType[];
}

export default function TemplateView({ template, taskTypes }: Props) {
    const templateData = template.template_data;
    const recurringData = template.recurring_data;
    const subtasks = templateData.subtasks || [];

    const getPriorityBadge = (priority: string) => {
        const colors = priorityColors;
        return <Badge className={colors[priority as keyof typeof colors]}>{TASK_PRIORITIES[priority as keyof typeof TASK_PRIORITIES]}</Badge>;
    };

    const getTaskTypeName = (typeId: number) => {
        return taskTypes.find(t => t.id === typeId)?.name || 'Unknown Type';
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const humanPreview = (rrule: string): string => {
        if (!rrule) return 'Not configured';
        const params = Object.fromEntries(rrule.split(';').map((p) => p.split('=') as [string, string]));
        const freq = params.FREQ ?? 'WEEKLY';
        const interval = Number(params.INTERVAL) || 1;
        const byDay = params.BYDAY?.split(',') ?? [];
        const byMonthDay = params.BYMONTHDAY;
        const count = params.COUNT;
        const until = params.UNTIL;
        let text = '';
        if (interval === 1) {
            switch (freq) {
                case 'DAILY': text = 'Every day'; break;
                case 'WEEKLY':
                    text = byDay.length
                        ? `Every week on ${byDay.map((d) => ({ MO: 'Mon', TU: 'Tue', WE: 'Wed', TH: 'Thu', FR: 'Fri', SA: 'Sat', SU: 'Sun' }[d] ?? d)).join(', ')}`
                        : 'Every week';
                    break;
                case 'MONTHLY':
                    text = byMonthDay ? `Every month on the ${byMonthDay}${getOrdinal(Number(byMonthDay))}` : 'Every month';
                    break;
                case 'YEARLY': text = 'Every year'; break;
                default: text = `Every ${freq.toLowerCase()}`;
            }
        } else {
            text = `Every ${interval} ${freq.toLowerCase()}s`;
            if (freq === 'WEEKLY' && byDay.length) text += ` on ${byDay.map((d) => ({ MO: 'Mon', TU: 'Tue', WE: 'Wed', TH: 'Thu', FR: 'Fri', SA: 'Sat', SU: 'Sun' }[d] ?? d)).join(', ')}`;
        }
        if (count) text += `, ${count} times`;
        if (until) {
            const d = new Date(until.slice(0, 4) + '-' + until.slice(4, 6) + '-' + until.slice(6, 8));
            text += `, until ${d.toLocaleDateString()}`;
        }
        return text;
    };

    const getOrdinal = (n: number) => {
        const j = n % 10, k = n % 100;
        if (j === 1 && k !== 11) return 'st';
        if (j === 2 && k !== 12) return 'nd';
        if (j === 3 && k !== 13) return 'rd';
        return 'th';
    };

    const onEdit = () => router.visit(route('templates.edit', template.id));
    const onDelete = () => {
        if (confirm('Are you sure you want to delete this template? This action cannot be undone.')) {
            router.delete(route('api.templates.destroy', template.id));
        }
    };
    const onUseTemplate = () => {
        // Implement template usage logic here
        router.post(route('templates.use', template.id));
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'Templates', href: route('templates.index') },
            { title: template.name, href: route('templates.show', template.id) }
        ]}>
            <Head title={`Template: ${template.name}`} />

            <div className="container mx-auto px-4 py-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <Heading title={template.name} description="Template details and configuration" />
                        <div className="flex items-center gap-4 mt-2">
                            <Badge variant={template.is_recurring ? "default" : "secondary"}>
                                {template.is_recurring ? (
                                    <Repeat className="h-3 w-3 mr-1" />
                                ) : null}
                                {template.is_recurring ? 'Recurring' : 'One-time'}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                                Created {formatDate(template.created_at)}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* <Button onClick={onUseTemplate} variant="outline">
                            <Plus className="h-4 w-4 mr-2" />
                            Use Template
                        </Button> */}
                        <Button onClick={onEdit}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                        </Button>
                        <Button onClick={onDelete} variant="destructive">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                        </Button>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Basic Information */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Template Details</CardTitle>
                                <CardDescription>Basic information stored in this template</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-2">
                                    <h3 className="font-semibold">Task Title</h3>
                                    <p className="text-lg">{templateData.title || '—'}</p>
                                </div>

                                {templateData.description && (
                                    <div className="space-y-2">
                                        <h3 className="font-semibold">Description</h3>
                                        <p className="text-muted-foreground whitespace-pre-wrap">{templateData.description}</p>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <h3 className="font-semibold flex items-center gap-2">
                                            <User className="h-4 w-4" />
                                            Task Type
                                        </h3>
                                        <p>{templateData.type_id ? getTaskTypeName(templateData.type_id) : '—'}</p>
                                    </div>

                                    <div className="space-y-2">
                                        <h3 className="font-semibold">Priority</h3>
                                        <div>
                                            {templateData.priority ? getPriorityBadge(templateData.priority) : '—'}
                                        </div>
                                    </div>
                                </div>

                                {templateData.tags && (
                                    <div className="space-y-2">
                                        <h3 className="font-semibold flex items-center gap-2">
                                            <Tag className="h-4 w-4" />
                                            Tags
                                        </h3>
                                        <div className="flex flex-wrap gap-1">
                                            {templateData.tags.split(',').map((tag, index) => (
                                                <Badge key={index} variant="secondary">
                                                    {tag.trim()}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Subtasks */}
                        {subtasks.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Subtasks ({subtasks.length})</CardTitle>
                                    <CardDescription>Configured subtasks for this template</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {subtasks.map((subtask: Subtask, index: number) => (
                                            <div key={subtask.id} className="border rounded-lg p-4 space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-sm font-medium text-muted-foreground">#{index + 1}</span>
                                                        <h4 className="font-semibold">{subtask.title}</h4>
                                                    </div>
                                                    {subtask.subtask_type_id && (
                                                        <Badge variant="outline">
                                                            {getTaskTypeName(subtask.subtask_type_id)}
                                                        </Badge>
                                                    )}
                                                </div>

                                                {subtask.description && (
                                                    <p className="text-sm text-muted-foreground">{subtask.description}</p>
                                                )}

                                                <div className="grid grid-cols-3 gap-4 text-sm">
                                                    {subtask.estimated_hours && (
                                                        <div className="flex items-center gap-2">
                                                            <Clock className="h-4 w-4" />
                                                            <span>{subtask.estimated_hours}h</span>
                                                        </div>
                                                    )}
                                                    {subtask.due_days && (
                                                        <div className="flex items-center gap-2">
                                                            <Calendar className="h-4 w-4" />
                                                            <span>Due in {subtask.due_days} days</span>
                                                        </div>
                                                    )}
                                                    {subtask.target && (
                                                        <div className="flex items-center gap-2">
                                                            <span>Target: {subtask.target}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Template Settings */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Template Settings</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Recurring</span>
                                    <Badge variant={template.is_recurring ? "default" : "secondary"}>
                                        {template.is_recurring ? 'Yes' : 'No'}
                                    </Badge>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium flex items-center gap-2">
                                        <Mail className="h-4 w-4" />
                                        Client Email
                                    </span>
                                    <Badge variant={templateData.send_client_email ? "default" : "secondary"}>
                                        {templateData.send_client_email ? 'Yes' : 'No'}
                                    </Badge>
                                </div>

                                {templateData.estimated_hours && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium flex items-center gap-2">
                                            <Clock className="h-4 w-4" />
                                            Estimated Hours
                                        </span>
                                        <span className="text-sm">{templateData.estimated_hours}h</span>
                                    </div>
                                )}

                                {templateData.due_days && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium flex items-center gap-2">
                                            <Calendar className="h-4 w-4" />
                                            Due Days
                                        </span>
                                        <span className="text-sm">{templateData.due_days} days</span>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Recurring Settings */}
                        {template.is_recurring && recurringData && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Recurring Settings</CardTitle>
                                    <CardDescription>How this template repeats</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium">Recurrence Rule</h4>
                                        <code className="text-xs bg-muted p-2 rounded block font-mono">
                                            {recurringData.rrule || 'Not configured'}
                                        </code>
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium">Schedule Preview</h4>
                                        <div className="text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 p-2 rounded">
                                            {humanPreview(recurringData.rrule)}
                                        </div>
                                    </div>

                                    {recurringData.recur_until && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium">Recur Until</span>
                                            <span className="text-sm">{formatDate(recurringData.recur_until)}</span>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Template Metadata */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Template Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Created</span>
                                    <span>{formatDate(template.created_at)}</span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Last Updated</span>
                                    <span>{formatDate(template.updated_at)}</span>
                                </div>
                                <Separator />
                                <div className="text-xs text-muted-foreground">
                                    Template ID: {template.id}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
