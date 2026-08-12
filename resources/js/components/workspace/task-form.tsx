import type React from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Paperclip, Send, User, X, Upload, CalendarIcon, Plus, Trash2 } from "lucide-react"
import { format } from "date-fns"
import { Subtask, TaskAttachment, TaskComment, TaskPayload, TaskType } from "@/types/task"
import { Client } from "@/types/workspace"
import { SharedData, User as UserType } from "@/types/index"
import { priorityColors, TASK_PRIORITIES } from "@/types/taskenums"
import { Link, usePage } from "@inertiajs/react"
import { AjaxSelect } from "@/components/ajax-select"
import ServiceRuleDialog from "@/components/workspace/service-rule-dialog"

interface PendingAttachment {
    id: number
    filename: string
    url: string | null
    blob: File | null
}

interface TaskFormProps {
    formData: TaskPayload,
    setFormData: React.Dispatch<React.SetStateAction<TaskPayload>>,
    onSubmit: (e: React.FormEvent, formData?: TaskPayload) => void,
    onBack: () => void,
    clients: Client[],
    users: UserType[],
    headsAndLeads: UserType[];
    taskTypes: TaskType[],
    taskGroup?: boolean,
    enforceServiceRules?: boolean,
    clientServiceMap?: Record<number, number[]>,
}

interface SubtaskState {
    subtasks: Subtask[]
    taskTypes: TaskType[]
    expandedDescriptions: Set<string>
}

// Custom type for the select option to avoid 'any'
interface SelectOption {
    id: string;
    value: string;
    label: string;
}

function groupByDepartment(
    list: TaskType[],
    isManagementVisible: boolean = true
) {
    const map = new Map<number, TaskType[]>();

    for (const item of list) {
        if (item.department_id === 8 && !isManagementVisible) {
            continue;
        }

        if (!map.has(item.department_id)) {
            map.set(item.department_id, []);
        }

        map.get(item.department_id)!.push(item);
    }

    return map;
}

export default function TaskForm({ formData, setFormData, onSubmit, onBack, clients, users, headsAndLeads, taskTypes, taskGroup = false, enforceServiceRules = false, clientServiceMap = {} }: TaskFormProps) {
    const [selectedTaskType, setSelectedTaskType] = useState<TaskType | undefined>(formData.type || undefined)
    const { auth } = usePage<SharedData>().props
    const [isGroupedTask, setIsGroupedTask] = useState<boolean>(false)

    // Service rule enforcement
    const [serviceRuleDialogOpen, setServiceRuleDialogOpen] = useState(false)
    const [pendingTaskType, setPendingTaskType] = useState<TaskType | null>(null)
    const [bypassCode, setBypassCode] = useState<string | null>(null)
    const [bypassUserId, setBypassUserId] = useState<number | null>(null)
    const isHeadOrPM = headsAndLeads.some(u => u.id === auth.user.id);
    const isAdmin = auth.user.roles?.[0]?.id === 1;

    const isManagementDepartmentVisible = isAdmin || Number(auth.user.department_id) === 8;

    const grouped = groupByDepartment(taskTypes, isManagementDepartmentVisible);

    const [subtaskState, setSubtaskState] = useState<SubtaskState>({
        subtasks: [],
        taskTypes: taskTypes,
        expandedDescriptions: new Set(),
    })

    const blankComment = {
        id: -1,
        task_id: formData.id,
        author_id: null,
        body: "",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        attachments: [],
    } as TaskComment

    const [newComment, setNewComment] = useState<TaskComment>(blankComment)
    const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([])
    const pColors = priorityColors
    const [estimatedHoursInput, setEstimatedHoursInput] = useState<string>("")
    const [estimatedMinutesInput, setEstimatedMinutesInput] = useState<string>("")

    const clientOptions = useMemo(
        () =>
            clients.map((client) => ({
                id: client.id.toString(),
                value: client.id.toString(),
                label: client.name,
            })),
        [clients]
    )

    const departmentUsers = useMemo(
        () => users.filter((user) => user.department_id === formData.type?.department_id),
        [users, formData.type?.department_id]
    )

    const authAssignee = useMemo(
        () => auth.user as UserType,
        [auth.user]
    )

    // NEW LOGIC: State and effect for Assigned By
    const [assignedByOption, setAssignedByOption] = useState<SelectOption | undefined>()

    useEffect(() => {
        if (!formData.assigned_by_id) return

        const user = headsAndLeads.find((u) => u.id === formData.assigned_by_id)

        if (user) {
            setAssignedByOption({
                id: user.id.toString(),
                value: user.id.toString(),
                label: user.name
            })
        }
    }, [formData.assigned_by_id, headsAndLeads])

    const toDateOnlyString = (date?: Date | string | null) => {
        if (!date) return null
        if (typeof date === "string") return date
        const yyyy = date.getFullYear()
        const mm = String(date.getMonth() + 1).padStart(2, "0")
        const dd = String(date.getDate()).padStart(2, "0")
        return `${yyyy}-${mm}-${dd}`
    }

    const handleInputChange = (field: string, value: string | boolean | Date | undefined) => {
        if (field === "due_date" && value instanceof Date) {
            const normalized = toDateOnlyString(value)
            setFormData((prev) => ({ ...prev, [field]: normalized }))
            return
        }
        setFormData((prev) => ({ ...prev, [field]: value }))
    }

    const assignToSelf = () => {
        if (!authAssignee) return
        setFormData((prev) => ({
            ...prev,
            assignee: authAssignee,
            assignee_id: authAssignee.id,
        }))
    }

    const updateEstimatedTime = (hoursVal: string, minutesVal: string) => {
        setEstimatedHoursInput(hoursVal)
        setEstimatedMinutesInput(minutesVal)

        const hasHours = hoursVal.trim() !== ""
        const hasMinutes = minutesVal.trim() !== ""

        if (!hasHours && !hasMinutes) {
            setFormData((prev) => ({ ...prev, estimated_hours: undefined }))
            return
        }

        const hoursNum = Math.max(0, parseInt(hoursVal || "0", 10))
        const minutesNumRaw = Math.max(0, parseInt(minutesVal || "0", 10))
        const minutesNum = Math.min(59, minutesNumRaw)

        const totalMinutes = hoursNum * 60 + minutesNum
        setFormData((prev) => ({ ...prev, estimated_hours: totalMinutes }))
    }

    useEffect(() => {
        if (formData.estimated_hours === undefined || formData.estimated_hours === null || formData.estimated_hours.toString() === "") {
            setEstimatedHoursInput("")
            setEstimatedMinutesInput("")
            return
        }

        const totalMinutes = Math.round(Number(formData.estimated_hours))
        if (Number.isNaN(totalMinutes)) {
            setEstimatedHoursInput("")
            setEstimatedMinutesInput("")
            return
        }

        const hrs = Math.floor(totalMinutes / 60)
        const mins = totalMinutes % 60
        setEstimatedHoursInput(hrs.toString())
        setEstimatedMinutesInput(mins.toString())
    }, [formData.estimated_hours])

    const roundToMinutes = (val: number) => Math.round(val)

    const handleTargetCountChange = (value: string) => {
        const parsedTarget = parseInt(value, 10)
        const targetMultiplier = !Number.isNaN(parsedTarget) && parsedTarget > 0 ? parsedTarget : 1
        const perUnitMinutes = selectedTaskType?.default_estimate_hours

        setFormData((prev) => ({
            ...prev,
            target_count: Number.isNaN(parsedTarget) ? undefined : parsedTarget,
            estimated_hours: perUnitMinutes !== undefined && perUnitMinutes !== null
                ? roundToMinutes(perUnitMinutes * targetMultiplier)
                : prev.estimated_hours
        }))
    }

    const formatMinutesLabel = (minutes?: number | null) => {
        if (minutes === undefined || minutes === null || Number.isNaN(minutes)) return "-"
        const rounded = roundToMinutes(minutes)
        const hrs = Math.floor(rounded / 60)
        const mins = rounded % 60
        if (hrs === 0) return `${mins}m`
        if (mins === 0) return `${hrs}h`
        return `${hrs}h ${mins}m`
    }

    const applyTaskTypeChange = useCallback((taskType: TaskType, code?: string, codeUserId?: number) => {
        setSelectedTaskType(taskType)
        const targetMultiplier = Number(formData.target_count) || 1
        const perUnitMinutes = taskType.default_estimate_hours ?? 0
        const totalMinutes = roundToMinutes(perUnitMinutes * targetMultiplier)

        setFormData(() => ({
            ...formData,
            type: taskType,
            type_id: taskType.id,
            assignee: undefined,
            assignee_id: undefined,
            send_client_email: taskType.require_feedback,
            estimated_hours: totalMinutes,
            service_bypass_code: code ?? undefined,
            bypass_user_id: codeUserId ?? undefined,
        }))
    }, [formData, setFormData])

    const handleTaskTypeChange = (taskType: TaskType) => {
        const clientId = formData.client_id ?? formData.client?.id
        if (enforceServiceRules && clientId) {
            const allowedTypeIds = clientServiceMap[clientId] ?? []
            if (allowedTypeIds.length > 0 && !allowedTypeIds.includes(taskType.id)) {
                setPendingTaskType(taskType)
                setBypassCode(null)
                setBypassUserId(null)
                setServiceRuleDialogOpen(true)
                return
            }
        }
        applyTaskTypeChange(taskType)
    }

    const handlePriorityChange = (priority: string) => {
        handleInputChange("priority", priority)
    }

    const validateForm = (form: TaskPayload) => {
        const newErrors: Record<string, string> = {}

        if (!formData.title?.trim()) newErrors.title = "Required"
        if (!formData.client) newErrors.client = "Required"
        if (!formData.assignee) newErrors.assignee = "Required"
        if (!formData.due_date) newErrors.due_date = "Required"

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validateForm(formData)) return;
        if (!validateSubtasks(subtaskState.subtasks)) return;
        const updatedData = { ...formData, subTasks: subtaskState.subtasks }
        setFormData(updatedData)
        onSubmit(e, updatedData)
    }

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files
        if (!files) return

        Array.from(files).forEach((file) => {
            const attachment: PendingAttachment = {
                id: Date.now(),
                filename: file.name,
                url: null,
                blob: file
            }
            setPendingAttachments((prev) => [...prev, attachment])
        })
        e.target.value = ""
    }

    const removePendingAttachment = (id: number) => {
        setPendingAttachments((prev) => prev.filter((att) => att.id !== id))
    }

    const handleCommentSubmit = (comment: TaskComment) => {
        if (!newComment.body.trim()) return

        const commentId = Date.now().toString();
        const nowISO = new Date().toISOString();

        const attachments: TaskAttachment[] = pendingAttachments.map((att) => ({
            ...att,
            comment_id: commentId,
            created_at: nowISO,
            updated_at: nowISO,
        }))

        const commentToAdd: TaskComment = {
            id: commentId,
            task_id: formData.id,
            author_id: auth.user.id,
            body: newComment.body.trim(),
            created_at: nowISO,
            updated_at: nowISO,
            attachments,
            author: auth.user,
        };

        setFormData(() => ({
            ...formData,
            comments: [...(formData.comments || []), commentToAdd],
        }))
        setNewComment(blankComment)
        setPendingAttachments([])
    }

    const handleCommentDelete = (comment: TaskComment) => {
        setFormData({
            ...formData,
            comments: formData.comments?.filter(c => c.id !== comment.id)
        })
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        })
    }

    const isFormEnabled = selectedTaskType !== undefined

    const addSubtask = () => {
        const newSubtask: Subtask = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            title: "",
            description: "",
            assignee_id: "",
            depends_on: "",
            order: subtaskState.subtasks.length,
        }
        setSubtaskState((prev) => ({
            ...prev,
            subtasks: [...prev.subtasks, newSubtask],
        }))
    }

    const removeSubtask = (subtaskId: string) => {
        setSubtaskState((prev) => ({
            ...prev,
            subtasks: prev.subtasks.filter((st) => st.id !== subtaskId).map((st, index) => ({ ...st, order: index })),
            expandedDescriptions: new Set([...prev.expandedDescriptions].filter((id) => id !== subtaskId)),
        }))
    }

    const [subErrors, setSubErrors] = useState<Record<string, { title?: string; subtask_type_id?: string }>>({});
    const [errors, setErrors] = useState<Record<string, string>>({})

    const validateSubtasks = (list: Subtask[]) => {
        const errors: Record<string, { title?: string; subtask_type_id?: string }> = {};
        let hasError = false;

        list.forEach(st => {
            const err: { title?: string; subtask_type_id?: string } = {};
            if (!st.title?.trim()) {
                err.title = 'Title is required';
                hasError = true;
            }
            if (!st.subtask_type_id) {
                err.subtask_type_id = 'Type is required';
                hasError = true;
            }
            if (Object.keys(err).length) errors[st.id] = err;
        });

        setSubErrors(errors);
        return !hasError;
    };

    const updateSubtask = (subtaskId: string, field: keyof Subtask, value: any) => {
        setSubtaskState((prev) => {
            let patch: Partial<Subtask> = { [field]: value };

            if (field === "due_date" && value instanceof Date) {
                const normalized = new Date(value.getFullYear(), value.getMonth(), value.getDate());
                patch = { [field]: normalized };
            }

            if (field === 'subtask_type_id') {
                value = parseInt(value);
                const meta = taskTypes.find(tt => tt.id === value);
                patch.estimated_hours = meta?.default_estimate_hours;
                patch.subtask_type = meta;
                patch.assignee_id = undefined;
            }

            return {
                ...prev,
                subtasks: prev.subtasks.map(st =>
                    st.id === subtaskId ? { ...st, ...patch } : st
                ),
            };
        });
    };

    const setDependency = (subtaskId: string, dependsOnId: string) => {
        setSubtaskState((prev) => ({
            ...prev,
            subtasks: prev.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, depends_on: dependsOnId === "none" ? "" : dependsOnId } : st,
            ),
        }))
    }

    const toggleDescription = (subtaskId: string) => {
        setSubtaskState((prev) => {
            const newExpanded = new Set(prev.expandedDescriptions)
            if (newExpanded.has(subtaskId)) {
                newExpanded.delete(subtaskId)
            } else {
                newExpanded.add(subtaskId)
            }
            return { ...prev, expandedDescriptions: newExpanded }
        })
    }

    const departmentGroupedOptions = useMemo(() => {
        const options: any[] = [];

        Array.from(grouped).forEach(([deptId, types]) => {
            const deptName = types[0].department?.name || `Dept ${deptId}`;
            options.push({
                id: `header-${deptId}`,
                value: `header-${deptId}`,
                label: deptName,
                isHeader: true
            });
            types.forEach(ty => {
                options.push({
                    id: ty.id.toString(),
                    value: ty.id.toString(),
                    label: ty.name,
                    isHeader: false
                });
            });
        });

        return options;
    }, [grouped]);

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <Card className="border-2 border-primary/20">
                <CardHeader>
                    <CardTitle className="text-primary">Task Type *</CardTitle>
                </CardHeader>

                <CardContent>
                    {isHeadOrPM ? (
                        <AjaxSelect
                            className="w-1/3"
                            id="task_type"
                            placeholder="Search task type..."
                            loadedOptions={departmentGroupedOptions}
                            defaultValue={selectedTaskType ? {
                                id: selectedTaskType.id.toString(),
                                value: selectedTaskType.id.toString(),
                                label: selectedTaskType.name
                            } : undefined}
                            disableAjax
                            onSelectionChange={(option: any) => {
                                if (option && !option.isHeader) {
                                    const type = taskTypes.find(t => t.id.toString() === option.value);
                                    if (type) handleTaskTypeChange(type);
                                }
                            }}
                        />
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {taskTypes.map((type) => (
                                <Button
                                    key={type.id}
                                    type="button"
                                    variant={
                                        selectedTaskType?.id.toString() === type.id.toString()
                                            ? 'default'
                                            : 'outline'
                                    }
                                    onClick={() => handleTaskTypeChange(type)}
                                    className="whitespace-nowrap"
                                >
                                    {type.name}
                                </Button>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <div
                className={`grid grid-cols-1 lg:grid-cols-3 gap-6 transition-opacity duration-300 ${!isFormEnabled ? "opacity-50 pointer-events-none" : ""}`}
            >
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Task Details</CardTitle>
                            <CardDescription>Essential information about the task</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-3 gap-4">
                                <div className="flex-1 space-y-2">
                                    <Label htmlFor="client_id">Client *</Label>
                                    <AjaxSelect
                                        id="client_id"
                                        placeholder="Select client"
                                        loadedOptions={clientOptions}
                                        defaultValue={formData.client ? {
                                            id: formData.client.id.toString(),
                                            value: formData.client.id.toString(),
                                            label: formData.client.name,
                                        } : undefined}
                                        disableAjax
                                        onSelectionChange={(option: any) => setFormData((prev) => {
                                            const selectedClient = clients.find((client) => client.id.toString() === (option?.value ?? ""));
                                            return {
                                                ...prev,
                                                client: selectedClient,
                                                client_id: option ? parseInt(option.value) : null,
                                            }
                                        })}
                                    />
                                    {errors.client && <p className="text-xs text-red-500">{errors.client}</p>}
                                </div>

                                <div className="flex-1 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="assignee_id">Assignee *</Label>
                                        {authAssignee && (
                                            <Button type="button" variant="link" className="h-0 underline cursor-pointer" size="sm" onClick={assignToSelf}>
                                                Self Assign
                                            </Button>
                                        )}
                                    </div>
                                    <AjaxSelect
                                        id="assignee_id"
                                        placeholder="Search user..."
                                        loadedOptions={departmentUsers.map(u => ({
                                            id: u.id.toString(),
                                            value: u.id.toString(),
                                            label: u.name
                                        }))}
                                        defaultValue={formData.assignee ? {
                                            id: formData.assignee.id.toString(),
                                            value: formData.assignee.id.toString(),
                                            label: formData.assignee.name
                                        } : undefined}
                                        disableAjax
                                        onSelectionChange={(option: any) => setFormData(prev => ({
                                            ...prev,
                                            assignee: departmentUsers.find(u => u.id.toString() === option?.value),
                                            assignee_id: option ? parseInt(option.value) : null,
                                        }))}
                                    />
                                    {errors.assignee && <p className="text-xs text-red-500">{errors.assignee}</p>}
                                </div>

                                <div className="flex-1 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="assigned_by_id">Assigned By *</Label>
                                    </div>
                                    <AjaxSelect
                                        id="assigned_by_id"
                                        placeholder="Search manager..."
                                        loadedOptions={headsAndLeads.map((user) => ({
                                            id: user.id.toString(),
                                            value: user.id.toString(),
                                            label: user.name,
                                        }))}
                                        defaultValue={assignedByOption}
                                        disableAjax
                                        onSelectionChange={(option: any) => {
                                            const user = headsAndLeads.find(u => u.id.toString() === option?.value)
                                            setAssignedByOption(option)
                                            setFormData(prev => ({
                                                ...prev,
                                                assigned_by: user,
                                                assigned_by_id: option ? parseInt(option.value) : null,
                                            }))
                                        }}
                                    />
                                    {errors.assigned_by_id && (
                                        <p className="text-xs text-red-500">{errors.assigned_by_id}</p>
                                    )}
                                </div>

                                <div className="col-span-2 space-y-2">
                                    <Label htmlFor="title">Task Title *</Label>
                                    <Input
                                        id="title"
                                        value={formData.title}
                                        onChange={(e) => handleInputChange("title", e.target.value)}
                                        placeholder="Enter task title"
                                        required
                                    />
                                    {errors.title && <p className="text-xs text-red-500">{errors.title}</p>}
                                </div>

                                <div className="flex-1 space-y-2">
                                    <Label htmlFor="due_date">Due Date *</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button
                                                variant="outline"
                                                className="w-full justify-start text-left font-normal bg-transparent"
                                            >
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {formData.due_date ? format(formData.due_date, "PPP") : "Pick a date"}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar
                                                mode="single"
                                                selected={formData.due_date}
                                                onSelect={(date: any) => handleInputChange("due_date", date)}
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    {errors.due_date && <p className="text-xs text-red-500">{errors.due_date}</p>}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    value={formData.description ?? ''}
                                    onChange={(e) => handleInputChange("description", e.target.value)}
                                    placeholder="Enter task description"
                                    rows={4}
                                />
                            </div>

                            <div className="space-y-3">
                                <Label>Priority *</Label>
                                <div className="grid grid-cols-5 gap-2">
                                    {Object.entries(TASK_PRIORITIES).map(([key, label]) => (
                                        <Button
                                            key={key}
                                            type="button"
                                            variant={formData.priority === key ? "default" : "outline"}
                                            onClick={() => handlePriorityChange(key)}
                                            className={`h-auto p-3 flex flex-col items-center hover:bg-transparent text-center ${pColors[key as keyof typeof pColors]} ${formData.priority === key ? "border-2 border-primary" : ""}`}
                                        >
                                            <div className="text-xs font-medium">{label}</div>
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {taskGroup && (
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle>Task Structure</CardTitle>
                                        <CardDescription>Configure if this is a grouped task with subtasks</CardDescription>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="is_grouped"
                                            checked={isGroupedTask}
                                            onCheckedChange={(checked) => setIsGroupedTask(checked as boolean)}
                                        />
                                        <Label htmlFor="is_grouped">Grouped Task</Label>
                                    </div>
                                </div>
                            </CardHeader>
                            {isGroupedTask && (
                                <CardContent className="space-y-6">
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <Label>Subtasks ({subtaskState.subtasks.length})</Label>
                                            <Button type="button" onClick={addSubtask} size="sm" variant="outline">
                                                <Plus className="h-4 w-4 mr-2" />
                                                Add Subtask
                                            </Button>
                                        </div>

                                        {subtaskState.subtasks.length === 0 ? (
                                            <div className="text-center py-8 text-muted-foreground">
                                                <p>No subtasks yet. Click "Add Subtask" to get started.</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-3">
                                                {subtaskState.subtasks.map((subtask, index) => (
                                                    <Card key={subtask.id} className="p-0">
                                                        <CardContent className="p-4">
                                                            <div className="space-y-3">
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-sm font-medium text-muted-foreground">#{index + 1}</span>
                                                                    <div className="flex items-center gap-2">
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            onClick={() => toggleDescription(subtask.id)}
                                                                            className="h-6 px-2 text-xs"
                                                                        >
                                                                            {subtaskState.expandedDescriptions.has(subtask.id) ? "Hide" : "Show"} more
                                                                        </Button>
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            onClick={() => removeSubtask(subtask.id)}
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                        </Button>
                                                                    </div>
                                                                </div>

                                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 m-0">
                                                                    <div className="space-y-1">
                                                                        <Label className="text-xs">Title *</Label>
                                                                        <Input
                                                                            value={subtask.title}
                                                                            onChange={(e) => updateSubtask(subtask.id, "title", e.target.value)}
                                                                            placeholder="Subtask title"
                                                                            className={`h-8 ${subErrors[subtask.id]?.title ? "border-red-500" : ""}`}
                                                                        />
                                                                        {subErrors[subtask.id]?.title && (
                                                                            <p className="text-xs text-red-500">{subErrors[subtask.id].title}</p>
                                                                        )}
                                                                    </div>

                                                                    <div className="space-y-1">
                                                                        <Label className="text-xs">Sub Task Type *</Label>
                                                                        <Select
                                                                            value={subtask.subtask_type?.id.toString()}
                                                                            onValueChange={(value) => updateSubtask(subtask.id, "subtask_type_id", value)}
                                                                        >
                                                                            <SelectTrigger
                                                                                className={`h-8 ${subErrors[subtask.id]?.subtask_type_id ? "border-red-500" : ""}`}
                                                                            >
                                                                                <SelectValue placeholder="Select Sub Task Type" />
                                                                            </SelectTrigger>
                                                                            <SelectContent>
                                                                                {taskTypes.map((type) => (
                                                                                    <SelectItem key={type.id} value={type.id.toString()}>
                                                                                        {type.name}
                                                                                    </SelectItem>
                                                                                ))}
                                                                            </SelectContent>
                                                                        </Select>
                                                                        {subErrors[subtask.id]?.subtask_type_id && (
                                                                            <p className="text-xs text-red-500">{subErrors[subtask.id].subtask_type_id}</p>
                                                                        )}
                                                                    </div>

                                                                    <div className="space-y-1">
                                                                        <Label className="text-xs">Assignee</Label>
                                                                        <Select
                                                                            value={subtask.assignee_id}
                                                                            onValueChange={(value) => updateSubtask(subtask.id, "assignee_id", value)}
                                                                        >
                                                                            <SelectTrigger className="h-8">
                                                                                <SelectValue placeholder="Select assignee" />
                                                                            </SelectTrigger>
                                                                            <SelectContent>
                                                                                {users.map((user) => user.department_id === subtask.subtask_type?.department_id && (
                                                                                    <SelectItem key={user.id} value={user.id.toString()}>
                                                                                        {user.name}
                                                                                    </SelectItem>
                                                                                ))}
                                                                            </SelectContent>
                                                                        </Select>
                                                                    </div>
                                                                </div>

                                                                <div className="space-y-2">
                                                                    {subtaskState.expandedDescriptions.has(subtask.id) && (
                                                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                                            <div className="space-y-1">
                                                                                <Label className="text-xs">Due Date</Label>
                                                                                <Popover>
                                                                                    <PopoverTrigger asChild>
                                                                                        <Button
                                                                                            variant="outline"
                                                                                            className="h-8 w-full justify-start text-left font-normal bg-transparent"
                                                                                        >
                                                                                            <CalendarIcon className="mr-2 h-3 w-3" />
                                                                                            {subtask.due_date ? format(subtask.due_date, "MMM dd") : "Pick date"}
                                                                                        </Button>
                                                                                    </PopoverTrigger>
                                                                                    <PopoverContent className="w-auto p-0" align="start">
                                                                                        <Calendar
                                                                                            mode="single"
                                                                                            selected={subtask.due_date}
                                                                                            onSelect={(date: any) => {
                                                                                                if (formData.due_date && date && date > formData.due_date) {
                                                                                                    alert("Subtask due date cannot exceed main task due date");
                                                                                                    return;
                                                                                                }
                                                                                                updateSubtask(subtask.id, "due_date", date);
                                                                                            }}
                                                                                            disabled={(date) => (formData.due_date ? date > formData.due_date : false)}
                                                                                            initialFocus
                                                                                        />
                                                                                    </PopoverContent>
                                                                                </Popover>
                                                                            </div>

                                                                            <div className="space-y-2" hidden={!formData.type?.is_counter}>
                                                                                <Label className="text-xs">Target</Label>
                                                                                <Input
                                                                                    type="number"
                                                                                    value={subtask.target ?? ""}
                                                                                    onChange={(e) => updateSubtask(subtask.id, "target", e.target.value)}
                                                                                    placeholder="10"
                                                                                    min="1"
                                                                                />
                                                                            </div>

                                                                            <div className="space-y-2">
                                                                                <Label className="text-xs">Estimated Hours</Label>
                                                                                <Input
                                                                                    type="number"
                                                                                    value={subtask.estimated_hours ?? ""}
                                                                                    onChange={(e) => updateSubtask(subtask.id, "estimated_hours", e.target.value)}
                                                                                    placeholder="0"
                                                                                    min="0"
                                                                                    step="0.1"
                                                                                />
                                                                            </div>

                                                                            {subtaskState.subtasks.length > 1 && (
                                                                                <div className="space-y-1">
                                                                                    <Label className="text-xs">Depends On</Label>
                                                                                    <Select
                                                                                        value={subtask.depends_on || "none"}
                                                                                        onValueChange={(value) => setDependency(subtask.id, value)}
                                                                                    >
                                                                                        <SelectTrigger className="h-8">
                                                                                            <SelectValue placeholder="Select dependency" />
                                                                                        </SelectTrigger>
                                                                                        <SelectContent>
                                                                                            <SelectItem value="none">No dependency</SelectItem>
                                                                                            {subtaskState.subtasks
                                                                                                .filter((st) => st.id !== subtask.id && st.depends_on !== subtask.id)
                                                                                                .map((dependencySubtask, depIndex) => (
                                                                                                    <SelectItem key={dependencySubtask.id} value={dependencySubtask.id}>
                                                                                                        #{depIndex + (depIndex >= index ? 2 : 1)}{" "}
                                                                                                        {dependencySubtask.title || "Untitled"}
                                                                                                    </SelectItem>
                                                                                                ))}
                                                                                        </SelectContent>
                                                                                    </Select>
                                                                                </div>
                                                                            )}

                                                                            <div className="col-span-full"></div>

                                                                            <Textarea
                                                                                value={subtask.description}
                                                                                onChange={(e) => updateSubtask(subtask.id, "description", e.target.value)}
                                                                                placeholder="Subtask description"
                                                                                rows={2}
                                                                                className="text-sm col-span-2"
                                                                            />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </CardContent>
                                                    </Card>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            )}
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Comments</CardTitle>
                            <CardDescription>Discussion and updates about this task</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-4 max-h-96 overflow-y-auto">
                                {formData.comments?.length === 0 ? (
                                    <p className="text-muted-foreground text-sm">No comments yet. Be the first to add one!</p>
                                ) : (
                                    formData.comments?.map((comment) => (
                                        <div key={comment.id} className="border rounded-lg p-4 space-y-2">
                                            <div className="flex items-center gap-2 text-sm">
                                                <User className="h-4 w-4" />
                                                <span className="font-medium">{comment.author?.name || "Unknown User"}</span>
                                                <span className="text-muted-foreground">•</span>
                                                <span className="text-muted-foreground">{formatDate(comment.created_at)}</span>
                                                <button
                                                    className="flex items-center px-2 py-1.5 text-sm hover:bg-muted rounded-sm text-destructive ms-auto"
                                                    onClick={() => { handleCommentDelete(comment) }}
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </div>
                                            <p className="text-sm">{comment.body}</p>
                                            {comment.attachments && comment.attachments.length > 0 && (
                                                <div className="space-y-1">
                                                    {comment.attachments.map((attachment) => (
                                                        <div
                                                            key={attachment.id}
                                                            className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded p-2"
                                                        >
                                                            <Paperclip className="h-3 w-3" />
                                                            <span>{attachment.filename}</span>
                                                            {attachment.url !== null && (
                                                                <a href={attachment.url} download={attachment.filename} className="ms-auto">
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="text-emerald-600 hover:text-emerald-600 hover:bg-emerald-100"
                                                                    >
                                                                        Download
                                                                    </Button>
                                                                </a>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <Label htmlFor="new_comment">Add Comment</Label>
                                    <Textarea
                                        id="new_comment"
                                        value={newComment.body}
                                        onChange={(e) => setNewComment({ ...newComment, body: e.target.value })}
                                        placeholder="Write your comment here..."
                                        rows={3}
                                    />
                                </div>

                                {pendingAttachments.length > 0 && (
                                    <div className="space-y-2">
                                        <Label>Attachments</Label>
                                        <div className="space-y-2">
                                            {pendingAttachments.map((attachment) => (
                                                <div
                                                    key={attachment.id}
                                                    className="flex items-center justify-between bg-muted/50 rounded p-2"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <Upload className="h-4 w-4 text-muted-foreground" />
                                                        <span className="text-sm">{attachment.filename}</span>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => removePendingAttachment(attachment.id)}
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="flex justify-between items-center">
                                    <div className="flex gap-2">
                                        <input type="file" multiple onChange={handleFileSelect} className="hidden" id="file-upload" />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => document.getElementById("file-upload")?.click()}
                                        >
                                            <Upload className="h-4 w-4 mr-2" />
                                            Select Files
                                        </Button>
                                    </div>
                                    <Button type="button" size="sm" disabled={!newComment.body.trim()} onClick={() => handleCommentSubmit(newComment)}>
                                        <Send className="h-4 w-4 mr-2" />
                                        Post Comment
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Additional Details</CardTitle>
                            <CardDescription>Optional settings and configurations</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div hidden={!formData.type?.is_counter} className="grid grid-cols-2 gap-2">
                                <div className="space-y-2">
                                    <Label htmlFor="current_count">Current</Label>
                                    <Input
                                        id="current_count"
                                        type="number"
                                        value={formData.current_count ?? ''}
                                        onChange={(e) => handleInputChange("current_count", e.target.value)}
                                        placeholder="0"
                                        min="0"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="target_count">Target</Label>
                                    <Input
                                        id="target_count"
                                        type="number"
                                        value={formData.target_count ?? ''}
                                        onChange={(e) => handleTargetCountChange(e.target.value)}
                                        placeholder="10"
                                        min="1"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="estimated_hours_hours" className="flex">
                                    Estimated Time
                                    <p className="text-xs text-muted-foreground ms-2" hidden={!selectedTaskType?.default_estimate_hours}>
                                        (Default: {formatMinutesLabel(selectedTaskType?.default_estimate_hours)})
                                    </p>
                                </Label>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Hours</p>
                                        <Input
                                            id="estimated_hours_hours"
                                            type="number"
                                            value={estimatedHoursInput}
                                            onChange={(e) => updateEstimatedTime(e.target.value, estimatedMinutesInput)}
                                            placeholder="Hours"
                                            min="0"
                                        />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Minutes</p>
                                        <Input
                                            id="estimated_hours_minutes"
                                            type="number"
                                            value={estimatedMinutesInput}
                                            onChange={(e) => updateEstimatedTime(estimatedHoursInput, e.target.value)}
                                            placeholder="Minutes"
                                            min="0"
                                            max="59"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="blocker_text">Blocker Description</Label>
                                <Input
                                    id="blocker_text"
                                    value={formData.blocker_text ?? ''}
                                    onChange={(e) => handleInputChange("blocker_text", e.target.value)}
                                    placeholder="Describe any blockers"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="tags">Tags</Label>
                                <Input
                                    id="tags"
                                    value={formData.tags ?? ''}
                                    onChange={(e) => handleInputChange("tags", e.target.value)}
                                    placeholder="urgent, frontend, api"
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card hidden={true}>
                        <CardHeader>
                            <CardTitle>Recurring Settings</CardTitle>
                            <CardDescription>Configure recurring task options</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="is_recurring"
                                    checked={formData.is_recurring}
                                    onCheckedChange={(checked) => handleInputChange("is_recurring", checked as boolean)}
                                />
                                <Label htmlFor="is_recurring">Recurring task</Label>
                            </div>

                            {formData.is_recurring && (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="rrule">Recurrence Rule</Label>
                                        <Input
                                            id="rrule"
                                            value={formData.rrule ?? ''}
                                            onChange={(e) => handleInputChange("rrule", e.target.value)}
                                            placeholder="FREQ=WEEKLY;BYDAY=MO"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="recur_until">Recur Until</Label>
                                        <Input
                                            id="recur_until"
                                            type="date"
                                            value={formData.recur_until}
                                            onChange={(e) => handleInputChange("recur_until", e.target.value)}
                                        />
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Notifications</CardTitle>
                            <CardDescription>Email notification settings</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="send_client_email"
                                    checked={formData.send_client_email}
                                    onCheckedChange={(checked) => handleInputChange("send_client_email", checked as boolean)}
                                />
                                <Label htmlFor="send_client_email">Send notification to client</Label>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <div className="flex justify-end gap-4 pt-6">
                <Button type="button" variant="outline" onClick={onBack}>
                    Cancel
                </Button>
                <Button type="submit" disabled={!isFormEnabled} className="min-w-32">
                    Save Task
                </Button>
            </div>

            {pendingTaskType && (
                <ServiceRuleDialog
                    open={serviceRuleDialogOpen}
                    onOpenChange={setServiceRuleDialogOpen}
                    clientName={clients.find((c) => c.id === (formData.client_id ?? formData.client?.id))?.name ?? ""}
                    taskTypeName={pendingTaskType.name}
                    clientId={formData.client_id ?? formData.client?.id ?? 0}
                    taskTypeId={pendingTaskType.id}
                    onConfirmBypass={(code, userId) => {
                        setServiceRuleDialogOpen(false)
                        applyTaskTypeChange(pendingTaskType, code, userId)
                        setPendingTaskType(null)
                    }}
                    onCancel={() => {
                        setServiceRuleDialogOpen(false)
                        setPendingTaskType(null)
                    }}
                />
            )}
        </form>
    )
}
