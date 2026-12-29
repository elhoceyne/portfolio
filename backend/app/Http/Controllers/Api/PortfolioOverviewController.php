<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppBenchmark;
use App\Models\Education;
use App\Models\Experience;
use App\Models\Project;
use App\Models\Publication;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;

class PortfolioOverviewController extends Controller
{
    public const CACHE_KEY = 'portfolio.overview.v5';

    public function __invoke(): JsonResponse
    {
        $payload = Cache::remember(self::CACHE_KEY, 60, function () {
            return [
                'projects' => Project::orderByDesc('featured')
                    ->orderBy('sort_order')
                    ->orderByDesc('created_at')
                    ->get()
                    ->toArray(),
                'experiences' => Experience::orderBy('sort_order')
                    ->orderByDesc('created_at')
                    ->get()
                    ->toArray(),
                'educations' => Education::orderBy('sort_order')
                    ->orderByDesc('created_at')
                    ->get()
                    ->toArray(),
                'publications' => Publication::orderBy('sort_order')
                    ->orderByDesc('created_at')
                    ->get()
                    ->toArray(),
                'benchmarks' => AppBenchmark::orderBy('warm_median_ms')
                    ->orderBy('sort_order')
                    ->get()
                    ->map(fn (AppBenchmark $b) => $b->toTelemetryArray())
                    ->values()
                    ->all(),
            ];
        });

        return response()
            ->json($payload)
            ->header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    }
}
