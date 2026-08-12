import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import type { User } from '@/types';
import { TaskType, Subtask } from '@/types/task';
import { Client } from '@/types/workspace';
import type { TemplateData, RecurringData } from '@/types/template';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { RecurrenceDialog } from '@/components/ui/recurrence-dialog';
import { CalendarIcon, Plus, Trash2 } from 'lucide-react';
import { priorityColors, TASK_PRIORITIES } from '@/types/taskenums';
import { SubtasksForm } from './subtasks-form';

/* ----------  helpers  ---------- */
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

/* ----------  types  ---------- */
interface Props {
    clients: Client[];
    users: User[];
    taskTypes: TaskType[];
    headsAndLeads: User[]; // Add this prop
    name: string;
    setName: (v: string) => void;
    isRecurring: boolean;
    setIsRecurring: (v: boolean) => void;
    templateData: TemplateData;
    setTemplateData: (v: TemplateData) => void;
    recurringData: RecurringData | null;
    setRecurringData: (v: RecurringData | null) => void;
    subtasks: Subtask[];
    setSubtasks: (v: Subtask[]) => void;
    onSubmit: (e: React.FormEvent) => void;
    onBack: () => void;
    showRecDialog: boolean;
    setShowRecDialog: (v: boolean) => void;
}

/* ----------  subtask helpers  ---------- */
const blankSubtask = (): Subtask => ({
    id: crypto.randomUUID(),
    title: '',
    description: '',
    assignee_id: null,
    subtask_type_id: null,
    estimated_hours: null,
    target: null,
    due_days: null,
    depends_on: null,
    order: 0,
});

export const TemplateJsonForm: React.FC<Props> = (props) => {
    const {
        clients,
        users,
        taskTypes,
        headsAndLeads, // Destructure the new prop
        name,
        setName,
        isRecurring,
        setIsRecurring,
        templateData,
        setTemplateData,
        recurringData,
        setRecurringData,
        onSubmit,
        onBack,
        showRecDialog,
        setShowRecDialog,
        subtasks,
        setSubtasks,
    } = props;

    const [isGroupedTask, setIsGroupedTask] = React.useState(Boolean(subtasks.length));

    const handlePriorityChange = (key: keyof typeof TASK_PRIORITIES) =>
        setTemplateData({ ...templateData, priority: key });

    /* ---- subtask CRUD ---- */
    const addSubtask = () =>
        setSubtasks([...subtasks, { ...blankSubtask(), order: subtasks.length }]);

    const removeSubtask = (id: string) =>
        setSubtasks(subtasks.filter((s) => s.id !== id).map((s, idx) => ({ ...s, order: idx })));

    const updateSubtask = <K extends keyof Subtask>(id: string, field: K, value: Subtask[K]) => {
        setSubtasks(subtasks.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
    };

    return (
        <form onSubmit={onSubmit} className="space-y-6">
            {/* header */}
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight">Template details</h2>

            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* left column : main card + subtasks */}
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Basic information</CardTitle>
                            <CardDescription>Fields stored inside template_data</CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-6">
                            {/* Template Name */}
                            <div className="space-y-2">
                                <Label htmlFor="template-name">Template Name *</Label>
                                <Input
                                    id="template-name"
                                    placeholder="Enter template name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>

                            <Separator />

                            {/* Four fields in single row: Client, Assignee, Head/HOD, Due Days */}
                            <div className="grid grid-cols-4 gap-4">
                                {/* Client */}
                                <div className="space-y-2">
                                    <Label htmlFor="client">Client *</Label>
                                    <Select
                                        value={String(templateData.client_id ?? '')}
                                        onValueChange={(v) => setTemplateData({ ...templateData, client_id: Number(v) })}
                                    >
                                        <SelectTrigger id="client">
                                            <SelectValue placeholder="Select client" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {clients.map((c) => (
                                                <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Assignee */}
                                <div className="space-y-2">
                                    <Label htmlFor="assignee">Assignee *</Label>
                                    <Select
                                        value={String(templateData.assignee_id ?? '')}
                                        onValueChange={(v) => setTemplateData({ ...templateData, assignee_id: Number(v) })}
                                    >
                                        <SelectTrigger id="assignee">
                                            <SelectValue placeholder="Select assignee" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {users.map((u) => (
                                                <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Head/HOD Selection */}
                                <div className="space-y-2">
                                    <Label htmlFor="assigned-by">Assigned By *</Label>
                                    <Select
                                        value={String(templateData.assigned_by_id ?? '')}
                                        onValueChange={(v) => setTemplateData({
                                            ...templateData,
                                            assigned_by_id: Number(v),
                                            assigned_by: headsAndLeads.find(user => user.id.toString() === v)
                                        })}
                                    >
                                        <SelectTrigger id="assigned-by">
                                            <SelectValue placeholder="Select HOD/Lead" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {headsAndLeads.map((user) => (
                                                <SelectItem key={user.id} value={String(user.id)}>
                                                    {user.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Due Days */}
                                <div className="space-y-2">
                                    <Label htmlFor="due-days">Due Days *</Label>
                                    <Input
                                        id="due-days"
                                        type="number"
                                        placeholder="Enter days"
                                        value={templateData.due_days ?? ''}
                                        onChange={(e) => setTemplateData({
                                            ...templateData,
                                            due_days: Number(e.target.value)
                                        })}
                                        min="1"
                                    />
                                </div>
                            </div>

                            {/* Task Title */}
                            <div className="space-y-2">
                                <Label htmlFor="task-title">Task Title *</Label>
                                <Input
                                    id="task-title"
                                    placeholder="Enter task title"
                                    value={templateData.title}
                                    onChange={(e) => setTemplateData({ ...templateData, title: e.target.value })}
                                    required
                                />
                            </div>

                            {/* Task Description */}
                            <div className="space-y-2">
                                <Label htmlFor="task-description">Task Description</Label>
                                <Textarea
                                    id="task-description"
                                    placeholder="Enter task description"
                                    value={templateData.description}
                                    onChange={(e) => setTemplateData({ ...templateData, description: e.target.value })}
                                    className="min-h-[100px]"
                                />
                            </div>

                            {/* Task Type and Priority */}
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="task-type">Task Type *</Label>
                                    <Select
                                        value={String(templateData.type_id ?? '')}
                                        onValueChange={(v) => {
                                            const typeId = Number(v);
                                            const meta = taskTypes.find((t) => t.id === typeId);
                                            setTemplateData({
                                                ...templateData,
                                                type_id: typeId,
                                                estimated_hours: meta?.default_estimate_hours ?? templateData.estimated_hours,
                                            });
                                        }}
                                    >
                                        <SelectTrigger id="task-type">
                                            <SelectValue placeholder="Select task type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {taskTypes.map((t) => (
                                                <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>


                                <div className="space-y-2">
                                    <Label htmlFor="estimated-hours">Estimated Hours</Label>
                                    <Input
                                        id="estimated-hours"
                                        type="number"
                                        placeholder="Enter estimated hours"
                                        value={templateData.estimated_hours ?? ''}
                                        onChange={(e) => setTemplateData({ ...templateData, estimated_hours: Number(e.target.value) })}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4">
                                <div className="space-y-2">
                                    <Label>Priority *</Label>
                                    <div className="grid grid-cols-5 gap-2">
                                        {Object.entries(TASK_PRIORITIES).map(([key, label]) => (
                                            <Button
                                                key={key}
                                                type="button"
                                                variant={templateData.priority === key ? 'default' : 'outline'}
                                                onClick={() => handlePriorityChange(key as keyof typeof TASK_PRIORITIES)}
                                                className={`h-auto p-3 flex flex-col items-center hover:bg-transparent text-center ${priorityColors[key as keyof typeof priorityColors]} ${templateData.priority === key ? 'border-2 border-primary' : ''}`}
                                            >
                                                <div className="text-xs font-medium">{label}</div>
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="grid gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="tags">Tags</Label>
                                    <Textarea
                                        id="tags"
                                        placeholder="Enter tags (comma separated)"
                                        value={templateData.tags}
                                        onChange={(e) => setTemplateData({ ...templateData, tags: e.target.value })}
                                        className="min-h-[80px]"
                                    />
                                </div>
                            </div>
                            {/* Checkbox Options */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="is_grouped"
                                        checked={isGroupedTask}
                                        onCheckedChange={(c) => setIsGroupedTask(Boolean(c))}
                                    />
                                    <Label htmlFor="is_grouped" className="text-sm font-medium cursor-pointer">
                                        Grouped task (contains subtasks)
                                    </Label>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="is_recurring"
                                        checked={isRecurring}
                                        onCheckedChange={(c) => setIsRecurring(Boolean(c))}
                                    />
                                    <Label htmlFor="is_recurring" className="text-sm font-medium cursor-pointer">
                                        Recurring template
                                    </Label>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="send_client_email"
                                        checked={templateData.send_client_email}
                                        onCheckedChange={(c) => setTemplateData({ ...templateData, send_client_email: Boolean(c) })}
                                    />
                                    <Label htmlFor="send_client_email" className="text-sm font-medium cursor-pointer">
                                        Send client email
                                    </Label>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* subtasks card (only when grouped) */}
                    {isGroupedTask && (
                        <SubtasksForm
                            subtasks={subtasks}
                            setSubtasks={setSubtasks}
                            users={users}
                            taskTypes={taskTypes}
                        />
                    )}
                </div>

                {/* right sidebar – recurrence */}
                {isRecurring && recurringData && (
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Recurring settings</CardTitle>
                                <CardDescription>How often should the task repeat?</CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="rrule-display">Recurrence Rule</Label>
                                    <div id="rrule-display" className="rounded bg-muted/50 p-3 text-sm">
                                        <span className="text-muted-foreground">Rule:</span>
                                        <code className="ml-2 font-mono">{recurringData.rrule || 'Not configured'}</code>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="rrule-preview">Schedule Preview</Label>
                                    <div id="rrule-preview" className="rounded bg-blue-50 dark:bg-blue-950/40 p-3 text-sm text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                        <span className="font-semibold">Preview:</span>
                                        <span className="ml-2">{humanPreview(recurringData.rrule)}</span>
                                    </div>
                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowRecDialog(true)}
                                    className="w-full"
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    Set recurrence
                                </Button>
                            </CardContent>
                        </Card>

                        <RecurrenceDialog
                            open={showRecDialog}
                            onOpenChange={setShowRecDialog}
                            onRecurrenceGenerated={(rule) => {
                                setRecurringData({ ...recurringData, rrule: rule.replace('RRULE:', '') });
                                setShowRecDialog(false);
                            }}
                            initialRule={recurringData?.rrule ?? null}
                        />
                    </div>
                )}
            </div>

            {/* bottom actions */}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={onBack}>
                    Back
                </Button>
                <Button type="submit">Save Template</Button>
            </div>
        </form>
    );
};
