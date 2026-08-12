<?php

namespace App\Models\Logs;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Task;
use App\Models\User;

class TaskStatusLog extends Model
{
    use HasFactory;

    protected $table = 'task_status_logs';

    protected $fillable = [
        'task_id',
        'old_status',
        'new_status',
        'old_count',
        'new_count',
        'target_count',
        'changed_by',
        'trigger_source',
    ];

    /**
     * Relationships
     */

    // A log belongs to a task
    public function task()
    {
        return $this->belongsTo(Task::class);
    }

    // A log is made by a user
    public function user()
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
