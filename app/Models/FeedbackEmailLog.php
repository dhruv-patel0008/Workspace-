<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FeedbackEmailLog extends Model
{
    protected $table = 'feedback_email_logs';

    protected $fillable = [
        'client_id',
        'period',
        'department_key',
        'task_id',
        'email',
        'sent_at',
    ];

    protected $casts = [
        'sent_at' => 'datetime',
    ];

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function task()
    {
        return $this->belongsTo(Task::class);
    }
}
