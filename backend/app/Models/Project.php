<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    protected $fillable = [
        'slug',
        'title',
        'tagline',
        'category',
        'pillar',
        'description',
        'architecture_summary',
        'link',
        'live_url',
        'repo_url',
        'video_url',
        'poster_url',
        'is_live',
        'tech',
        'screenshots',
        'walkthrough_steps',
        'metrics',
        'featured',
        'sort_order',
    ];

    protected $casts = [
        'tech' => 'array',
        'screenshots' => 'array',
        'walkthrough_steps' => 'array',
        'metrics' => 'array',
        'is_live' => 'boolean',
        'featured' => 'boolean',
    ];
}
