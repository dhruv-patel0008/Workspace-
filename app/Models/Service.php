<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Service extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name',
        'description',
        'created_by',
    ];

    public function taskTypes()
    {
        return $this->belongsToMany(TaskType::class, 'service_task_type');
    }

    public function clients()
    {
        return $this->belongsToMany(Client::class, 'client_service');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
