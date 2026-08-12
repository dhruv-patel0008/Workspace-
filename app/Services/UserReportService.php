<?php

namespace App\Services;

use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class UserReportService
{
    public function getUserTaskData(Request $request)
    {
        $usersQuery = User::query()
            ->with(['department'])
            ->select([
                'users.id as user_id',
                'users.name as user_name',
                'users.department_id',
                'departments.name as department_name',
            ])
            ->leftJoin('departments', 'users.department_id', '=', 'departments.id')
            ->where('skip_overview_report', false);

        $user = Auth::user();
        $managedIds = $user->managedPeople(true)->pluck('id')->all();
        $managedIds[] = Auth::id();
        $usersQuery->whereIn('users.id', $managedIds);

        if ($request->filled('department') && $request->integer('department') > 0) {
            $usersQuery->where('users.department_id', $request->integer('department'));
        }

        if ($request->filled('q')) {
            $searchTerm = '%' . $request->query('q') . '%';
            $usersQuery->where('users.name', 'like', $searchTerm);
        }

        $dateRange = null;
        if ($request->filled('created_at')) {
            $range = json_decode($request->query('created_at'));
            if ($range && isset($range->from) && isset($range->to)) {
                $dateRange = [
                    Carbon::parse($range->from)->startOfDay(),
                    Carbon::parse($range->to)->endOfDay()
                ];
            }
        }

        $usersQuery->orderBy('users.name', 'asc');
        $perPage = min(max((int)$request->query('per_page', 500), 1), 1000);
        $users = $usersQuery->paginate($perPage);

        $transformedData = $users->getCollection()->map(function ($user) use ($dateRange) {
            $tasksAssignedQuery = Task::where('assignee_id', $user->user_id);
            $tasksCompletedQuery = Task::where('assignee_id', $user->user_id)
                ->whereNotIn('status',['assigned', 'in_progress', 'on_hold']);

            if ($dateRange) {
                $tasksAssignedQuery->whereBetween('created_at', $dateRange);
                $tasksCompletedQuery->whereBetween('created_at', $dateRange);
            }

            return [
                'user_id' => $user->user_id,
                'user_name' => $user->user_name,
                'department_id' => $user->department_id,
                'department_name' => $user->department_name,
                'tasks_created' => 0,
                'tasks_assigned' => $tasksAssignedQuery->count(),
                'tasks_completed' => $tasksCompletedQuery->count(),
            ];
        });

        return [
            'data' => $transformedData,
            'current_page' => $users->currentPage(),
            'per_page' => $users->perPage(),
            'total' => $users->total(),
            'last_page' => $users->lastPage(),
        ];
    }

    public function getUtilizationData(Request $request)
    {
        $dateRange = json_decode($request->query('created_at'));

        if ($dateRange && isset($dateRange->from)) {
            $startDate = \Carbon\Carbon::parse($dateRange->from)->startOfDay();
            $endDate = isset($dateRange->to)
                ? \Carbon\Carbon::parse($dateRange->to)->endOfDay()
                : \Carbon\Carbon::parse($dateRange->from)->endOfDay();
        } else {
            $startDate = \Carbon\Carbon::yesterday()->startOfDay();
            $endDate = \Carbon\Carbon::yesterday()->endOfDay();
        }

        $query = \App\Models\User::query()
            ->active()
            ->with('department')
            ->whereHas('department');

        if ($request->filled('department_id') && $request->integer('department_id') > 0) {
            $query->where('department_id', $request->integer('department_id'));
        }

        $users = $query->with([
            'taskStatusLogs' => function ($q) use ($startDate, $endDate) {
            $q->whereBetween('task_status_logs.created_at', [$startDate, $endDate])
                ->orderBy('task_status_logs.created_at', 'asc');
            },
            'kekaAttendance' => function ($q) use ($startDate, $endDate) {
                $q->whereBetween('attendance_date', [$startDate->format('Y-m-d'), $endDate->format('Y-m-d')]);
            }
        ])->get();

        $reportData = [];

        $groupedData = $users->groupBy(fn($user) => $user->department->name ?? 'No Department');

        foreach ($groupedData as $departmentName => $departmentUsers) {
            $deptSummary = ['shift' => 0, 'work' => 0, 'est' => 0, 'total_task_count' => 0];

            $processedUsers = $departmentUsers->map(function ($user) use (&$deptSummary, $departmentName, $startDate, $endDate) {

                $shiftMinutes = round(($user->kekaAttendance->sum('effective_hours') ?? 0) * 60);
                if ($user->taskStatusLogs->isNotEmpty()) {
                    $workedMinutes = $this->calculateWorkedMinutesFromLogs($user->taskStatusLogs, $startDate, $endDate);

                } else {
                    $workedMinutes = 0;
                }
                $activeTaskIds = $user->taskStatusLogs->pluck('task_id')->unique();
                $estimatedMinutes = \App\Models\Task::whereIn('id', $activeTaskIds)->sum('estimated_hours');

                $idleMinutes = max(0, $shiftMinutes - $workedMinutes);

                $userTaskCount = 0;
                if ($activeTaskIds->isNotEmpty()) {
                    $userTaskCount =  $activeTaskIds->count();
                }


                $deptSummary['total_task_count'] += $userTaskCount;
                $deptSummary['shift'] += $shiftMinutes;
                $deptSummary['work'] += $workedMinutes;
                $deptSummary['est'] += $estimatedMinutes;

                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'task_count' => $userTaskCount,
                    'department_name' => $departmentName,
                    'shift_minutes' => $shiftMinutes,
                    'worked_minutes' => $workedMinutes,
                    'idle_minutes' => $idleMinutes,
                    'estimated_minutes' => (int) $estimatedMinutes,
                ];
            });

            $reportData[] = [
                'department_name' => $departmentName,
                'users' => $processedUsers,
                'summary' => [
                    'shift_minutes' => $deptSummary['shift'],
                    'worked_minutes' => $deptSummary['work'],
                    'estimated_minutes' => $deptSummary['est'],
                    'idle_minutes' => max(0, $deptSummary['shift'] - $deptSummary['work']),
                    'total_task_count' => $deptSummary['total_task_count'],
                ]
            ];
        }

        return ['data' => $reportData];
    }

    private function calculateWorkedMinutesFromLogs($logs, $startDate, $endDate)
    {
        $totalSeconds = 0;
        $logsByTask = $logs->groupBy('task_id');

        foreach ($logsByTask as $taskId => $taskLogs) {
            $tempStartTime = null;

            foreach ($taskLogs as $log) {
                $logTime = \Carbon\Carbon::parse($log->created_at);

                if ($log->new_status === 'in_progress') {
                    $tempStartTime = $logTime;
                }
                elseif ($tempStartTime && $log->old_status === 'in_progress') {
                    $totalSeconds += $tempStartTime->diffInSeconds($logTime);
                    $tempStartTime = null;
                }
            }
            if ($tempStartTime) {
                $totalSeconds += $tempStartTime->diffInSeconds($endDate);
            }
        }

        return (int) floor(abs($totalSeconds) / 60);
    }

}