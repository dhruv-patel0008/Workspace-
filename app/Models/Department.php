<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Department extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name',
        'description',
        'created_by',
    ];

    public function clients()
    {
        return $this->belongsToMany(Client::class);
    }

    public function users()
    {
        return $this->hasMany(User::class);
    }
}
