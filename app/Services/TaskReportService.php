<?php

namespace App\Services;

use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Auth;

class TaskReportService
{
    public function getChecklistData(Request $request)
    {
        $query = Task::query()
            ->with(['type', 'type.department', 'assignee', 'assignedBy', 'client', 'parent', 'dependsOn', 'approver', 'qaReviewer'])
            ->join('clients', 'clients.id', '=', 'tasks.client_id')
            ->join('users as assignees', 'assignees.id', '=', 'tasks.assignee_id')
            ->select(
                'tasks.*'
            )
            ->selectRaw(
                'CASE
                    WHEN tasks.status = "completed" or tasks.status = "cancelled"
                    THEN NULL
                    ELSE tasks.due_date
                 END AS due_date'
            )
            ->when($request->filled('status'), fn($q) => $q->where('tasks.status', $request->query('status')))
            ->when($request->filled('priority'), fn($q) => $q->where('tasks.priority', $request->query('priority')))
            ->when($request->filled('taskType'), fn($q) => $q->where('tasks.type_id', $request->integer('taskType')))
            ->when($request->filled('client'), fn($q) => $q->where('tasks.client_id', $request->integer('client')))
            ->when($request->filled('assignee'), fn($q) => $q->where('tasks.assignee_id', $request->integer('assignee')))
            ->when($request->filled('q'), function ($q) use ($request) {
                $term = '%' . str_replace('%', '\%', $request->query('q')) . '%';
                $q->where(function ($qq) use ($term) {
                    $qq->where('tasks.title', 'like', $term)->orWhere('tasks.description', 'like', $term);
                });
            });

        if ($request->filled('department')) {
            $query->whereHas('type', fn($q) => $q->where('department_id', $request->integer('department')));
        }

        $user = Auth::user();
        $managedIds = $user->managedPeople(true)->pluck('id')->all();
        $managedIds[] = Auth::id();

        $query->whereIn('tasks.assignee_id', $managedIds);

        // Date Filters
        if ($request->filled('created_at')) {
            $range = json_decode($request->query('created_at'));
            if ($range && isset($range->from) && isset($range->to)) {
                $query->where(function($q)use($range){
                    $q->whereBetween('tasks.created_at', [
                        Carbon::parse($range->from)->startOfDay(),
                        Carbon::parse($range->to)->endOfDay()
                    ])
                    ->orWhereBetween('tasks.completed_at', [
                        Carbon::parse($range->from)->startOfDay(),
                        Carbon::parse($range->to)->endOfDay()
                    ])
                    ->orWhere(function($q)use($range){
                       $q->where('tasks.created_at','<=',Carbon::parse($range->from)->startOfDay())
                       ->where('tasks.completed_at','>=',Carbon::parse($range->to)->startOfDay());
                    })
                    ->orWhere(function($q)use($range){
                       $q->whereNotIn('tasks.status',config('tasks.archive_statuses'))
                        ->where('tasks.created_at','<=',Carbon::parse($range->from)->startOfDay());
                    });
                });
            }
        }

        if ($request->filled('due_date')) {
            $range = json_decode($request->query('due_date'));
            if ($range && isset($range->from) && isset($range->to)) {
                $query->whereBetween('tasks.due_date', [
                    Carbon::parse($range->from),
                    Carbon::parse($range->to)
                ]);
            }
        }

        // Sorting
        $sortMap = [
            'title' => 'tasks.title',
            'client' => 'clients.name',
            'status' => 'tasks.status',
            'assignee' => 'assignees.name',
            'priority' => 'tasks.priority',
            'due_date' => 'tasks.due_date',
        ];
        $sort = $sortMap[$request->query('sort', 'created_at')] ?? 'created_at';
        $dir = $request->query('dir') === 'asc' ? 'asc' : 'desc';

        if ($sort == 'created_at') {
            $query->orderByRaw("CASE WHEN tasks.status = 'completed' THEN 1 ELSE 0 END ASC");
        }

        $query->orderBy($sort, $dir);
        $perPage = min(max((int)$request->query('per_page', 100), 1), 1000);

        return $query->paginate($perPage);
    }

    public function getSlaPolicyData(Request $request)
    {
        $query = Task::query()
            ->with(['type.slaPolicy', 'assignee', 'client'])
            ->join('task_types', 'tasks.type_id', '=', 'task_types.id')
            ->leftJoin('sla_policies', 'task_types.sla_policy_id', '=', 'sla_policies.id')
            ->leftJoin('departments', 'task_types.department_id', '=', 'departments.id')
            ->whereNotNull('task_types.sla_policy_id');

        // Filters
        if ($request->filled('department_id') && $request->integer('department_id') > 0) {
            $query->whereHas('type', fn($q) => $q->where('department_id', $request->integer('department_id')));
        }
        if ($request->filled('sla_policy_id') && $request->integer('sla_policy_id') > 0) {
            $query->where('task_types.sla_policy_id', $request->integer('sla_policy_id'));
        }
        if ($request->filled('assignee_id') && $request->integer('assignee_id') > 0) {
            $query->where('tasks.assignee_id', $request->integer('assignee_id'));
        }
        if ($request->filled('created_at')) {
            $range = json_decode($request->query('created_at'));
            if ($range && isset($range->from) && isset($range->to)) {
                $query->whereBetween('tasks.created_at', [
                    Carbon::parse($range->from)->startOfDay(),
                    Carbon::parse($range->to)->endOfDay()
                ]);
            }
        }
        if ($request->filled('q')) {
            $term = '%' . $request->query('q') . '%';
            $query->where(function ($q) use ($term) {
                $q->where('tasks.title', 'like', $term)->orWhere('tasks.id', 'like', $term);
            });
        }

        $taskStatus = $request->input('task_status');
        if ($request->filled('task_status') && $taskStatus !== 'all') {
            $query->where('tasks.status', $taskStatus);
        }
        if (!$request->boolean('show_completed')) {
            $query->whereNotIn('tasks.status', ['completed', 'cancelled']);
        }

        $query->selectRaw('
            tasks.*,
            task_types.name as task_type_name,
            departments.name as department_name,
            sla_policies.name as sla_policy_name,
            sla_policies.working_minutes as sla_limit_minutes
        ');

        $allTasks = $query->orderBy('tasks.created_at', 'desc')->get();

        // Process Logic
        $processedTasks = $allTasks->map(function ($task) {
            $slaLimitMinutes = (int) $task->sla_limit_minutes;
            $createdAt = Carbon::parse($task->created_at);
            $completionTime = $task->completed_at ? Carbon::parse($task->completed_at) : null;
            $endTime = $completionTime ?? Carbon::now();

            $businessMinutesSpent = $this->calculateBusinessMinutesElapsed($createdAt, $endTime);
            $delay = max(0, $businessMinutesSpent - $slaLimitMinutes);

            $task->delay_minutes = $delay;
            $task->time_remaining_minutes = ($task->status !== 'completed' && $delay === 0)
                ? $slaLimitMinutes - $businessMinutesSpent
                : null;
            $task->is_late = $delay > 0;
            return $task;
        });

        if ($request->boolean('only_late_tasks')) {
            $processedTasks = $processedTasks->filter(fn($task) => $task->is_late)->values();
        }

        // Summary
        $totalTasks = $processedTasks->count();
        $lateTasksCount = $processedTasks->where('is_late', true)->count();
        $totalDelayMinutes = $processedTasks->sum('delay_minutes');

        $summary = [
            'total_tasks' => $totalTasks,
            'total_late_tasks' => $lateTasksCount,
            'percent_late' => $totalTasks > 0 ? round(($lateTasksCount / $totalTasks) * 100, 1) : 0,
            'avg_delay_minutes' => $lateTasksCount > 0 ? round($totalDelayMinutes / $lateTasksCount) : 0,
        ];

        // Pagination
        $perPage = (int) $request->query('per_page', 25);
        $currentPage = LengthAwarePaginator::resolveCurrentPage();
        $currentItems = $processedTasks->slice(($currentPage - 1) * $perPage, $perPage)->values();

        $paginator = new LengthAwarePaginator(
            $currentItems,
            $totalTasks,
            $perPage,
            $currentPage,
            ['path' => $request->url(), 'query' => $request->query()]
        );

        return [
            'tasks' => $paginator,
            'summary' => $summary
        ];
    }

    private function calculateBusinessMinutesElapsed(Carbon $start, Carbon $end): int
    {
        if ($end->lessThan($start)) return 0;

        $businessMinutes = 0;
        $current = $start->copy();
        while ($current->lessThan($end)) {
            $next = $current->copy()->addMinute();
            if (!$current->isWeekend()) {
                $businessMinutes++;
            }
            $current = $next;
        }

        return $businessMinutes;
    }
}