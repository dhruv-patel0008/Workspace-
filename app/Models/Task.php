<?php

namespace App\Models;

use App\Models\Logs\TaskStatusLog;
use Carbon\CarbonInterval;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'tasks';

    protected $fillable = [
        'client_id',
        'title',
        'description',
        'type_id',
        'status',
        'priority',
        'assignee_id',
        'assigned_by_id',
        'start_date',
        'due_date',
        'completed_at',
        'estimated_hours',
        'time_spent_hours',
        'approved_by',
        'approved_at',
        'is_recurring',
        'rrule',
        'recur_until',
        'current_count',
        'target_count',
        'qa_review_by',
        'qa_status',
        'qa_reviewed_on',
        'parent_task_id',
        'depends_on_task_id',
        'blocker_text',
        'tags',                 // comma-separated text
        'send_client_email',
        'created_by',
        'is_flagged',
        'flagged_by',
        'flagged_at',
    ];

    protected $casts = [
        'start_date'        => 'datetime',
        'due_date'          => 'datetime',
        'completed_at'      => 'datetime',
        'approved_at'       => 'datetime',
        'qa_reviewed_on'    => 'datetime',
        'recur_until'       => 'datetime',
        'estimated_hours'   => 'float',
        'time_spent_hours'  => 'float',
        'is_recurring'      => 'boolean',
        'send_client_email' => 'boolean',
        'is_flagged'        => 'boolean',
        'flagged_at'        => 'datetime',
        'created_at'        => 'datetime',
        'updated_at'        => 'datetime',
        'deleted_at'        => 'datetime',
    ];

    protected $appends = [
        'tags_array',
        'is_blocked',
    ];

    /* -------------------------
       Relationships
    ------------------------- */

    public function type()
    {
        return $this->belongsTo(TaskType::class, 'type_id');
    }

    public function client()
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    public function assignedBy()
    {
        return $this->belongsTo(User::class, 'assigned_by_id');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function qaReviewer()
    {
        return $this->belongsTo(User::class, 'qa_review_by');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function flaggedByUser()
    {
        return $this->belongsTo(User::class, 'flagged_by');
    }

    // Parent/child grouping
    public function parent()
    {
        return $this->belongsTo(Task::class, 'parent_task_id');
    }

    public function children()
    {
        return $this->hasMany(Task::class, 'parent_task_id');
    }

    // Simple dependency (self reference)
    public function dependsOn()
    {
        return $this->belongsTo(Task::class, 'depends_on_task_id');
    }

    public function dependents()
    {
        return $this->hasMany(Task::class, 'depends_on_task_id');
    }

    public function comments()
    {
        return $this->hasMany(TaskComment::class, 'task_id');
    }

    // Attachments via comments
    public function attachments()
    {
        return $this->hasManyThrough(
            TaskAttachment::class,
            TaskComment::class,
            'task_id',     // Foreign key on task_comments...
            'comment_id',  // Foreign key on task_attachments...
            'id',          // Local key on tasks...
            'id'           // Local key on task_comments...
        );
    }

    public function reworks()
    {
        return $this->hasMany(TaskRework::class, 'task_id');
    }

    public function feedbacks()
    {
        return $this->hasMany(TaskFeedback::class, 'task_id');
    }

    public function statusLogs()
    {
        return $this->hasMany(TaskStatusLog::class, 'task_id');
    }

    /* -------------------------
       Accessors / Mutators
    ------------------------- */

    // Treat comma-separated tags text as an array (read-only convenience)
    public function getTagsArrayAttribute(): array
    {
        if (! $this->tags) return [];
        $parts = array_map('trim', explode(',', $this->tags));
        // remove empties & duplicates, keep order
        $parts = array_values(array_unique(array_filter($parts, fn($t) => $t !== '')));
        return $parts;
    }

    // Computed: is this task blocked by its dependency?
    public function getIsBlockedAttribute(): bool
    {
        $dep = $this->relationLoaded('dependsOn') ? $this->dependsOn : $this->dependsOn()->first();
        if (! $dep) return false;
        return ! in_array($dep->status, ['completed', 'cancelled'], true);
    }

    /* -------------------------
       Query Scopes
    ------------------------- */

    // FIND_IN_SET search for a single tag (since tags are stored as comma text)
    public function scopeWithTag($query, string $tag)
    {
        return $query->whereRaw('FIND_IN_SET(?, tags)', [$tag]);
    }

    public function scopeUnblocked($query)
    {
        return $query->where(function ($q) {
            $q->whereNull('depends_on_task_id')
                ->orWhereIn('depends_on_task_id', function ($sub) {
                    $sub->select('id')->from('tasks')->whereIn('status', ['completed', 'cancelled']);
                });
        });
    }

    public function scopeFlagged($query)
    {
        return $query->where('is_flagged', true);
    }

    /**
     * Get total time spent in 'in_progress' (in minutes).
     */
    public function timeSpentInProgressMinutes(): int
    {
        $logs = $this->statusLogs()
            ->whereNotNull('new_status')
            ->orderBy('created_at')
            ->get(['new_status', 'created_at']);

        $openStart = null;
        $totalSeconds = 0;

        foreach ($logs as $log) {
            if ($log->new_status === 'in_progress') {
                // mark the start of an in-progress interval
                $openStart = $log->created_at->copy();
            } else {
                // close interval if one is open
                if ($openStart) {
                    $totalSeconds += $log->created_at->diffInSeconds($openStart);
                    $openStart = null;
                }
            }
        }

        // if still in progress now, count until current time
        if ($openStart && $this->status === 'in_progress') {
            $totalSeconds += now()->diffInSeconds($openStart);
        }

        return (int) floor($totalSeconds / 60);
    }

    /**
     * Optional: human-readable format like "2h 13m".
     */
    public function timeSpentInProgressForHumans(): string
    {
        return CarbonInterval::minutes($this->timeSpentInProgressMinutes())->cascade()->forHumans();
    }

    public function scopeReviewCount($query, $user)
    {
        $managedUserIds = $user->managedPeople()->pluck('id')->toArray();
        if (!empty($managedUserIds)) {
            return $query->where('status', 'in_review')
                ->whereIn('assignee_id', $managedUserIds);
        }
        return $query->where('status', 'in_review')
            ->where('assigned_by_id', $user->id);
    }
}
