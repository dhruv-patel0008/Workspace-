<?php

namespace App\Http\Controllers;

use App\Models\Task;
use Carbon\CarbonImmutable;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $now = CarbonImmutable::now();
        $monthStart = $now->startOfMonth();

        $ranges = [
            'This Week' => [$now->startOfWeek(), $now->endOfDay()],
            'Yesterday' => [$now->subDay()->startOfDay(), $now->subDay()->endOfDay()],
            'Today' => [$now->startOfDay(), $now->endOfDay()],
        ];

        $taskActivity = [];

        foreach ($ranges as $label => [$start, $end]) {
            $total = Task::whereBetween('created_at', [$start, $end])->count();
            $completed = Task::whereBetween('created_at', [$start, $end])
                ->whereIn('status', ['completed', 'cancelled'])
                ->count();

            $taskActivity[] = [
                'label' => $label,
                'total' => $total,
                'completed' => $completed,
            ];
        }

        $departmentCompletions = Task::query()
            ->selectRaw('COALESCE(departments.name, "Unassigned") as name')
            ->selectRaw('task_types.department_id as department_id')
            ->selectRaw('COUNT(*) as value')
            ->leftJoin('task_types', 'tasks.type_id', '=', 'task_types.id')
            ->leftJoin('departments', 'task_types.department_id', '=', 'departments.id')
            ->whereNotNull('tasks.completed_at')
            ->whereBetween('tasks.completed_at', [$monthStart, $now->endOfDay()])
            ->whereIn('tasks.status', ['completed', 'cancelled'])
            ->groupBy('task_types.department_id', 'departments.name')
            ->orderByDesc('value')
            ->get()
            ->map(fn ($row) => [
                'name' => $row->name,
                'value' => (int) $row->value,
            ]);

        return Inertia::render('dashboard', [
            'taskActivity' => $taskActivity,
            'departmentCompletions' => $departmentCompletions,
        ]);
    }
}
