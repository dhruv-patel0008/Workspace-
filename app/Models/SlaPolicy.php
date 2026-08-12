<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Casts\Attribute;

class SlaPolicy extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'working_minutes',
    ];

    protected $casts = [
        'working_minutes' => 'integer',
    ];

    protected $appends = [
        'working_hours',
    ];

    /**
     * Get the working minutes converted to hours for display.
     * * @return \Illuminate\Database\Eloquent\Casts\Attribute
     */
    protected function workingHours(): Attribute
    {
        return Attribute::make(
            get: fn (mixed $value, array $attributes) => round($attributes['working_minutes'] / 60, 2),
        );
    }
}