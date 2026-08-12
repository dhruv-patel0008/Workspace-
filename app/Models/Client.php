<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Task;

class Client extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name',
        'status',
        'service_type',
        'services',
        'email',
        'mobile',
        'accent_color',
        'logo',
        'onboarding_date',
        'team_id',
        'support_person1_id',
        'support_person2_id',
        'created_by',
    ];

    public function departments()
    {
        return $this->belongsToMany(Department::class);
    }

    public function client_contacts()
    {
        return $this->hasMany(ClientContact::class);
    }

    public function team()
    {
        return $this->belongsTo(Team::class);
    }

    public function support_person1()
    {
        return $this->belongsTo(User::class, 'support_person1_id');
    }

    public function support_person2()
    {
        return $this->belongsTo(User::class, 'support_person2_id');
    }
    public function tasks()
    {
        return $this->hasMany(Task::class);
    }

    public function assigned_services()
    {
        return $this->belongsToMany(Service::class, 'client_service');
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }
}
