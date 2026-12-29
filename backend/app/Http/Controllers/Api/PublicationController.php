<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Publication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class PublicationController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'publications' => Publication::orderBy('sort_order')->orderByDesc('created_at')->get(),
        ]);
    }

    public function show(Publication $publication): JsonResponse
    {
        return response()->json(['publication' => $publication]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'nullable|string|max:120|unique:publications,slug',
            'title' => 'required|string|max:255',
            'category' => 'nullable|string|in:paper,oss_pr,benchmark,thesis,certification',
            'status' => 'nullable|string|max:100',
            'authors' => 'nullable|string',
            'publication' => 'nullable|string',
            'link' => 'nullable|url|max:2048',
            'metrics' => 'nullable|array',
            'metrics.*.label' => 'required_with:metrics|string|max:120',
            'metrics.*.value' => 'required_with:metrics|string|max:120',
            'sort_order' => 'integer',
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['title']) . '-' . Str::lower(Str::random(4));
        }

        $publication = Publication::create($validated);
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['publication' => $publication], 201);
    }

    public function update(Request $request, Publication $publication): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'sometimes|nullable|string|max:120|unique:publications,slug,' . $publication->id,
            'title' => 'sometimes|string|max:255',
            'category' => 'nullable|string|in:paper,oss_pr,benchmark,thesis,certification',
            'status' => 'nullable|string|max:100',
            'authors' => 'nullable|string',
            'publication' => 'nullable|string',
            'link' => 'nullable|url|max:2048',
            'metrics' => 'nullable|array',
            'metrics.*.label' => 'required_with:metrics|string|max:120',
            'metrics.*.value' => 'required_with:metrics|string|max:120',
            'sort_order' => 'integer',
        ]);

        $publication->fill($validated);
        $publication->save();
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['publication' => $publication]);
    }

    public function destroy(Publication $publication): JsonResponse
    {
        $publication->delete();
        Cache::forget(PortfolioOverviewController::CACHE_KEY);

        return response()->json(['message' => 'Publication deleted.']);
    }
}
