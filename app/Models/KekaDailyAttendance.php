<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KekaDailyAttendance extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'keka_employee_number',
        'attendance_date',
        'shift_start_time',
        'shift_end_time',
        'shift_duration',
        'gross_hours',
        'effective_hours',
        'break_duration',
        'overtime_effective_duration',
        'overtime_gross_duration',
        'first_in_time',
        'last_out_time',
        'keka_attendance_id',
        'idle_alert_sent'

    ];

    protected $casts = [
        'attendance_date' => 'date',
        'shift_start_time' => 'datetime',
        'shift_end_time' => 'datetime',
        'first_in_time' => 'datetime',
        'last_out_time' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}