import { getStatusColor, NEXT_TASK_STATUSES, TASK_STATUSES, TaskStatusKey } from "@/types/taskenums"
import { Badge } from "../ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import { Button } from "../ui/button"
import { Task } from "@/types/task"
import { useState } from "react"

interface TaskStatusDialogProps {
    task?: Task;
    modalOpen: boolean;
    setModelOpen: (open: boolean) => void;
    handleStatusChange: (taskId: string, newStatus: TaskStatusKey) => void;
}

export default function TaskStatusDialog({ task, modalOpen, setModelOpen, handleStatusChange }: TaskStatusDialogProps) {

    const [newStatus, setNewStatus] = useState<string>(task?.status || '');
    if (!task) return null;

    return (
        <>
            <Dialog open={modalOpen} onOpenChange={setModelOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Change Task Status</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium text-foreground mb-2 block">
                                Current Status:{" "}
                                <Badge variant="outline" className={getStatusColor(task.status)}>
                                    {TASK_STATUSES[task.status]}
                                </Badge>
                            </label>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground mb-2 block">New Status</label>
                            <Select value={newStatus} onValueChange={setNewStatus}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select new status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem key={task.status} value={task.status}>
                                        {TASK_STATUSES[task.status]}
                                    </SelectItem>
                                    {Object.entries(NEXT_TASK_STATUSES[task.status] ?? ['assigned']).map(([key, label]) => (
                                        <SelectItem key={key} value={label}>
                                            {TASK_STATUSES[label]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex justify-end gap-2 pt-4">
                            <Button
                                variant="outline"
                                onClick={() => setModelOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={() => { handleStatusChange(task.id, newStatus as TaskStatusKey) }}
                                disabled={!newStatus || newStatus === task.status}
                            >
                                Update Status
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}