import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import type { User } from '@/types';
import type { Subtask, TaskType } from '@/types/task';
import { Label } from '@/components/ui/label';

/* ---------- subtask helpers ---------- */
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

interface Props {
    subtasks: Subtask[];
    setSubtasks: (v: Subtask[]) => void;
    users: User[];
    taskTypes: TaskType[];
}

export const SubtasksForm: React.FC<Props> = ({ subtasks, setSubtasks, users, taskTypes }) => {
    /* ---- subtask CRUD ---- */
    const addSubtask = () =>
        setSubtasks([...subtasks, { ...blankSubtask(), order: subtasks.length }]);

    const removeSubtask = (id: string) =>
        setSubtasks(subtasks.filter((s) => s.id !== id).map((s, idx) => ({ ...s, order: idx })));

    // Generic update function - FIX APPLIED HERE: Use functional state update to prevent stale closures.
    const updateSubtask = <K extends keyof Subtask>(id: string, field: K, value: Subtask[K]) => {
        setSubtasks(prevSubtasks => prevSubtasks.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Subtasks</CardTitle>
                <Button type="button" size="sm" variant="outline" onClick={addSubtask}>
                    <Plus className="mr-2 h-4 w-4" /> Add subtask
                </Button>
            </CardHeader>
            <CardContent className="space-y-4">
                {subtasks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No subtasks yet.</p>
                ) : (
                    subtasks.map((st, idx) => {
                        return (
                            <div key={st.id} className="border rounded-lg p-4 space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">#{idx + 1}</span>
                                    <Button type="button" variant="ghost" size="sm" onClick={() => removeSubtask(st.id)}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </div>

                                {/* Title and Type Row */}
                                <div className="grid gap-3 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor={`subtask-title-${st.id}`}>Subtask Title *</Label>
                                        <Input
                                            id={`subtask-title-${st.id}`}
                                            placeholder="Enter subtask title"
                                            value={st.title}
                                            onChange={(e) => updateSubtask(st.id, 'title', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor={`subtask-type-${st.id}`}>Subtask Type</Label>
                                        <Select
                                            value={st.subtask_type_id === null
                                                ? "clear-selection"
                                                : String(st.subtask_type_id)}
                                            onValueChange={(v) => {
                                                const typeId = v === 'clear-selection' ? null : Number(v);
                                                const meta = taskTypes.find((t) => t.id === typeId);
                                                updateSubtask(st.id, 'subtask_type_id', typeId);
                                                updateSubtask(st.id, 'estimated_hours', meta?.default_estimate_hours ?? 0);
                                            }}
                                        >
                                            <SelectTrigger id={`subtask-type-${st.id}`}>
                                                <SelectValue placeholder="Select sub-task type" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="clear-selection">Select Sub Task Type</SelectItem>
                                                {taskTypes.map((t) => (
                                                    <SelectItem key={t.id} value={String(t.id)}>
                                                        {t.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {/* Assignee, Hours, and Due Days Row */}
                                <div className="grid gap-3 md:grid-cols-3">
                                    <div className="space-y-2">
                                        <Label htmlFor={`subtask-assignee-${st.id}`}>Assignee</Label>
                                        <Select
                                            value={String(st.assignee_id ?? '')}
                                            onValueChange={(v) => updateSubtask(st.id, 'assignee_id', v === '' ? null : Number(v))}
                                        >
                                            <SelectTrigger id={`subtask-assignee-${st.id}`}>
                                                <SelectValue placeholder="Select assignee" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {users.map((u) => (
                                                    <SelectItem key={u.id} value={String(u.id)}>
                                                        {u.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor={`subtask-estimated-hours-${st.id}`}>Estimated Hours</Label>
                                        <Input
                                            id={`subtask-estimated-hours-${st.id}`}
                                            type="number"
                                            placeholder="Enter estimated hours"
                                            min={0}
                                            step={0.5}
                                            value={st.estimated_hours ?? ''}
                                            onChange={(e) => updateSubtask(st.id, 'estimated_hours', Number(e.target.value))}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor={`subtask-due-days-${st.id}`}>Due After (Days)</Label>
                                        <Input
                                            id={`subtask-due-days-${st.id}`}
                                            type="number"
                                            placeholder="Enter days until due"
                                            min={0}
                                            value={st.due_days ?? ''}
                                            onChange={(e) => updateSubtask(st.id, 'due_days', Number(e.target.value))}
                                        />
                                    </div>
                                </div>

                                {/* Description */}
                                <div className="space-y-2">
                                    <Label htmlFor={`subtask-description-${st.id}`}>Description</Label>
                                    <Textarea
                                        id={`subtask-description-${st.id}`}
                                        placeholder="Enter subtask description (optional)"
                                        value={st.description}
                                        onChange={(e) => updateSubtask(st.id, 'description', e.target.value)}
                                        rows={2}
                                    />
                                </div>
                            </div>
                        );
                    })
                )}
            </CardContent>
        </Card>
    );
};
