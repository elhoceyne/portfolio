<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Experience extends Model
{
    protected $fillable = [
        'slug',
        'title',
        'company',
        'location',
        'employment_type',
        'start',
        'end',
        'description',
        'highlight',
        'impact_bullets',
        'metrics',
        'tech',
        'sort_order',
    ];

    protected $casts = [
        'tech' => 'array',
        'impact_bullets' => 'array',
        'metrics' => 'array',
    ];
}
