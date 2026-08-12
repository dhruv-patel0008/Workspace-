<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\TaskComment;
use App\Models\TaskAttachment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class TaskCommentController extends Controller
{
    /**
     * Create a comment under a task (with optional attachments).
     * POST /api/tasks/{task}/comments
     *
     * Body:
     *  - body: string (required)
     *  - attachments[]: file (optional, multiple)
     */
    public function store(Request $request, Task $task)
    {
        $data = $request->validate([
            'body'                 => ['required', 'string'],
            'attachments'          => ['sometimes', 'array'],
            'attachments.*'        => ['file', 'max:10240'], // 10MB each; add mimes if needed
        ]);

        return DB::transaction(function () use ($task, $request, $data) {
            $comment = TaskComment::create([
                'task_id'   => $task->id,
                'author_id' => $request->user()->id ?? null,
                'body'      => $data['body'],
            ]);

            // handle attachments (stored on 'public' disk)
            if ($request->hasFile('attachments')) {
                foreach ($request->file('attachments') as $file) {
                    $path = $file->store('attachments', 'public'); // e.g. attachments/xyz.png
                    TaskAttachment::create([
                        'comment_id' => $comment->id,
                        'filename'   => $file->getClientOriginalName(),
                        // store storage path in "url" column; front-end can build public URL via /storage/{path}
                        'url'        => $path,
                    ]);
                }
            }

            $comment->load(['author', 'attachments']);

            return back()->with('success');
        });
    }

    /**
     * Update a comment body and manage attachments.
     * PUT /api/tasks/{task}/comments/{comment}
     *
     * Body:
     *  - body: string (optional)
     *  - add_attachments[]: file (optional)
     *  - remove_attachment_ids: int[] (optional)
     */
    public function update(Request $request, Task $task, TaskComment $comment)
    {
        // ensure the comment belongs to the given task
        if ($comment->task_id !== $task->id) {
            abort(404);
        }

        $data = $request->validate([
            'body'                    => ['sometimes', 'string'],
            'add_attachments'         => ['sometimes', 'array'],
            'add_attachments.*'       => ['file', 'max:10240'],
            'remove_attachment_ids'   => ['sometimes', 'array'],
            'remove_attachment_ids.*' => ['integer', 'exists:task_attachments,id'],
        ]);

        return DB::transaction(function () use ($comment, $request, $data) {
            if (array_key_exists('body', $data)) {
                $comment->update(['body' => $data['body']]);
            }

            // remove selected attachments (only those belonging to this comment)
            if (!empty($data['remove_attachment_ids'])) {
                $toRemove = TaskAttachment::where('comment_id', $comment->id)
                    ->whereIn('id', $data['remove_attachment_ids'])
                    ->get();

                foreach ($toRemove as $att) {
                    // delete file from disk if present
                    if ($att->url) {
                        Storage::disk('public')->delete($att->url);
                    }
                    $att->delete();
                }
            }

            // add new attachments
            if ($request->hasFile('add_attachments')) {
                foreach ($request->file('add_attachments') as $file) {
                    $path = $file->store('attachments', 'public');
                    TaskAttachment::create([
                        'comment_id' => $comment->id,
                        'filename'   => $file->getClientOriginalName(),
                        'url'        => $path,
                    ]);
                }
            }

            $comment->load(['author', 'attachments']);

            return response()->json($comment);
        });
    }

    /**
     * Delete a comment under a task.
     * DELETE /api/tasks/{task}/comments/{comment}
     * (Attachments will be deleted via FK cascade; we also clean files from disk.)
     */
    public function destroy(Task $task, TaskComment $comment)
    {
        if ($comment->task_id !== $task->id) {
            abort(404);
        }

        return DB::transaction(function () use ($comment) {
            // clean files
            $attachments = $comment->attachments()->get();
            foreach ($attachments as $att) {
                if ($att->url) {
                    Storage::disk('public')->delete($att->url);
                }
            }

            $comment->delete();

            return response()->json(null, 204);
        });
    }

    /**
     * Remove a single attachment from a comment (without editing the text).
     * DELETE /api/tasks/{task}/comments/{comment}/attachments/{attachment}
     */
    public function destroyAttachment(Task $task, TaskComment $comment, TaskAttachment $attachment)
    {
        if ($comment->task_id !== $task->id || $attachment->comment_id !== $comment->id) {
            abort(404);
        }

        if ($attachment->url) {
            Storage::disk('public')->delete($attachment->url);
        }
        $attachment->delete();

        return response()->json(null, 204);
    }
}
