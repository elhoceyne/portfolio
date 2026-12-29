<?php

use App\Models\Experience;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('portfolio overview endpoint returns enriched projects, experiences, educations, and publications', function () {
    $this->seed();

    $response = $this->getJson('/api/portfolio/overview');

    $response->assertOk()
        ->assertJsonStructure([
            'projects',
            'experiences',
            'educations',
            'publications',
        ]);

    $projects = $response->json('projects');
    expect($projects)->not->toBeEmpty();
    expect(collect($projects)->pluck('slug'))->toContain('opendesk', 'servos', 'autohub', 'sge', 'qff-26-qtc');
    expect(collect($projects)->pluck('slug'))->not->toContain('akakus-chemical-exchange');

    $opendesk = collect($projects)->firstWhere('slug', 'opendesk');
    expect($opendesk['video_url'])->toBe('/videos/opendesk.mp4');
    expect($opendesk['poster_url'])->toBe('/videos/opendesk-poster.webp');

    $experiences = $response->json('experiences');
    expect(collect($experiences)->pluck('slug'))->toContain('akakus-oil-operations', 'qworld-quantum-intern');
});

test('authenticated admin can update project metrics and walkthrough steps', function () {
    $this->seed();
    $user = User::factory()->create();
    $project = Project::where('slug', 'opendesk')->firstOrFail();

    $payload = [
        'tagline' => 'Updated live scheduling SLA',
        'video_url' => '/videos/opendesk-v2.mp4',
        'poster_url' => '/videos/opendesk-v2-poster.webp',
        'metrics' => [
            ['label' => 'Load Tested', 'value' => '1M', 'unit' => 'users', 'verified' => true],
            ['label' => 'Avg Response', 'value' => '185', 'unit' => 'ms', 'verified' => true],
        ],
        'walkthrough_steps' => [
            [
                'title' => 'Live Booking Flow',
                'caption' => 'Real-time booking confirmation',
                'image' => '/captures/opendesk/step-1.webp',
                'cursorX' => 45,
                'cursorY' => 55,
                'durationMs' => 5000,
            ],
        ],
    ];

    $this->actingAs($user, 'sanctum')
        ->putJson("/api/portfolio/projects/{$project->id}", $payload)
        ->assertOk()
        ->assertJsonPath('project.tagline', 'Updated live scheduling SLA')
        ->assertJsonPath('project.video_url', '/videos/opendesk-v2.mp4')
        ->assertJsonPath('project.poster_url', '/videos/opendesk-v2-poster.webp')
        ->assertJsonPath('project.metrics.0.value', '1M')
        ->assertJsonPath('project.walkthrough_steps.0.cursorX', 45);

    $this->getJson("/api/portfolio/projects/{$project->id}")
        ->assertOk()
        ->assertJsonPath('project.metrics.1.value', '185');
});

test('authenticated admin can update experience metrics and impact bullets', function () {
    $this->seed();
    $user = User::factory()->create();
    $experience = Experience::where('slug', 'akakus-oil-operations')->firstOrFail();

    $this->actingAs($user, 'sanctum')
        ->putJson("/api/portfolio/experiences/{$experience->id}", [
            'metrics' => [
                ['label' => 'Avg API Latency', 'value' => '140 ms', 'detail' => 'Measured p95 under load'],
            ],
            'impact_bullets' => [
                'Delivered internal enterprise software systems.',
            ],
        ])
        ->assertOk()
        ->assertJsonPath('experience.metrics.0.value', '140 ms')
        ->assertJsonPath('experience.impact_bullets.0', 'Delivered internal enterprise software systems.');
});
