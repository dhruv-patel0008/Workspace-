<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KekaCronJobDetail extends Model
{
    protected $table = 'keka_cron_job_details';

    protected $fillable = [
        'run_at',
        'status',
        'records_processed',
        'tasks_auto_stopped',
        'raw_response',
        'error_message'
    ];

    protected $casts = [
        'raw_response' => 'array',
        'run_at' => 'datetime',
    ];
}
