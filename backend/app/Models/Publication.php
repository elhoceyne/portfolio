<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Publication extends Model
{
    protected $fillable = [
        'slug',
        'title',
        'category',
        'status',
        'authors',
        'publication',
        'link',
        'metrics',
        'sort_order',
    ];

    protected $casts = [
        'metrics' => 'array',
    ];
}
