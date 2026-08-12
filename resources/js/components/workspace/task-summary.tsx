import { Task } from "@/types/task"
import { getStatusColor, TASK_STATUSES, TaskStatusKey } from "@/types/taskenums"

interface TaskSummaryProps {
    tickets: Task[]
}

export function TaskSummary({ tickets }: TaskSummaryProps) {
    return (
        <div className="grid grid-cols-8 gap-4 mb-6">
            {
                Object.entries(TASK_STATUSES).map(([key, label]) => (
                    <div key={key} className="bg-white/90 dark:bg-gray-900 rounded-lg p-3 shadow-sm flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-medium text-muted-foreground">{label}</h3>
                            <p className="text-2xl font-bold">{tickets.filter((ticket) => ticket.status === key as TaskStatusKey).length}</p>
                        </div>
                        <div className={`h-4 w-4 rounded-full flex items-center justify-center mb-auto ${getStatusColor(key as TaskStatusKey)}`}>
                            {/* <Info /> */}
                        </div>
                    </div>
                ))
            }
        </div>
    )
}
