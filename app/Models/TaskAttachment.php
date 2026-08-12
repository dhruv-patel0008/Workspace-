<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskAttachment extends Model
{
    use HasFactory;

    protected $table = 'task_attachments';

    protected $fillable = [
        'comment_id',
        'filename',
        'url',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /* -------------------------
       Relationships
    ------------------------- */

    // Attachment belongs to a specific comment
    public function comment()
    {
        return $this->belongsTo(TaskComment::class, 'comment_id');
    }

    // Convenience: access the parent task via the comment
    public function getTaskAttribute(): ?Task
    {
        // use loaded relation if present to avoid N+1
        $comment = $this->relationLoaded('comment') ? $this->getRelation('comment') : $this->comment()->first();
        return $comment ? $comment->task : null;
    }
}
