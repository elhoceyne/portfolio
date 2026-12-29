<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class ProjectController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'projects' => Project::orderByDesc('featured')
                ->orderBy('sort_order')
                ->orderByDesc('created_at')
                ->get(),
        ]);
    }

    public function show(Project $project): JsonResponse
    {
        return response()->json(['project' => $project]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'nullable|string|max:120|unique:projects,slug',
            'title' => 'required|string|max:255',
            'tagline' => 'nullable|string|max:255',
            'category' => 'nullable|string|max:100',
            'pillar' => 'nullable|string|in:product,enterprise,iot,research',
            'description' => 'nullable|string',
            'architecture_summary' => 'nullable|string',
            'link' => 'nullable|url|max:2048',
            'live_url' => 'nullable|url|max:2048',
            'repo_url' => 'nullable|url|max:2048',
            'video_url' => 'nullable|string|max:2048',
            'poster_url' => 'nullable|string|max:2048',
            'is_live' => 'boolean',
            'tech' => 'nullable|array',
            'tech.*' => 'string|max:100',
            'screenshots' => 'nullable|array',
            'screenshots.*' => 'string|max:2048',
            'walkthrough_steps' => 'nullable|array',
            'walkthrough_steps.*.title' => 'required_with:walkthrough_steps|string|max:160',
            'walkthrough_steps.*.caption' => 'nullable|string|max:400',
            'walkthrough_steps.*.image' => 'required_with:walkthrough_steps|string|max:2048',
            'walkthrough_steps.*.cursorX' => 'nullable|numeric|min:0|max:100',
            'walkthrough_steps.*.cursorY' => 'nullable|numeric|min:0|max:100',
            'walkthrough_steps.*.durationMs' => 'nullable|integer|min:1500|max:20000',
            'metrics' => 'nullable|array',
            'metrics.*.label' => 'required_with:metrics|string|max:120',
            'metrics.*.value' => 'required_with:metrics|string|max:120',
            'metrics.*.unit' => 'nullable|string|max:40',
            'metrics.*.detail' => 'nullable|string|max:200',
            'metrics.*.verified' => 'nullable|boolean',
            'featured' => 'boolean',
            'sort_order' => 'integer',
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['title']) . '-' . Str::lower(Str::random(4));
        }

        $project = Project::create($validated);
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['project' => $project], 201);
    }

    public function update(Request $request, Project $project): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'sometimes|nullable|string|max:120|unique:projects,slug,' . $project->id,
            'title' => 'sometimes|string|max:255',
            'tagline' => 'nullable|string|max:255',
            'category' => 'nullable|string|max:100',
            'pillar' => 'nullable|string|in:product,enterprise,iot,research',
            'description' => 'nullable|string',
            'architecture_summary' => 'nullable|string',
            'link' => 'nullable|url|max:2048',
            'live_url' => 'nullable|url|max:2048',
            'repo_url' => 'nullable|url|max:2048',
            'video_url' => 'nullable|string|max:2048',
            'poster_url' => 'nullable|string|max:2048',
            'is_live' => 'boolean',
            'tech' => 'nullable|array',
            'tech.*' => 'string|max:100',
            'screenshots' => 'nullable|array',
            'screenshots.*' => 'string|max:2048',
            'walkthrough_steps' => 'nullable|array',
            'walkthrough_steps.*.title' => 'required_with:walkthrough_steps|string|max:160',
            'walkthrough_steps.*.caption' => 'nullable|string|max:400',
            'walkthrough_steps.*.image' => 'required_with:walkthrough_steps|string|max:2048',
            'walkthrough_steps.*.cursorX' => 'nullable|numeric|min:0|max:100',
            'walkthrough_steps.*.cursorY' => 'nullable|numeric|min:0|max:100',
            'walkthrough_steps.*.durationMs' => 'nullable|integer|min:1500|max:20000',
            'metrics' => 'nullable|array',
            'metrics.*.label' => 'required_with:metrics|string|max:120',
            'metrics.*.value' => 'required_with:metrics|string|max:120',
            'metrics.*.unit' => 'nullable|string|max:40',
            'metrics.*.detail' => 'nullable|string|max:200',
            'metrics.*.verified' => 'nullable|boolean',
            'featured' => 'boolean',
            'sort_order' => 'integer',
        ]);

        $project->fill($validated);
        $project->save();
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['project' => $project]);
    }

    public function destroy(Project $project): JsonResponse
    {
        $project->delete();
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['message' => 'Project deleted.']);
    }
}
