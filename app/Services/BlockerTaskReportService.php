<?php

namespace App\Services;

use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Auth;

class BlockerTaskReportService
{
    public function getBlockerData(Request $request)
    {
        $query = Task::query()
            ->with(['type', 'type.department', 'assignee', 'assignedBy', 'client', 'parent', 'dependsOn', 'approver', 'qaReviewer', 'client.team.lead'])
            ->join('clients', 'clients.id', '=', 'tasks.client_id')
            ->leftJoin('teams', 'teams.id', '=', 'clients.team_id')
            ->leftJoin('users as project_managers', 'project_managers.id', '=', 'teams.lead_id')
            ->join('users as assignees', 'assignees.id', '=', 'tasks.assignee_id')
            ->select('tasks.*')
            ->selectRaw(
                'CASE
                    WHEN tasks.status = "completed" or tasks.status = "cancelled"
                    THEN NULL
                    ELSE tasks.due_date
                 END AS due_date'
            );

        $query->where(function ($q) {
            $q->whereNotNull('tasks.blocker_text')
              ->where('tasks.blocker_text', '!=', '');
        });

        // Standard Filters
        $query->when($request->filled('status'), fn($q) => $q->where('tasks.status', $request->query('status')))
            ->when($request->filled('priority'), fn($q) => $q->where('tasks.priority', $request->query('priority')))
            ->when($request->filled('taskType'), fn($q) => $q->where('tasks.type_id', $request->integer('taskType')))
            ->when($request->filled('client'), fn($q) => $q->where('tasks.client_id', $request->integer('client')))
            ->when($request->filled('assignee'), fn($q) => $q->where('tasks.assignee_id', $request->integer('assignee')))
            // New Project Manager Filter
            ->when($request->filled('project_manager'), fn($q) => $q->where('teams.lead_id', $request->integer('project_manager')))
            ->when($request->filled('q'), function ($q) use ($request) {
                $term = '%' . str_replace('%', '\%', $request->query('q')) . '%';
                $q->where(function ($qq) use ($term) {
                    $qq->where('tasks.title', 'like', $term)
                       ->orWhere('tasks.description', 'like', $term)
                       ->orWhere('tasks.blocker_text', 'like', $term);
                });
            });

        if ($request->filled('department')) {
            $query->whereHas('type', fn($q) => $q->where('department_id', $request->integer('department')));
        }

        $user = Auth::user();
        $managedIds = $user->blockerReportmanagedPeople(true)->pluck('id')->all();
        $managedIds[] = Auth::id();

        $query->where(function ($q) use ($managedIds, $user) {
            $q->whereIn('tasks.assignee_id', $managedIds)
              ->orWhere('tasks.assigned_by_id', $user->id);
        });

        // Date Filters
        if ($request->filled('created_at')) {
            $range = json_decode($request->query('created_at'));
            if ($range && isset($range->from) && isset($range->to)) {
                $query->where(function($q) use ($range){
                    $q->whereBetween('tasks.created_at', [
                        Carbon::parse($range->from)->startOfDay(),
                        Carbon::parse($range->to)->endOfDay()
                    ])
                    ->orWhereBetween('tasks.completed_at', [
                        Carbon::parse($range->from)->startOfDay(),
                        Carbon::parse($range->to)->endOfDay()
                    ])
                    ->orWhere(function($q) use ($range){
                       $q->where('tasks.created_at','<=',Carbon::parse($range->from)->startOfDay())
                       ->where('tasks.completed_at','>=',Carbon::parse($range->to)->startOfDay());
                    })
                    ->orWhere(function($q) use ($range){
                       $q->whereNotIn('tasks.status', config('tasks.archive_statuses', []))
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
            'blocker_text' => 'tasks.blocker_text',
            'project_manager' => 'project_managers.name',
        ];
        $sort = $sortMap[$request->query('sort', 'created_at')] ?? 'created_at';
        $dir = $request->query('dir') === 'asc' ? 'asc' : 'desc';

        if ($sort == 'created_at') {
            $query->orderByRaw("CASE WHEN tasks.status = 'completed' THEN 1 ELSE 0 END ASC");
        }
        // dd($query->first());
        // $first = $query->first();
        // dd($first->client->team->lead->name);
        $query->orderBy($sort, $dir);
        $perPage = min(max((int)$request->query('per_page', 100), 1), 1000);

        return $query->paginate($perPage);
    }
}
