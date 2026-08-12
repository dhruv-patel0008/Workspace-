<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskComment extends Model
{
    use HasFactory;

    protected $table = 'task_comments';

    protected $fillable = [
        'task_id',
        'author_id',
        'body',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    // Touch parent task's updated_at when this comment changes
    protected $touches = ['task'];

    /* -------------------------
       Relationships
    ------------------------- */

    public function task()
    {
        return $this->belongsTo(Task::class, 'task_id');
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function attachments()
    {
        return $this->hasMany(TaskAttachment::class, 'comment_id');
    }
}
