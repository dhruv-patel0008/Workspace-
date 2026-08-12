import React from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Task } from "@/types/task";
import { TASK_STATUSES } from "@/types/taskenums";
import { TaskCard } from "./task-card";
import {
    DndContext,
    closestCorners,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
    useDroppable
} from '@dnd-kit/core';

// --- Droppable Column Wrapper ---
function DroppableColumn({ id, children, className }: { id: string; children: React.ReactNode; className: string }) {
    const { setNodeRef, isOver } = useDroppable({ id });
    return (
        <div
            ref={setNodeRef}
            className={`${className} transition-colors ${isOver ? 'bg-primary/5 ring-2 ring-primary/20 ring-inset rounded-lg' : ''}`}
        >
            {children}
        </div>
    );
}

// Define a type for your Client data
interface Client {
    id: number;
    name: string;
    accent_color?: string;
}

// Define a type for User data
interface User {
    id: number;
    name: string;
    accent_color?: string;
}

interface KanbanBoardProps {
    view: "projects" | "users" | "status"
    tasks?: Task[]
    groupedTasks?: {
        key: string
        title: string
        tasks: Task[]
    }[]
    clients?: Client[]
    users?: User[]
    showEmptyColumns?: boolean
    renderCardFooter?: (task: Task) => React.ReactNode
    onDragEnd?: (event: DragEndEvent) => void; // New prop for handling drops
}

export function KanbanBoard({
    view,
    tasks = [],
    groupedTasks,
    clients = [],
    users = [],
    showEmptyColumns = false,
    renderCardFooter,
    onDragEnd
}: KanbanBoardProps) {

    // Configure sensors to allow clicking buttons/menus without accidentally dragging
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    );

    /* -----------------------------------------------------------
     * 1.  STATUS VIEW (Drag and Drop Enabled)
     * ----------------------------------------------------------- */
    if (groupedTasks && groupedTasks.length) {
        return (
            <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragEnd={onDragEnd}
            >
                <div className="overflow-x-auto overflow-y-auto max-h-screen pb-5">
                    {/* Sticky headers */}
                    <div className="sticky top-0 z-20 flex gap-4 pb-2">
                        {groupedTasks.map((col) => (
                            <div key={`header-${col.key}`} className="flex-shrink-0 w-70">
                                <Card className="p-0">
                                    <CardHeader className="p-4">
                                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                                            <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs">
                                                {col.title.charAt(0).toUpperCase()}
                                            </span>
                                            {col.title}
                                            <span className="ml-auto text-sm text-muted-foreground">
                                                {col.tasks.length}
                                            </span>
                                        </CardTitle>
                                    </CardHeader>
                                </Card>
                            </div>
                        ))}
                    </div>

                    {/* Cards under each column (Droppable) */}
                    <div className="flex gap-4 mt-4">
                        {groupedTasks.map((col) => (
                            <DroppableColumn
                                key={`col-${col.key}`}
                                id={col.key}
                                className="flex-shrink-0 w-70 space-y-2 px-2 min-h-[200px]"
                            >
                                {col.tasks.map((task) => (
                                    <TaskCard key={task.id} task={task} view={view} footer={renderCardFooter?.(task)} />
                                ))}
                            </DroppableColumn>
                        ))}
                    </div>
                </div>
            </DndContext>
        )
    }

    /* -----------------------------------------------------------
     * 2.  PROJECTS / USERS VIEW (Original Layout Preserved)
     * ----------------------------------------------------------- */

    const filteredClients = showEmptyColumns
        ? clients
        : clients.filter(client => tasks.some(task => task.client_id === client.id));

    const filteredUsers = showEmptyColumns
        ? users
        : users.filter(user => tasks.some(task => task.assignee_id === user.id));

    const projectColumns = filteredClients.map((client) => ({
        id: client.id,
        name: client.name,
        color: client.accent_color,
    }));

    const userColumns = filteredUsers.map((user) => ({
        id: user.id,
        name: user.name,
        color: user.accent_color,
    }));

    const columns = view === "projects" ? projectColumns : userColumns;

    const getTicketCountForColumn = (columnId: number) => {
        return tasks.filter((t) =>
            view === "projects" ? t.client_id === columnId : t.assignee_id === columnId
        ).length;
    };

    const getTicketsForColumnAndStatus = (columnId: number, status: string) => {
        return tasks.filter(
            (ticket) =>
                ticket.status === status &&
                (view === "projects" ? ticket.client_id === columnId : ticket.assignee_id === columnId)
        );
    };

    return (
        <div className="overflow-x-auto overflow-y-auto max-h-screen">
            <div className="sticky top-0 z-20 flex gap-4 pb-2">
                {columns.map((column) => {
                    const ticketCount = getTicketCountForColumn(column.id);
                    return (
                        <div key={`header-${column.id}`} className="flex-shrink-0 w-80">
                            <Card className={`p-0 ${ticketCount === 0 ? 'opacity-60 border-dashed' : ''}`}>
                                <CardHeader className="p-4">
                                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                                        {view === "projects" ? (
                                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: column.color ?? "" }} />
                                        ) : (
                                            <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs">
                                                {column.name?.charAt(0)}
                                            </span>
                                        )}
                                        {column.name}
                                        <span className={`ml-auto text-sm ${ticketCount === 0 ? 'text-muted-foreground/60' : 'text-muted-foreground'}`}>
                                            {ticketCount}
                                        </span>
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                        </div>
                    );
                })}
            </div>

            <div className="flex flex-col gap-6 mt-4">
                {Object.entries(TASK_STATUSES).map(([status, label]) => (
                    <div key={status} className="flex gap-4">
                        {columns.map((column) => {
                            const columnTickets = getTicketsForColumnAndStatus(column.id, status);
                            const totalColumnTickets = getTicketCountForColumn(column.id);

                            return (
                                <div key={`${column.id}-${status}`} className="flex-shrink-0 w-80">
                                    <div className="px-2 pb-2">
                                        <h3 className={`text-sm font-medium flex items-center mb-2 ${totalColumnTickets === 0 ? 'text-muted-foreground/60' : 'text-muted-foreground'}`}>
                                            {label}
                                            <span className={`ml-auto text-xs ${totalColumnTickets === 0 ? 'text-muted-foreground/60' : ''}`}>
                                                {columnTickets.length}
                                            </span>
                                        </h3>
                                        {columnTickets.length > 0 ? (
                                            <div className="space-y-2">
                                                {columnTickets.map((ticket) => (
                                                    <TaskCard key={ticket.id} task={ticket} view={view} footer={renderCardFooter?.(ticket)} />
                                                ))}
                                            </div>
                                        ) : totalColumnTickets === 0 ? (
                                            <div className="text-center py-4 text-muted-foreground/60 text-xs border border-dashed rounded-lg">
                                                No tickets
                                            </div>
                                        ) : (
                                            <div className="h-2"></div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>

            {columns.length === 0 && (
                <div className="flex items-center justify-center h-32 text-muted-foreground">
                    {view === "projects" ? "No clients with tickets found" : "No users with tickets found"}
                </div>
            )}
        </div>
    );
}
