<?php

namespace App\Services;

use App\Models\Task;
use Carbon\Carbon;
use App\Models\User;
use Illuminate\Http\Request;

class CustomerProjectReportService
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

        // 1. Get Tasks with Updated Relationships
        // Changed 'assignee.teams.lead' to 'client.team.lead'
        $query = Task::query()
            ->with(['client.team.lead', 'assignee.department'])
            ->whereBetween('created_at', [$startDate, $endDate]);

        $tasks = $query->get();

        // 2. Group by Team Lead (Based on Client's Team)
        $groupedByLead = $tasks->groupBy(function ($task) {
            // Check if task has client, client has team, and team has lead
            if ($task->client && $task->client->team && $task->client->team->lead) {
                return $task->client->team->lead->name;
            }
            return 'No Team Lead';
        });

        $reportData = [];
        $processedLeads = [];

        // 3. Process Existing Data
        foreach ($groupedByLead as $leadName => $leadTasks) {
            $processedLeads[] = $leadName;

            // Group by Client
            $groupedByClient = $leadTasks->groupBy(function ($task) {
                if ($task->client) return $task->client->name;
                return 'General / Internal';
            });

            $clientNodes = [];
            foreach ($groupedByClient as $clientName => $clientTasks) {
                // Group by Dept
                $groupedByDept = $clientTasks->groupBy(function ($task) {
                    if ($task->assignee && $task->assignee->department) return $task->assignee->department->name;
                    return 'No Department';
                });

                $deptNodes = [];
                foreach ($groupedByDept as $deptName => $deptTasks) {
                    $deptStats = $this->calculateStats($deptTasks);
                    $deptNodes[] = [
                        'id' => md5($leadName . $clientName . $deptName),
                        'name' => $deptName,
                        'type' => 'category',
                        'stats' => $deptStats,
                        'children' => []
                    ];
                }
                // Sort Departments by total tasks
                usort($deptNodes, fn($a, $b) => $b['stats']['total_tasks'] <=> $a['stats']['total_tasks']);

                $clientStats = $this->calculateStats($clientTasks);
                $clientNodes[] = [
                    'id' => md5($leadName . $clientName),
                    'name' => $clientName,
                    'type' => 'client',
                    'stats' => $clientStats,
                    'children' => $deptNodes
                ];
            }
            // Sort Clients by total tasks
            usort($clientNodes, fn($a, $b) => $b['stats']['total_tasks'] <=> $a['stats']['total_tasks']);

            $leadStats = $this->calculateStats($leadTasks);
            $reportData[] = [
                'id' => md5($leadName),
                'name' => $leadName,
                'type' => 'team',
                'stats' => $leadStats,
                'children' => $clientNodes
            ];
        }

        // 4. Handle Show Empty
        if ($showEmpty) {
            // Assuming User::teamLeads() returns the potential leads
            $teamLeads = User::teamLeads()->get();

            foreach ($teamLeads as $lead) {
                if (!in_array($lead->name, $processedLeads)) {
                    $reportData[] = [
                        'id' => md5($lead->name),
                        'name' => $lead->name,
                        'type' => 'team',
                        'stats' => ['total_tasks' => 0, 'total_est_minutes' => 0, 'total_spend_minutes' => 0],
                        'children' => []
                    ];
                }
            }
        }

        // 5. Final Sort by Team Lead total tasks
        usort($reportData, fn($a, $b) => $b['stats']['total_tasks'] <=> $a['stats']['total_tasks']);

        return ['data' => $reportData];
    }

    private function calculateStats($tasks)
    {
        $totalTasks = $tasks->count();
        $totalEstMinutes = $tasks->sum('estimated_hours') * 60;

        $totalSpendMinutes = $tasks->sum(function($task) {
             return method_exists($task, 'timeSpentInProgressMinutes')
                ? (int) $task->timeSpentInProgressMinutes()
                : 0;
        });

        return [
            'total_tasks' => $totalTasks,
            'total_est_minutes' => $totalEstMinutes,
            'total_spend_minutes' => $totalSpendMinutes
        ];
    }
}
