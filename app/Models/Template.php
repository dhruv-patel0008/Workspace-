<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Template extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<string>
     */
    protected $fillable = [
        'name',
        'is_recurring',
        'template_data',
        'created_by',
        'recurring_data',
        'last_task_created_at',
        'last_cronjob_id',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'template_data' => 'array',
        'is_recurring' => 'boolean',
        'recurring_data' => 'array',
        'last_task_created_at' => 'datetime',
    ];

    /**
     * Get the user that created the template.
     */
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function getTaskCreationData(): array
    {
        return [
            'template_id' => $this->id,
            'template_name' => $this->name,
            'created_by' => $this->created_by,
            'template_data' => $this->template_data,
        ];
    }
}