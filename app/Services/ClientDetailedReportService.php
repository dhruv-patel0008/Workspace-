<?php

namespace App\Services;

use App\Models\Task;
use Carbon\Carbon;
use App\Models\Client;
use Illuminate\Http\Request;

class ClientDetailedReportService
{
    public function getReportData(Request $request)
    {
        $dateRange = json_decode($request->query('created_at'));
        $showEmpty = filter_var($request->query('show_empty', 'false'), FILTER_VALIDATE_BOOLEAN);

        if ($dateRange && isset($dateRange->from)) {
            $startDate = Carbon::parse($dateRange->from)->startOfDay();
            $endDate = isset($dateRange->to) ? Carbon::parse($dateRange->to)->endOfDay() : Carbon::parse($dateRange->from)->endOfDay();
        } else {
            $startDate = Carbon::yesterday()->startOfDay();
            $endDate = Carbon::yesterday()->endOfDay();
        }

        // 1. Get Tasks
        $query = Task::query()
            ->with(['client', 'assignee.department', 'type'])
            ->whereBetween('created_at', [$startDate, $endDate]);

        $tasks = $query->get();

        // 2. Group by Client
        $groupedByClient = $tasks->groupBy(function ($task) {
            if ($task->relationLoaded('client') && $task->client) {
                return $task->client->name;
            }
            return 'General / Internal';
        });

        $reportData = [];
        $processedClients = [];

        // 3. Process Existing Data
        foreach ($groupedByClient as $clientName => $clientTasks) {
            $processedClients[] = $clientName;

            // Group by Dept
            $groupedByDept = $clientTasks->groupBy(function ($task) {
                if ($task->assignee && $task->assignee->department) return $task->assignee->department->name;
                return 'No Department';
            });

            $deptNodes = [];
            foreach ($groupedByDept as $deptName => $deptTasks) {
                // Group by Type
                $groupedByType = $deptTasks->groupBy(function ($task) {
                    return $task->type ? $task->type->name : 'General Task';
                });

                $typeNodes = [];
                foreach ($groupedByType as $typeName => $typeTasks) {
                    $typeStats = $this->calculateStats($typeTasks);
                    $typeNodes[] = [
                        'id' => md5($clientName . $deptName . $typeName),
                        'name' => $typeName,
                        'type' => 'category',
                        'stats' => $typeStats,
                        'children' => []
                    ];
                }
                usort($typeNodes, fn($a, $b) => $b['stats']['total_tasks'] <=> $a['stats']['total_tasks']);

                $deptStats = $this->calculateStats($deptTasks);
                $deptNodes[] = [
                    'id' => md5($clientName . $deptName),
                    'name' => $deptName,
                    'type' => 'department',
                    'stats' => $deptStats,
                    'children' => $typeNodes
                ];
            }
            usort($deptNodes, fn($a, $b) => $b['stats']['total_tasks'] <=> $a['stats']['total_tasks']);

            $clientStats = $this->calculateStats($clientTasks);
            $reportData[] = [
                'id' => md5($clientName),
                'name' => $clientName,
                'type' => 'client',
                'stats' => $clientStats,
                'children' => $deptNodes
            ];
        }

        // 4. Handle Show Empty
        if ($showEmpty) {
            // Assuming Client model exists
            $allClients = Client::all();

            foreach ($allClients as $client) {
                if (!in_array($client->name, $processedClients)) {
                    $reportData[] = [
                        'id' => md5($client->name),
                        'name' => $client->name,
                        'type' => 'client',
                        'stats' => ['total_tasks' => 0, 'total_spend_minutes' => 0],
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

        $totalSpendMinutes = $tasks->sum(function($task) {
             return method_exists($task, 'timeSpentInProgressMinutes')
                ? (int) $task->timeSpentInProgressMinutes()
                : 0;
        });

        return [
            'total_tasks' => $totalTasks,
            'total_spend_minutes' => $totalSpendMinutes
        ];
    }
}
