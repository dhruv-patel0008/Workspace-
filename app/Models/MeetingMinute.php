<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class MeetingMinute extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'meeting_minutes';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'client_id',
        'meeting_date',
        'meeting_time',
        'meeting_end_date',
        'meeting_end_time',
        'notes',
        'raw_minutes',
        'professional_mom',
        'created_by',
        'updated_by',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'meeting_date'     => 'date',
        'meeting_time'     => 'datetime:H:i',
        'meeting_end_date' => 'date',
        'meeting_end_time' => 'datetime:H:i',
        'deleted_at'       => 'datetime',
    ];

    /* -------------------- RELATIONSHIPS -------------------- */

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater()
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
