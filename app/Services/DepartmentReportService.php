<?php

namespace App\Services;

use App\Models\Task;
use App\Models\Department; // Import Department
use Carbon\Carbon;
use Illuminate\Http\Request;

class DepartmentReportService
{
    public function getReportData(Request $request)
    {
        $dateRange = json_decode($request->query('created_at'));
        $showEmpty = filter_var($request->query('show_empty', 'false'), FILTER_VALIDATE_BOOLEAN);

        if ($dateRange && isset($dateRange->from)) {
            $startDate = Carbon::parse($dateRange->from)->startOfDay();
            $endDate = isset($dateRange->to)
                ? Carbon::parse($dateRange->to)->endOfDay()
                : Carbon::parse($dateRange->from)->endOfDay();
        } else {
            $startDate = Carbon::yesterday()->startOfDay();
            $endDate = Carbon::yesterday()->endOfDay();
        }

        // 1. Get Tasks
        $query = Task::query()
            ->with(['assignee.department', 'type'])
            ->whereBetween('created_at', [$startDate, $endDate]);

        $tasks = $query->get();

        // 2. Group by Department Name
        $groupedByDept = $tasks->groupBy(function ($task) {
            if ($task->assignee && $task->assignee->department) {
                return $task->assignee->department->name;
            }
            return 'No Department';
        });

        $reportData = [];
        $processedDepartments = [];

        // 3. Process Existing Data
        foreach ($groupedByDept as $deptName => $deptTasks) {
            $processedDepartments[] = $deptName;

            // Group by Task Type
            $groupedByType = $deptTasks->groupBy(function ($task) {
                return $task->type ? $task->type->name : 'General / No Type';
            });

            $typeNodes = [];
            foreach ($groupedByType as $typeName => $typeTasks) {
                $typeStats = $this->calculateStats($typeTasks);
                $typeNodes[] = [
                    'id' => md5($deptName . $typeName),
                    'name' => $typeName,
                    'type' => 'category',
                    'stats' => $typeStats,
                    'children' => []
                ];
            }
            // Sort Types
            usort($typeNodes, fn($a, $b) => $b['stats']['total_tasks'] <=> $a['stats']['total_tasks']);

            $deptStats = $this->calculateStats($deptTasks);
            $reportData[] = [
                'id' => md5($deptName),
                'name' => $deptName,
                'type' => 'department',
                'stats' => $deptStats,
                'children' => $typeNodes
            ];
        }

        // 4. Handle "Show Empty"
        if ($showEmpty) {
            $allDepartments = Department::all(); // Fetch all departments

            foreach ($allDepartments as $dept) {
                if (!in_array($dept->name, $processedDepartments)) {
                    // Create an empty node for missing departments
                    $reportData[] = [
                        'id' => md5($dept->name),
                        'name' => $dept->name,
                        'type' => 'department',
                        'stats' => ['total_tasks' => 0, 'total_est_minutes' => 0, 'total_spend_minutes' => 0],
                        'children' => []
                    ];
                }
            }
        }

        // 5. Final Sort
        usort($reportData, fn($a, $b) => $b['stats']['total_tasks'] <=> $a['stats']['total_tasks']);

        return ['data' => $reportData];
    }

    private function calculateStats($tasks)
    {
        $totalTasks = $tasks->count();
        $totalEstMinutes = $tasks->sum('estimated_hours') * 60;
        $totalSpendMinutes = $tasks->sum(function($task) {
             return method_exists($task, 'timeSpentInProgressMinutes') ? (int) $task->timeSpentInProgressMinutes() : 0;
        });

        return [
            'total_tasks' => $totalTasks,
            'total_est_minutes' => $totalEstMinutes,
            'total_spend_minutes' => $totalSpendMinutes
        ];
    }
}
