import React from "react";
import { User, Briefcase, GripVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Task } from "@/types/task";
import { priorityColors, TASK_PRIORITIES } from "@/types/taskenums";
import { router } from "@inertiajs/react";
import { getDisplayTaskId } from "@/lib/task-util";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

interface TaskCardProps {
    task: Task;
    view: "projects" | "users" | "status";
    footer?: React.ReactNode;
}

export function TaskCard({ task, view, footer }: TaskCardProps) {
    // 1. Initialize DND hooks
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: task.id,
    });

    // 2. Apply transformations for the drag animation
    const style = {
        transform: CSS.Translate.toString(transform),
        zIndex: isDragging ? 999 : undefined,
        opacity: isDragging ? 0.4 : 1,
    };

    // Function to open ticket
    const openTicket = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent drag initialization on click
        router.visit(route('tasks.show', task.id));
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className={`group relative rounded-md border bg-card p-2.5 text-card-foreground shadow-sm hover:shadow-md transition-shadow touch-none cursor-grab active:cursor-grabbing ${isDragging ? "border-primary ring-2 ring-primary/20" : ""
                }`}
        >
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                    <Badge
                        variant="outline"
                        className="text-[10px] h-5 px-1.5 py-0 cursor-pointer hover:bg-muted font-mono"
                        onClick={openTicket}
                    >
                        {getDisplayTaskId(task.id)}
                    </Badge>
                    <div className="flex items-center text-[10px] font-medium text-muted-foreground uppercase">
                        {task.type?.name}
                    </div>
                </div>

                <h3 className="text-sm font-semibold leading-tight text-balance">
                    {task.title}
                </h3>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1">
                    {view === "projects" ? (
                        <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span className="truncate max-w-[100px]">{task.assignee?.name}</span>
                        </div>
                    ) : view === "status" ? (
                        <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span className="truncate max-w-[100px]">{task.assignee?.name}</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1">
                            <Briefcase className="h-3 w-3" />
                            <span className="truncate max-w-[100px]">{task.client?.name}</span>
                        </div>
                    )}

                    <span
                        className={`inline-block px-1.5 py-0.5 text-[10px] font-bold rounded border uppercase ${priorityColors[task.priority]}`}
                    >
                        {TASK_PRIORITIES[task.priority]}
                    </span>
                </div>
            </div>

            {/* Drag Handle Indicator (Visible on hover) */}
            <div className="absolute top-1/2 -left-1 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                <GripVertical className="h-4 w-4 text-muted-foreground/40" />
            </div>

            {footer && (
                <div
                    className="mt-3 border-t pt-2"
                    onPointerDown={(e) => e.stopPropagation()} // Vital: Prevents dragging when interacting with footer buttons
                >
                    {footer}
                </div>
            )}
        </div>
    );
}
