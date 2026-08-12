<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ClientContact extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'client_id',
        'name',
        'email',
        'mobile',
        'created_by',
    ];

    public function client()
    {
        return $this->belongsTo(Client::class);
    }
}
