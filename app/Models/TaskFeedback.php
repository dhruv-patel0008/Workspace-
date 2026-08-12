<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskFeedback extends Model
{
    use HasFactory;

    protected $table = 'task_feedbacks';

    // bump parent task updated_at when feedback changes
    protected $touches = ['task'];

    protected $fillable = [
        'task_id',
        'from_user_id',
        'from_client_contact_id',
        'rating',
        'comment',
    ];

    protected $casts = [
        'rating'     => 'integer',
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

    public function fromUser()
    {
        return $this->belongsTo(User::class, 'from_user_id');
    }

    // Optional: only if you have a ClientContact model/table
    public function fromClientContact()
    {
        return $this->belongsTo(\App\Models\ClientContact::class, 'from_client_contact_id');
    }
}