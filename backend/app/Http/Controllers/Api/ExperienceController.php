<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Experience;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class ExperienceController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'experiences' => Experience::orderBy('sort_order')->orderByDesc('created_at')->get(),
        ]);
    }

    public function show(Experience $experience): JsonResponse
    {
        return response()->json(['experience' => $experience]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'nullable|string|max:120|unique:experiences,slug',
            'title' => 'required|string|max:255',
            'company' => 'required|string|max:255',
            'location' => 'nullable|string|max:255',
            'employment_type' => 'nullable|string|max:100',
            'start' => 'required|string|max:50',
            'end' => 'nullable|string|max:50',
            'description' => 'nullable|string',
            'highlight' => 'nullable|string',
            'impact_bullets' => 'nullable|array',
            'impact_bullets.*' => 'string|max:400',
            'metrics' => 'nullable|array',
            'metrics.*.label' => 'required_with:metrics|string|max:120',
            'metrics.*.value' => 'required_with:metrics|string|max:120',
            'metrics.*.unit' => 'nullable|string|max:40',
            'metrics.*.detail' => 'nullable|string|max:200',
            'metrics.*.verified' => 'nullable|boolean',
            'tech' => 'nullable|array',
            'tech.*' => 'string|max:100',
            'sort_order' => 'integer',
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['company'] . '-' . $validated['title']) . '-' . Str::lower(Str::random(4));
        }

        $experience = Experience::create($validated);
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['experience' => $experience], 201);
    }

    public function update(Request $request, Experience $experience): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'sometimes|nullable|string|max:120|unique:experiences,slug,' . $experience->id,
            'title' => 'sometimes|string|max:255',
            'company' => 'sometimes|string|max:255',
            'location' => 'nullable|string|max:255',
            'employment_type' => 'nullable|string|max:100',
            'start' => 'sometimes|string|max:50',
            'end' => 'nullable|string|max:50',
            'description' => 'nullable|string',
            'highlight' => 'nullable|string',
            'impact_bullets' => 'nullable|array',
            'impact_bullets.*' => 'string|max:400',
            'metrics' => 'nullable|array',
            'metrics.*.label' => 'required_with:metrics|string|max:120',
            'metrics.*.value' => 'required_with:metrics|string|max:120',
            'metrics.*.unit' => 'nullable|string|max:40',
            'metrics.*.detail' => 'nullable|string|max:200',
            'metrics.*.verified' => 'nullable|boolean',
            'tech' => 'nullable|array',
            'tech.*' => 'string|max:100',
            'sort_order' => 'integer',
        ]);

        $experience->fill($validated);
        $experience->save();
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['experience' => $experience]);
    }

    public function destroy(Experience $experience): JsonResponse
    {
        $experience->delete();
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['message' => 'Experience deleted.']);
    }
}
