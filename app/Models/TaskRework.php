<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskRework extends Model
{
    use HasFactory;

    protected $table = 'task_reworks';

    // Optional: bump parent task's updated_at when rework changes
    protected $touches = ['task'];

    public const REASONS = ['qa_issue', 'client_change', 'assignee_leave', 'other'];

    protected $fillable = [
        'task_id',
        'reason',
        'details',
        'created_by',
        'assignee_id',
        'due_date',
    ];

    protected $casts = [
        'due_date'   => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /* -------------------------
       Relationships
    ------------------------- */

    public function task()
    {
        return $this->belongsTo(Task::class, 'task_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    /* -------------------------
       Query Scopes (handy)
    ------------------------- */

    public function scopeForTask($query, int $taskId)
    {
        return $query->where('task_id', $taskId)->orderByDesc('created_at');
    }

    public function scopeOverdue($query)
    {
        return $query->whereNotNull('due_date')->where('due_date', '<', now());
    }

    public function scopeUpcoming($query)
    {
        return $query->whereNotNull('due_date')->whereBetween('due_date', [now(), now()->addWeek()]);
    }
}
