<?php

namespace App\Http\Controllers;

use App\Http\Requests\TaskTypeRequest;
use App\Models\Department;
use App\Models\SlaPolicy;
use App\Models\TaskType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TaskTypeController extends Controller
{
    /** List all task types (SSR via Inertia) */
    public function index(Request $request): Response
    {
        $departments = Department::orderBy('name')->get(['id', 'name']);
        $sla_policies = SlaPolicy::orderBy('name')->get(['id', 'name', 'working_minutes']);

        return Inertia::render('task-types/index', [
            'departments' => $departments,
            'sla_policies' => $sla_policies,
        ]);
    }

/* ------------------------------------------------------------------ */
/* JSON endpoint consumed by the React table                        */
/* GET /api/task-types   (add to api.php)                           */
/* ------------------------------------------------------------------ */
    public function tableData(Request $request)
    {
        /* ---------- base query with required relations ----------------- */
        $query = TaskType::query()
            ->with(['department', 'slaPolicy'])
            ->select('task_types.*')
            ->leftJoin('departments', 'departments.id', '=', 'task_types.department_id');

        /* ---------- filtering ----------------------------------------- */
        // free-text
        if ($request->filled('q')) {
            $term = '%' . str_replace('%', '\%', $request->query('q')) . '%';
            $query->where(function ($q) use ($term) {
                $q->where('task_types.name', 'like', $term);
            });
        }

        // department
        if ($request->filled('department') && $request->query('department') !== 'all') {
            $query->where('task_types.department_id', $request->integer('department'));
        }

        // SLA policy
        if ($request->filled('sla_policy_id') && $request->query('sla_policy_id') !== 'all') {
            $query->where('task_types.sla_policy_id', $request->integer('sla_policy_id'));
        }

        // boolean flag filters
        foreach (['is_counter', 'require_qa', 'require_feedback', 'skipped_hod_review'] as $flag) {
            if ($request->filled($flag)) {
                $query->where("task_types.$flag", $request->boolean($flag));
            }
        }

        /* ---------- sorting ------------------------------------------- */
        $sortMap = [
            'name'         => 'task_types.name',
            'department'   => 'departments.name',
            'is_counter'   => 'task_types.is_counter',
            'require_qa'   => 'task_types.require_qa',
            'require_feedback' => 'task_types.require_feedback',
            'skipped_hod_review' => 'task_types.skipped_hod_review',
            'created_at'   => 'task_types.created_at',
        ];
        $sort = $sortMap[$request->query('sort', 'created_at')] ?? 'task_types.created_at';
        $dir  = $request->query('dir') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sort, $dir);

        /* ---------- pagination ---------------------------------------- */
        $perPage = min(max((int)$request->query('per_page', 25), 1), 1000);

        return response()->json(
            $query->paginate($perPage)
        );
    }
    /** Show create form */
    public function create(): Response
    {
        return Inertia::render('TaskTypes/Create');
    }

    /** Persist new task type */
    public function store(TaskTypeRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $data['created_by'] = $request->user()->id ?? $data['created_by'] ?? null;
        $data['department_id'] = $data['department']['id'] ?? null;
        $data['sla_policy_id'] = $data['sla_policy']['id'] ?? null;
        TaskType::create($data);

        return redirect()
            ->route('task-types.index')
            ->with('success', 'Task type created.');
    }

    /** Show single task type (optional page) */
    public function show(TaskType $taskType): Response
    {
        $taskType->load(['creator', 'department', 'slaPolicy']);

        return Inertia::render('TaskTypes/Show', [
            'type' => $taskType,
        ]);
    }

    /** Show edit form */
    public function edit(TaskType $taskType): Response
    {
        $taskType->load(['creator', 'department', 'slaPolicy']);

        return Inertia::render('TaskTypes/Edit', [
            'type' => $taskType,
        ]);
    }

    /** Update task type */
    public function update(TaskTypeRequest $request, TaskType $taskType): RedirectResponse
    {
        $data = $request->validated();
        $data['department_id'] = $data['department']['id'] ?? null;
        $data['sla_policy_id'] = $data['sla_policy']['id'] ?? null;
        $taskType->update($data);

        return redirect()
            ->route('task-types.index')
            ->with('success', 'Task type updated.');
    }

    /** Delete task type */
    public function destroy(TaskType $taskType): RedirectResponse
    {
        try{
            $taskType->delete();
        } catch (\Exception $e) {
            return redirect()
                ->route('task-types.index')
                ->with('error', 'Task type could not be deleted. It may be in use by existing tasks.');
        }

        return redirect()
            ->route('task-types.index')
            ->with('success', 'Task type deleted.');
    }
}
