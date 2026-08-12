<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;

use App\Models\Logs\TaskStatusLog;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, HasRoles, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'mobile',
        'employee_id',
        'department_id',
        'designation',
        'manager_id',
        'is_department_head',
        'is_team_lead',
        'skip_overview_report',
        'agree_client_support',
        'status',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function teams()
    {
        return $this->belongsToMany(Team::class);
    }

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function manager()
    {
        return $this->belongsTo(User::class, 'manager_id');
    }

    public function directReports()
    {
        return $this->hasMany(User::class, 'manager_id');
    }

    public function teamsLed()
    {
        return $this->hasMany(Team::class, 'lead_id');
    }

    public function managedPeople($strict = false, $exclude_strict_on_department = false): \Illuminate\Support\Collection
    {
        if ($this->can('is_admin') || $this->can('is_management')) {
            $strict = false;
        }

        if ($this->can('users.consume_all') && !$strict) {
            return self::all();
        }

        // If they lead at least one team, return the union of members across those teams.
        $team_members = collect();
        if ($this->teamsLed()->exists()) {
            // Eager load team members to avoid N+1, then flatten + unique by id.
            $teams = $this->teamsLed()->with('members:id')->get();

            $team_members = $teams
                ->flatMap->members
                ->unique('id')
                ->values();
        }

        // Fallback: everyone in the same department (or empty if no department)
        $department_members = collect();
        if ($strict && (!empty($this->is_department_head) || $exclude_strict_on_department)) {
            $department_members = optional($this->department)->users ?? collect();
        }
        elseif (!$strict) {
            $department_members = optional($this->department)->users ?? collect();
        }

        // return the union of both collections, unique by id.
        return $team_members
            ->merge($department_members)
            ->unique('id')
            ->values();
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeTeamLeads($query)
    {
        return $query->where('is_team_lead', true);
    }

    public function scopeDepartmentHeads($query)
    {
        return $query->where('is_department_head', true);
    }

    public function scopeHeadsAndTeamLeads($query)
    {
        return $query->where('is_team_lead', true)->orWhere('is_department_head', true);
    }

    public function tasks()
    {
        return $this->hasMany(Task::class, 'assignee_id');
    }

    public function kekaAttendance()
    {
        return $this->hasMany(KekaDailyAttendance::class, 'user_id', 'id');
    }

    public function blockerReportmanagedPeople($strict = false, $exclude_strict_on_department = false)
    {
        if($this->can('reports.blocker_report_all_view')){
            return self::all();
        } else {
            return $this->managedPeople($strict, $exclude_strict_on_department);
        }
    }

    public function taskStatusLogs()
    {
        return $this->hasManyThrough(
            TaskStatusLog::class,
            Task::class,
            'assignee_id',
            'task_id',
            'id',
            'id'
        );
    }
}