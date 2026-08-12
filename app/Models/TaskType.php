<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class TaskType extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'task_types';

    public $timestamps = true;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $fillable = [
        'name',
        'department_id',
        'sla_policy_id',
        'is_counter',
        'require_qa',
        'require_feedback',
        'created_by',
        'skipped_hod_review',
        'default_estimate_hours',
    ];

    protected $casts = [
        'is_counter'       => 'boolean',
        'require_qa'       => 'boolean',
        'require_feedback' => 'boolean',
        'skipped_hod_review' => 'boolean',
        'created_at'       => 'datetime',
    ];

    public function tasks()
    {
        return $this->hasMany(Task::class, 'type_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function department()
    {
        return $this->belongsTo(Department::class, 'department_id');
    }

    public function slaPolicy()
    {
        return $this->belongsTo(SlaPolicy::class, 'sla_policy_id');
    }

    public function services()
    {
        return $this->belongsToMany(Service::class, 'service_task_type');
    }
}
