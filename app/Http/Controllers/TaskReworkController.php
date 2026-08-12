<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\TaskRework;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class TaskReworkController extends Controller
{
    /**
     * Create a rework under a task.
     * POST /api/tasks/{task}/reworks
     *
     * Body:
     *  - reason: qa_issue|client_change|assignee_leave|other (required)
     *  - details: string (optional)
     *  - assignee_id: int (optional, user id)
     *  - due_date: date (optional)
     *  - created_by: int (optional; if not provided, will use auth user)
     */
    public function store(Request $request, Task $task)
    {
        $data = $request->validate([
            'reason' => ['required' /* or sometimes */, 'string', Rule::in(array_keys(config('tasks.rework_reasons')))],
            'details'     => ['nullable', 'string'],
            'assignee_id' => ['nullable', 'integer', 'exists:users,id'],
            'due_date'    => ['nullable', 'date'],
            'created_by'  => ['sometimes', 'integer', 'exists:users,id'],
        ]);

        return DB::transaction(function () use ($task, $request, $data) {
            // Prefer current user as creator
            $data['created_by'] = $request->user()->id ?? ($data['created_by'] ?? null);

            $rework = TaskRework::create([
                'task_id'     => $task->id,
                'reason'      => $data['reason'],
                'details'     => $data['details'] ?? null,
                'created_by'  => $data['created_by'],
                'assignee_id' => $data['assignee_id'] ?? null,
                'due_date'    => $data['due_date'] ?? null,
            ]);

            // Optional business rule: push task back to in_progress if it was already submitted/QA/completed
            if (in_array($task->status, ['submitted', 'in_qa', 'completed'], true)) {
                $task->update(['status' => 'in_progress']);
            }

            $rework->load(['assignee', 'creator']);

            return response()->json($rework, 201);
        });
    }

    /**
     * Update a rework.
     * PUT /api/tasks/{task}/reworks/{rework}
     */
    public function update(Request $request, Task $task, TaskRework $rework)
    {
        if ($rework->task_id !== $task->id) {
            abort(404);
        }

        $data = $request->validate([
            'reason' => ['required' /* or sometimes */, 'string', Rule::in(array_keys(config('tasks.rework_reasons')))],
            'details'     => ['sometimes', 'nullable', 'string'],
            'assignee_id' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'due_date'    => ['sometimes', 'nullable', 'date'],
        ]);

        $rework->update($data);
        $rework->load(['assignee', 'creator']);

        return response()->json($rework);
    }

    /**
     * Delete a rework.
     * DELETE /api/tasks/{task}/reworks/{rework}
     */
    public function destroy(Task $task, TaskRework $rework)
    {
        if ($rework->task_id !== $task->id) {
            abort(404);
        }

        $rework->delete();

        return response()->json(null, 204);
    }
}
