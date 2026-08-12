import React, { useState, useEffect, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Calendar, Minus, Paperclip, MoreHorizontal, Eye, Edit, Check, X, TriangleAlert, ShieldClose, Flag } from "lucide-react"
import { Task, TaskType } from "@/types/task"
import { Link, router } from "@inertiajs/react"
import { formatDate, getStatusColor, NEXT_TASK_STATUSES, priorityColors, TASK_PRIORITIES, TASK_STATUSES, TaskFilter, TaskPriorityKey, TaskStatusKey } from "@/types/taskenums"
import { getDisplayTaskId } from "@/lib/task-util"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu"
import TaskFilters from "./task-filters"
import { Department } from "@/types/workspace"
import { showFormErrors } from "@/lib/utils"
import { toast } from "sonner"
import TaskStatusDialog from "./task-status-dialog"
import { debounce } from "lodash"
import useAuth from "@/hooks/use-auth"
import IndeterminateBar from "@/components/ui/indeterminate-bar"

type GroupByOption = "status" | "priority" | "due_date"

interface PersonalTaskTableProps {
    withAssignee?: boolean;
    departments?: Department[];
    taskTypes?: TaskType[];
    enableFilters?: boolean;
    defaultFilters?: TaskFilter;
}

export default function PersonalTaskTable({ withAssignee = true, defaultFilters, departments, taskTypes }: PersonalTaskTableProps) {
    const { can } = useAuth()
    const [taskCounts, setTaskCounts] = useState<Record<string, number>>({})
    const [countdowns, setCountdowns] = useState<Record<string, { active: boolean; timeLeft: number }>>({})

    const [taskFilter, setTaskFilter] = useState<TaskFilter>({
        ...defaultFilters
    })
    const [tasks, setTasks] = useState<Task[]>([])
    const [menuOpenId, setMenuOpenId] = useState<string>()
    const [selectedTask, setSelectedTask] = useState<Task>()
    const [statusModalOpen, setStatusModalOpen] = useState<boolean>(false)
    const [groupBy, setGroupBy] = useState<GroupByOption>("status")
    const [isLoading, setIsLoading] = useState<boolean>(false)

    // Persist grouping preference
    useEffect(() => {
        const stored = localStorage.getItem("personalTasksGroupBy") as GroupByOption | null
        if (stored && ["status", "priority", "due_date"].includes(stored)) {
            setGroupBy(stored)
        }
    }, [])

    useEffect(() => {
        localStorage.setItem("personalTasksGroupBy", groupBy)
    }, [groupBy])

    // fetch from api
    useEffect(() => {
        const u = new URL(route("api.tasks.index"), window.location.origin);
        u.searchParams.set("mode", "personal");
        Object.entries(taskFilter).forEach(([key, val]) => {
            if (val !== undefined && val.toString() !== "all") {
                u.searchParams.set(key.toString(), val.toString());
            }
        });

        setIsLoading(true)
        fetch(u)
            .then((res) => res.json())
            .then((response) => {
                setTasks(response.data)
            })
            .catch((err) => {
                console.error("Error fetching tasks:", err)
            })
            .finally(() => setIsLoading(false))
    }, [taskFilter])

    useEffect(() => {
        const intervals: Record<string, NodeJS.Timeout> = {}

        Object.keys(countdowns).forEach((taskId) => {
            const countdown = countdowns[taskId]
            if (countdown.active && countdown.timeLeft > 0) {
                intervals[taskId] = setInterval(() => {
                    setCountdowns((prev) => {
                        const current = prev[taskId]
                        if (current.timeLeft <= 0.5) {
                            console.log(`[v0] Task ${taskId} moved to submitted status`)
                            return { ...prev, [taskId]: { active: false, timeLeft: 0 } }
                        }
                        return { ...prev, [taskId]: { ...current, timeLeft: current.timeLeft - 0.1 } }
                    })
                }, 100)
            }
        })

        return () => {
            Object.values(intervals).forEach(clearInterval)
        }
    }, [countdowns])

    const updateTaskCount = (taskId: string, increment: boolean) => {
        setTaskCounts((prev) => {
            const task = tasks.find((t) => t.id === taskId)
            if (!task || task.target_count === null) return prev

            const currentCount = prev[taskId] ?? task.current_count ?? 0
            const newCount = increment ? currentCount + 1 : Math.max(0, currentCount - 1)

            if (newCount === task.target_count && task.status !== "submitted") {
                setCountdowns((prevCountdowns) => ({
                    ...prevCountdowns,
                    [taskId]: { active: true, timeLeft: 3 },
                }))
                setTimeout(() => {
                    handleStatusChange(taskId, "submitted")
                }, 3000);
            }

            // << call the debounced API updater >>
            handleCountUpdateDebounce(taskId, newCount);

            return { ...prev, [taskId]: newCount }
        })
    }

    const getCurrentCount = (task: any) => {
        return taskCounts[task.id] ?? task.current_count
    }

    const groupedTasks = useMemo(() => {
        if (groupBy === "status") {
            return Object.keys(TASK_STATUSES).reduce(
                (acc, statusKey) => {
                    const statusTasks = tasks.filter((task) => task.status === statusKey)
                    if (statusTasks.length > 0) {
                        acc.push({
                            key: statusKey,
                            label: TASK_STATUSES[statusKey as keyof typeof TASK_STATUSES],
                            color: getStatusColor(statusKey as TaskStatusKey) as string,
                            tasks: statusTasks,
                        })
                    }
                    return acc
                },
                [] as Array<{ key: string; label: string; color: string; tasks: Task[] }>,
            )
        }

        if (groupBy === "priority") {
            const order = Object.keys(TASK_PRIORITIES) as TaskPriorityKey[]
            return order.reduce((acc, p) => {
                const priorityTasks = tasks.filter((t) => t.priority === p)
                if (priorityTasks.length > 0) {
                    acc.push({
                        key: p,
                        label: TASK_PRIORITIES[p],
                        color: priorityColors[p],
                        tasks: priorityTasks,
                    })
                }
                return acc
            }, [] as Array<{ key: string; label: string; color: string; tasks: Task[] }>)
        }

        // groupBy due_date
        const map = new Map<string, { label: string; color: string; dateValue: number; tasks: Task[] }>()
        tasks.forEach((task) => {
            let key = "no_due_date"
            let label = "No Due Date"
            let dateVal = Number.POSITIVE_INFINITY
            let color = "bg-gray-100"

            if (task.due_date) {
                const date = new Date(task.due_date)
                key = date.toISOString().slice(0, 10)
                label = formatDate(task.due_date)
                dateVal = date.getTime()
            }

            if (!map.has(key)) {
                map.set(key, { label, color: color, dateValue: dateVal, tasks: [] })
            }
            map.get(key)!.tasks.push(task)
        })

        return Array.from(map.entries())
            .map(([k, v]) => ({ key: k, label: v.label, color:v.color, tasks: v.tasks, dateValue: v.dateValue }))
            .sort((a, b) => a.dateValue - b.dateValue)
    }, [groupBy, tasks])

    const getPriorityBadge = (priority: TaskPriorityKey) => {
        const colors = priorityColors
        return <Badge className={colors[priority]}>{TASK_PRIORITIES[priority]}</Badge>
    }

    const onNavigateToView = (taskId: Number) => {
        router.visit(route('tasks.show', { task: taskId }))
    }

    const onNavigateToEdit = (taskId: Number) => {
        router.visit(route('tasks.edit', { task: taskId }))
    }

    const onNavigateToStatusChange = (task: Task) => {
        setSelectedTask(task);
        setStatusModalOpen(true);
    }

    const onToggleFlag = (task: Task) => {
        router.post(route('tasks.toggle-flag', task.id), {}, {
            preserveScroll: true,
            onSuccess: () => {
                setTaskFilter({ ...taskFilter });
            },
            onError: () => {
                toast.error('Something went wrong');
            },
        })
    }

    const dueDateColumn = (task: Task) => {
        if (task.due_date === undefined || task.due_date === null) return;

        const skip_status: TaskStatusKey[] = ["cancelled", "completed", "on_hold"];
        if (skip_status.includes(task.status)) {
            return (
                <>
                    <Calendar className="h-3 w-3" />
                    {formatDate(task.due_date)}
                </>
            );
        }

        const today = new Date();
        const due = new Date(task.due_date);

        // normalize both dates to midnight
        today.setHours(0, 0, 0, 0);
        due.setHours(0, 0, 0, 0);

        const diffInMs = today.getTime() - due.getTime();
        const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

        if (diffInDays === 0) {
            return <Badge className="bg-red-200 text-red-600">Today</Badge>;
        } else if (diffInDays > 0) {
            return <Badge className="bg-red-600">{diffInDays} day{diffInDays > 1 ? "s" : ""} Overdue</Badge>;
        } else {
            return (
                <>
                    <Calendar className="h-3 w-3" />
                    {formatDate(task.due_date)}
                </>
            );
        }
    };

    const [payload_status, setPayloadStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
    const handleStatusChange = (taskId: string, newStatus: TaskStatusKey) => {
        if (payload_status === "submitting") return;

        // Save scroll position before submitting the request
        const scrollPosition = window.scrollY;
        sessionStorage.setItem('scrollPosition', String(scrollPosition));

        setPayloadStatus("submitting");

        router.post(route('tasks.change-status', taskId), { status: newStatus }, {
            onSuccess: () => {
                setTaskFilter({ ...taskFilter });
                setPayloadStatus("success");
                setStatusModalOpen(false);
            },
            onError: (errors) => {
                toast.error('Something went wrong');
                setPayloadStatus("error");
            },
            onFinish: () => {
                // Restore scroll position after successful status change
                const savedScrollPosition = sessionStorage.getItem('scrollPosition');
                if (savedScrollPosition) {
                    window.scrollTo(0, parseInt(savedScrollPosition, 10)); // Restore scroll position
                }

                setPayloadStatus("idle");
            }
        })
    }


    // 1) one stable debounced function
    const handleCountUpdateDebounce = useMemo(
        () =>
            debounce(async (taskId: string, newCount: number) => {
                const token = document
                    .querySelector('meta[name="csrf-token"]')
                    ?.getAttribute("content");

                try {
                    const res = await fetch(route("tasks.change-count", taskId), {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "X-CSRF-TOKEN": token || "",
                        },
                        body: JSON.stringify({ count: newCount }),
                    });

                    await res.json();
                    // trigger any refresh/filter update you need
                    setTaskFilter((f) => ({ ...f }));
                } catch (err) {
                    console.error("Error fetching tasks:", err);
                    toast.error("Something went wrong");
                }
            }, 1000),
        [] // created once
    );

    // optional: cancel pending debounced calls on unmount
    useEffect(() => {
        return () => {
            handleCountUpdateDebounce.cancel?.();
        };
    }, [handleCountUpdateDebounce]);

    const getSmartAction = (task: Task) => {
        const smartActionExcludedStatues: TaskStatusKey[] = ['cancelled', 'on_hold', 'completed']
        if (smartActionExcludedStatues.includes(task.status)) {
            return null;
        }

        if (task.status === 'in_progress' && task.target_count !== null && task.current_count !== null && task.current_count < task.target_count) {
            return (
                <div className="space-y-2">
                    <div hidden={countdowns[task.id]?.active} className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-6 w-6 p-0 bg-transparent"
                            onClick={() => updateTaskCount(task.id, false)}
                            disabled={getCurrentCount(task) <= 0}
                        >
                            <Minus className="h-3 w-3" />
                        </Button>
                        <span className="text-sm font-medium min-w-[60px] text-center">
                            {getCurrentCount(task)} / {task.target_count}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-6 w-6 p-0 bg-transparent"
                            onClick={() => updateTaskCount(task.id, true)}
                            disabled={getCurrentCount(task) >= task.target_count}
                        >
                            <Plus className="h-3 w-3" />
                        </Button>
                    </div>
                    {countdowns[task.id]?.active && (
                        <div className="space-y-1">
                            <div className="text-xs text-center text-muted-foreground">
                                Moving to submitted in {Math.ceil(countdowns[task.id].timeLeft)}s
                            </div>
                            <div className="w-full bg-muted rounded-full h-1.5">
                                <div
                                    className="bg-primary h-1.5 rounded-full transition-all duration-100 ease-linear"
                                    style={{
                                        width: `${((3 - countdowns[task.id].timeLeft) / 3) * 100}%`,
                                    }}
                                />
                            </div>
                        </div>
                    )}
                </div>
            );
        }

        const nextStatus = NEXT_TASK_STATUSES[task.status];
        if (nextStatus !== undefined && nextStatus.length > 0) {

            if (
                (['submitted', 'in_qa'].includes(task.status) && !can('tasks.perform_qa'))
                || (task.status === 'in_review' && !can('tasks.perform_review'))
            ) {
                return null;
            }

            const nextLabel = task.status === 'in_qa' && nextStatus[0] === 'in_review' ? 'Approved' : TASK_STATUSES[nextStatus[0]];
            return (
                <Button size="sm" variant="outline" onClick={() => { handleStatusChange(task.id, nextStatus[0]) }}>
                    Mark as {nextLabel}
                </Button>
            );
        }
    }

    return (
        <>
            <TaskFilters
                departments={departments ?? []}
                taskFilter={taskFilter}
                setTaskFilter={setTaskFilter}
                taskTypes={taskTypes ?? []}
                personalFilters={!withAssignee}
            />
            <div className="flex justify-end m-3 mt-6">
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    Group by
                    <select
                        className="border rounded-md px-2 py-1 text-sm bg-background"
                        value={groupBy}
                        onChange={(e) => setGroupBy(e.target.value as GroupByOption)}
                    >
                        <option value="status">Status</option>
                        <option value="priority">Priority</option>
                        <option value="due_date">Due Date</option>
                    </select>
                </label>
            </div>
            <Card className="mt-3">
                <CardContent className="p-0">
                    {isLoading && <IndeterminateBar />}
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Task</TableHead>
                                <TableHead>Client</TableHead>
                                {withAssignee && (<TableHead>Assignee</TableHead>)}
                                <TableHead>Priority</TableHead>
                                <TableHead>Due Date</TableHead>
                                <TableHead className="w-[200px] text-center">Actions</TableHead>
                                <TableHead></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {groupedTasks.map((group, groupIndex) => (
                                <React.Fragment key={`header-${group.key}`}>
                                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                                        <TableCell colSpan={7} className={group.color + " border-t-2 border-b-0 font-medium py-3"}>
                                            <div className="flex items-center gap-3">
                                                <Badge variant="outline" className="bg-background">
                                                    {group.label}
                                                </Badge>
                                                <span className="text-sm text-muted-foreground">
                                                    ({group.tasks.length} task{group.tasks.length !== 1 ? "s" : ""})
                                                </span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                    {group.tasks.map((task, taskIndex) => (
                                        <TableRow
                                            key={task.id}
                                            className={`hover:bg-muted/50 ${taskIndex === group.tasks.length - 1 && groupIndex !== groupedTasks.length - 1 ? "border-b-2 border-muted" : ""}`}
                                        >
                                            <TableCell>
                                                <div className="space-y-1">
                                                    <span onClick={() => onNavigateToEdit(task.id)}>
                                                        <div className="flex items-center font-medium text-foreground hover:text-primary cursor-pointer max-w-xs">
                                                            {task.qa_status === 'approved' && (<Check className="w-4 h-4 mr-2 text-emerald-500 shrink-0" />)}
                                                            {task.qa_status === 'rework' && (<ShieldClose className="w-4 h-4 mr-2 text-red-500 shrink-0" />)}
                                                            {task.is_flagged && (<Flag className="w-4 h-4 mr-2 text-red-500 shrink-0" />)}
                                                            <span className="overflow-hidden text-ellipsis">{task.title}</span>
                                                        </div>
                                                    </span>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <span>ID: {getDisplayTaskId(task.id)}</span> |
                                                        <span>{task.type?.name}</span>
                                                        {task.attachments_count && task.attachments_count > 0 && (
                                                            <div className="flex items-center gap-1">
                                                                <Paperclip className="h-3 w-3" />
                                                                {task.attachments_count}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1 text-sm">
                                                    {task.client?.name}
                                                </div>
                                            </TableCell>
                                            {withAssignee && (
                                                <TableCell className="text-sm">
                                                    {task.assignee?.name}
                                                    {task.assigned_by && task.assigned_by_id != task.assignee_id && (
                                                        <span className="ml-1 text-xs text-muted-foreground"><br/>by {task.assigned_by.name}</span>
                                                    )}
                                                </TableCell>
                                            )}
                                            <TableCell>{getPriorityBadge(task.priority)}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1 text-sm">
                                                    {dueDateColumn(task)}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="space-y-1 flex justify-center">
                                                    {getSmartAction(task)}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <DropdownMenu open={menuOpenId === task.id} onOpenChange={(open) => setMenuOpenId(open ? task.id : undefined)}>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="sm">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => onNavigateToView(task.id)}>
                                                            <Eye className="h-4 w-4 mr-2" /> View
                                                        </DropdownMenuItem>

                                                        <DropdownMenuItem onClick={() => onNavigateToEdit(task.id)}>
                                                            <Edit className="h-4 w-4 mr-2" /> Edit
                                                        </DropdownMenuItem>

                                                        <DropdownMenuItem
                                                            onSelect={(e) => {
                                                                e.preventDefault()
                                                                setMenuOpenId(undefined)
                                                                onNavigateToStatusChange(task)
                                                            }}
                                                            hidden={(
                                                                (['submitted', 'in_qa'].includes(task.status) && !can('tasks.perform_qa'))
                                                                || (task.status === 'in_review' && !can('tasks.perform_review'))
                                                            )}
                                                        >
                                                            <Edit className="h-4 w-4 mr-2" /> Change Status
                                                        </DropdownMenuItem>

                                                        <DropdownMenuItem
                                                            onSelect={(e) => {
                                                                e.preventDefault()
                                                                setMenuOpenId(undefined)
                                                                onToggleFlag(task)
                                                            }}
                                                            hidden={!can('tasks.flag_task')}
                                                        >
                                                            <Flag className="h-4 w-4 mr-2" /> {task.is_flagged ? 'Remove Flag' : 'Flag for Review'}
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </React.Fragment>
                            ))}

                            {tasks.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center text-sm text-gray-500">No tasks at the moment.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <TaskStatusDialog
                task={selectedTask}
                modalOpen={statusModalOpen}
                setModelOpen={setStatusModalOpen}
                handleStatusChange={handleStatusChange}
            />
        </>
    )
}
