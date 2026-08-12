<?php

namespace App\Observers;

use App\Models\Task;
use App\Models\Logs\TaskStatusLog;
use Illuminate\Support\Facades\Auth;

class TaskObserver
{
    public function updating(Task $task): void
    {
        $statusChanged = $task->isDirty('status');
        $countChanged  = $task->isDirty('current_count');

        if (!$statusChanged && !$countChanged) {
            return;
        }

        // Trigger the pause logic only if the new status is 'in_progress'
        if ($statusChanged && $task->status === 'in_progress') {
            $this->pauseOtherRunningTasks($task);
        }

        // Create the primary log for the current update
        TaskStatusLog::create([
            'task_id'       => $task->id,
            'old_status'    => $statusChanged ? $task->getOriginal('status') : null,
            'new_status'    => $statusChanged ? $task->status : null,
            'old_count'     => $countChanged  ? $task->getOriginal('current_count') : null,
            'new_count'     => $countChanged  ? $task->current_count : null,
            'target_count'  => $task->target_count,
            'changed_by'    => Auth::id() ?? $task->assignee_id ?? 0,
            'trigger_source' => $statusChanged ? 'manual' : 'count_increment',
        ]);
    }

    protected function pauseOtherRunningTasks(Task $task): void
    {
        $runningTasks = Task::where('assignee_id', $task->assignee_id)
            ->where('id', '!=', $task->id)
            ->where(function ($query) {
                $query->where('status', 'in_progress')
                      ->orWhereHas('statusLogs', function ($sub) {
                          $sub->whereRaw('id IN (SELECT MAX(id) FROM task_status_logs GROUP BY task_id)')
                              ->where('new_status', 'in_progress');
                      });
            })
            ->get();
        foreach ($runningTasks as $runningTask) {
            TaskStatusLog::create([
                'task_id'        => $runningTask->id,
                'old_status'     => 'in_progress',
                'new_status'     => 'assigned',
                'changed_by'     => Auth::id() ?? 0,
                'trigger_source' => 'system_auto_pause',
            ]);

            if ($runningTask->status !== 'assigned') {
                $runningTask->status = 'assigned';
                $runningTask->saveQuietly();
            }
        }
    }
}
