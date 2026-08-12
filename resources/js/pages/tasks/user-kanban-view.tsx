import React, { useEffect, useMemo, useState } from "react";
import { Task } from "@/types/task";
import { KanbanBoard } from "@/components/workspace/kanban-board";
import { NEXT_TASK_STATUSES, TASK_STATUSES, TaskStatusKey } from "@/types/taskenums";
import { debounce, uniq } from "lodash";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Eye, Edit, MoreHorizontal, Minus, Plus } from "lucide-react";
import { router } from "@inertiajs/react";
import TaskStatusDialog from "@/components/workspace/task-status-dialog";
import { toast } from "sonner";
import useAuth from "@/hooks/use-auth";
import { DragEndEvent } from "@dnd-kit/core";

export default function UserKanbanView() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [taskFilter, setTaskFilter] = useState({
        status: "all", priority: "all", client: undefined, department: undefined, task_type: undefined, date_range: undefined,
    });
    const { can } = useAuth();
    const [taskCounts, setTaskCounts] = useState<Record<string, number>>({});
    const [countdowns, setCountdowns] = useState<Record<string, { active: boolean; timeLeft: number }>>({});
    const [menuOpenId, setMenuOpenId] = useState<string>();
    const [selectedTask, setSelectedTask] = useState<Task>();
    const [statusModalOpen, setStatusModalOpen] = useState<boolean>(false);
    const [payloadStatus, setPayloadStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

    useEffect(() => {
        const u = new URL(route("api.tasks.index"), window.location.origin);
        u.searchParams.set("mode", "personal");
        Object.entries(taskFilter).forEach(([k, v]) => {
            if (v !== undefined && v !== "all") u.searchParams.set(k, v.toString());
        });
        fetch(u).then((r) => r.json()).then((res) => setTasks(res.data)).catch((e) => console.error(e));
    }, [taskFilter]);

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over) return;

        const taskId = active.id as string;
        const newStatus = over.id as TaskStatusKey;
        const task = tasks.find((t) => t.id === taskId);
        if (!task || task.status === newStatus) return;

        // Workflow Permissions
        if (newStatus === 'submitted') {
            // Allowed for everyone
        } else if (['in_qa', 'in_review'].includes(newStatus)) {
            if (!can('tasks.perform_qa')) {
                toast.error("Only QA or Heads can move tasks to Validation/Review.");
                return;
            }
        } else if (newStatus === 'completed') {
            if (!can('tasks.perform_review')) {
                toast.error("Only Lead/Head can approve and complete tasks.");
                return;
            }
        }

        const originalTasks = [...tasks];
        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));

        router.post(route("tasks.change-status", taskId), { status: newStatus }, {
            preserveScroll: true,
            onError: () => {
                setTasks(originalTasks);
                toast.error("Failed to update status.");
            },
        });
    };

    const handleStatusChange = (taskId: string, newStatus: TaskStatusKey) => {
        if (payloadStatus === "submitting") return;
        setPayloadStatus("submitting");
        router.post(route("tasks.change-status", taskId), { status: newStatus }, {
            onSuccess: () => { setTaskFilter((p) => ({ ...p })); setStatusModalOpen(false); },
            onError: () => toast.error("Something went wrong"),
            onFinish: () => setPayloadStatus("idle"),
        });
    };

    const handleCountUpdateDebounce = useMemo(() => debounce(async (taskId: string, newCount: number) => {
        const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
        try {
            await fetch(route("tasks.change-count", taskId), {
                method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token || "" },
                body: JSON.stringify({ count: newCount }),
            });
            setTaskFilter((f) => ({ ...f }));
        } catch (err) { toast.error("Error updating count"); }
    }, 1000), []);

    const updateTaskCount = (taskId: string, increment: boolean) => {
        setTaskCounts((prev) => {
            const task = tasks.find((t) => t.id === taskId);
            if (!task || task.target_count === null) return prev;
            const currentCount = prev[taskId] ?? task.current_count ?? 0;
            const newCount = increment ? currentCount + 1 : Math.max(0, currentCount - 1);

            if (newCount === task.target_count && task.status !== "submitted") {
                setCountdowns(p => ({ ...p, [taskId]: { active: true, timeLeft: 3 } }));
                setTimeout(() => handleStatusChange(taskId, "submitted"), 3000);
            }
            handleCountUpdateDebounce(taskId, newCount);
            return { ...prev, [taskId]: newCount };
        });
    };

    const getSmartAction = (task: Task) => {
        if (['cancelled', 'on_hold', 'completed'].includes(task.status)) return null;

        const currentCount = taskCounts[task.id] ?? task.current_count;
        if (task.status === 'in_progress' && task.target_count !== null && currentCount !== null && currentCount < task.target_count) {
            return (
                <div className="space-y-2">
                    <div hidden={countdowns[task.id]?.active} className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="h-6 w-6 p-0 bg-transparent" onClick={(e) => { e.stopPropagation(); updateTaskCount(task.id, false); }} disabled={currentCount <= 0}><Minus className="h-3 w-3" /></Button>
                        <span className="text-sm font-medium min-w-[60px] text-center">{currentCount} / {task.target_count}</span>
                        <Button variant="outline" size="sm" className="h-6 w-6 p-0 bg-transparent" onClick={(e) => { e.stopPropagation(); updateTaskCount(task.id, true); }} disabled={currentCount >= task.target_count}><Plus className="h-3 w-3" /></Button>
                    </div>
                    {countdowns[task.id]?.active && (
                        <div className="space-y-1">
                            <div className="text-xs text-center text-muted-foreground">Submitting in {Math.ceil(countdowns[task.id].timeLeft)}s</div>
                            <div className="w-full bg-muted rounded-full h-1.5"><div className="bg-primary h-1.5 rounded-full transition-all duration-100 ease-linear" style={{ width: `${((3 - countdowns[task.id].timeLeft) / 3) * 100}%` }} /></div>
                        </div>
                    )}
                </div>
            );
        }

        const nextStatusList = NEXT_TASK_STATUSES[task.status];
        if (nextStatusList?.length > 0) {
            const next = nextStatusList[0];
            // Permission Logic for Smart Buttons
            if (next === 'submitted') { /* Allowed */ }
            else if (['in_qa', 'in_review'].includes(next) && !can('tasks.perform_qa')) return null;
            else if (next === 'completed' && !can('tasks.perform_review')) return null;

            const nextLabel = (task.status === 'in_qa' && next === 'in_review') ? 'Approved' : TASK_STATUSES[next];
            return <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); handleStatusChange(task.id, next); }}>Mark as {nextLabel}</Button>;
        }
        return null;
    };

    const renderCardFooter = (task: Task) => (
        <div className="flex items-start justify-between gap-2">
            <div className="flex-1">{getSmartAction(task)}</div>
            <DropdownMenu open={menuOpenId === task.id} onOpenChange={(open) => setMenuOpenId(open ? task.id : undefined)}>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => router.visit(route("tasks.show", { task: task.id }))}><Eye className="h-4 w-4 mr-2" /> View</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.visit(route("tasks.edit", { task: task.id }))}><Edit className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                    <DropdownMenuItem
                        onSelect={(e) => { e.preventDefault(); setMenuOpenId(undefined); setSelectedTask(task); setStatusModalOpen(true); }}
                        hidden={['in_qa', 'in_review', 'completed'].includes(task.status) && !can('tasks.perform_qa')}
                    ><Edit className="h-4 w-4 mr-2" /> Change Status</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );

    const order: TaskStatusKey[] = ["assigned", "in_progress", "submitted", "in_qa", "in_review", "completed", "on_hold", "cancelled"];
    const grouped = order.map(status => ({ key: status, title: TASK_STATUSES[status], tasks: tasks.filter(t => t.status === status) }));

    return (
        <>
            <div className="flex-1 overflow-x-auto">
                <KanbanBoard view="status" groupedTasks={grouped} renderCardFooter={renderCardFooter} onDragEnd={handleDragEnd} />
            </div>
            <TaskStatusDialog task={selectedTask} modalOpen={statusModalOpen} setModelOpen={setStatusModalOpen} handleStatusChange={handleStatusChange} />
        </>
    );
}
