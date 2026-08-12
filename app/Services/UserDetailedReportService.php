<?php

namespace App\Services;

use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;

class UserDetailedReportService
{
    public function getReportData(Request $request)
    {
        $dateRange = json_decode($request->query('created_at'));
        $showEmpty = filter_var($request->query('show_empty', 'false'), FILTER_VALIDATE_BOOLEAN);

        // 1. Determine Date Range
        if ($dateRange && isset($dateRange->from)) {
            $startDate = Carbon::parse($dateRange->from)->startOfDay();
            $endDate = isset($dateRange->to)
                ? Carbon::parse($dateRange->to)->endOfDay()
                : Carbon::parse($dateRange->from)->endOfDay();
        } else {
            $startDate = Carbon::yesterday()->startOfDay();
            $endDate = Carbon::yesterday()->endOfDay();
        }

        // Calculate total days for capacity planning (Shift Hours)
        $totalDays = $startDate->diffInDays($endDate); // Inclusive
        if ($totalDays < 1) $totalDays = 1;

        // 2. Build Query
        $query = Task::query()
            ->with([
                'assignee.department', // Needed if we filter by dept or show user details
            ])
            ->whereBetween('created_at', [$startDate, $endDate]);

        // Filter by Department (if provided)
        if ($request->filled('department_id') && $request->integer('department_id') > 0) {
            $query->whereHas('assignee', function ($q) use ($request) {
                $q->where('department_id', $request->integer('department_id'));
            });
        }

        $tasks = $query->get();

        // 3. Group by User (Assignee)
        $groupedByUser = $tasks->groupBy(function ($task) {
            return $task->assignee ? $task->assignee->name : 'Unassigned';
        });

        $reportData = [];
        $processedUsers = [];

        // 4. Process Users with Data
        foreach ($groupedByUser as $userName => $userTasks) {
            $processedUsers[] = $userName;

            // Group by Date
            $groupedByDate = $userTasks->groupBy(function ($task) {
                return $task->created_at->format('Y-m-d');
            });

            $dateNodes = [];

            foreach ($groupedByDate as $dateStr => $dateTasks) {

                // Group by Task (Leaf Nodes) - Actually just listing tasks
                $taskNodes = $dateTasks->map(function ($task) {
                    $rawSpend = method_exists($task, 'timeSpentInProgressMinutes')
                        ? (int) $task->timeSpentInProgressMinutes()
                        : 0;

                    $spend = abs($rawSpend);
                    return [
                        'id' => md5($task->id),
                        'name' => $task->title ?? $task->name ?? 'Task #' . $task->id,
                        'type' => 'task',
                        'stats' => [
                            'total_tasks' => 1,
                            'est_minutes' => $task->estimated_hours * 60,
                            'spend_minutes' => $spend,
                            'idle_minutes' => 0
                        ],
                        'children' => []
                    ];
                })->values()->toArray();

                // Sort Tasks (High to Low by Spend)
                usort($taskNodes, function ($a, $b) {
                    return $b['stats']['spend_minutes'] <=> $a['stats']['spend_minutes'];
                });

                // Date Stats
                $dateStats = $this->calculateStats($dateTasks, 1);

                $dateNodes[] = [
                    'id' => md5($userName . $dateStr),
                    'name' => Carbon::parse($dateStr)->format('d-M-y'),
                    'type' => 'date',
                    'stats' => $dateStats,
                    'children' => $taskNodes
                ];
            }

            // Sort Dates (High to Low by Total Tasks)
            usort($dateNodes, function ($a, $b) {
                return $b['stats']['total_tasks'] <=> $a['stats']['total_tasks'];
            });

            // User Stats
            $userStats = $this->calculateStats($userTasks, $totalDays);

            $reportData[] = [
                'id' => md5($userName),
                'name' => $userName,
                'type' => 'user',
                'stats' => $userStats,
                'children' => $dateNodes
            ];
        }

        // 5. Handle "Show Empty"
        if ($showEmpty) {
            $userQuery = User::query();

            // Apply department filter to empty users too
            if ($request->filled('department_id') && $request->integer('department_id') > 0) {
                $userQuery->where('department_id', $request->integer('department_id'));
            }

            $allUsers = $userQuery->get();

            foreach ($allUsers as $user) {
                if (!in_array($user->name, $processedUsers)) {
                    // Empty User Node
                    // Idle minutes = Total Capacity (TotalDays * 480) - 0
                    $capacity = $totalDays * 480;

                    $reportData[] = [
                        'id' => md5($user->name),
                        'name' => $user->name,
                        'type' => 'user',
                        'stats' => [
                            'total_tasks' => 0,
                            'est_minutes' => 0,
                            'spend_minutes' => 0,
                            'idle_minutes' => $capacity
                        ],
                        'children' => []
                    ];
                }
            }
        }

        // 6. Final Sort (Users High to Low by Total Tasks)
        usort($reportData, function ($a, $b) {
            return $b['stats']['total_tasks'] <=> $a['stats']['total_tasks'];
        });

        return ['data' => $reportData];
    }

    private function calculateStats($tasks, $daysCapacity)
    {
        $totalTasks = $tasks->count();
        $estMinutes = $tasks->sum('estimated_hours') * 60;

        $spendMinutes = $tasks->sum(function($task) {
             $val = method_exists($task, 'timeSpentInProgressMinutes')
                ? (int) $task->timeSpentInProgressMinutes()
                : 0;
             return abs($val);
        });

        // Shift is 8 hours (480 mins) per day
        $totalCapacity = $daysCapacity * 480;

        // If they worked more than capacity (overtime), idle is 0.
        $idleMinutes = max(0, $totalCapacity - $spendMinutes);

        return [
            'total_tasks' => $totalTasks,
            'est_minutes' => $estMinutes,
            'spend_minutes' => $spendMinutes,
            'idle_minutes' => $idleMinutes
        ];
    }
}
