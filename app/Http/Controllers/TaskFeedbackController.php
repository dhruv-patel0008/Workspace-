<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\TaskFeedback;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class TaskFeedbackController extends Controller
{
    /**
     * Create feedback under a task.
     * POST /api/tasks/{task}/feedbacks
     *
     * Body:
     *  - rating: 1..5 (optional)
     *  - comment: string (optional)
     *  - from_user_id: int (optional; defaults to auth user if present)
     *  - from_client_contact_id: int (optional)
     */
    public function store(Request $request, Task $task)
    {
        $data = $request->validate([
            'rating'                 => ['sometimes', 'integer', 'min:1', 'max:5'],
            'comment'                => ['sometimes', 'nullable', 'string'],
            'from_user_id'           => ['sometimes', 'integer', 'exists:users,id'],
            'from_client_contact_id' => ['sometimes', 'nullable', 'integer'], // add exists rule if you have contacts table
        ]);

        return DB::transaction(function () use ($task, $request, $data) {
            // $fromUserId = $request->user()->id ?? ($data['from_user_id'] ?? null);
            $fromUserId = Auth::user()->id;

            $feedback = TaskFeedback::create([
                'task_id'                => $task->id,
                'from_user_id'           => $fromUserId,
                'from_client_contact_id' => $data['from_client_contact_id'] ?? null,
                'rating'                 => $data['rating'] ?? null,
                'comment'                => $data['comment'] ?? null,
            ]);

            $feedback->load(['task', 'fromUser', 'fromClientContact']);

            // return back()->with('success', 'Comment added successfully.');
            return back()->with('success');
            // return response()->json(['status' => 'success', 'data' => $feedback, 201]);
        });
    }

    /**
     * Update feedback.
     * PUT /api/tasks/{task}/feedbacks/{feedback}
     */
    public function update(Request $request, Task $task, TaskFeedback $feedback)
    {
        if ($feedback->task_id !== $task->id) {
            abort(404);
        }

        $data = $request->validate([
            'rating'                 => ['sometimes', 'integer', 'min:1', 'max:5'],
            'comment'                => ['sometimes', 'nullable', 'string'],
            'from_user_id'           => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'from_client_contact_id' => ['sometimes', 'nullable', 'integer'],
        ]);

        $feedback->update($data);
        $feedback->load(['task', 'fromUser', 'fromClientContact']);

        return response()->json($feedback);
    }

    /**
     * Delete feedback.
     * DELETE /api/tasks/{task}/feedbacks/{feedback}
     */
    public function destroy(Task $task, TaskFeedback $feedback)
    {
        if ($feedback->task_id !== $task->id) {
            abort(404);
        }

        $feedback->delete();

        return response()->json(null, 204);
    }
}