<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PortfolioProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class PortfolioProfileController extends Controller
{
    public const CACHE_KEY = 'portfolio.profile.v1';

    public function show(): JsonResponse
    {
        $payload = Cache::remember(self::CACHE_KEY, 60, function () {
            $profile = PortfolioProfile::firstOrCreate(
                ['id' => 1],
                PortfolioProfile::defaultAttributes()
            );

            return $profile->toProfileArray();
        });

        return response()
            ->json(['profile' => $payload])
            ->header('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => 'required|string|max:160',
            'headline' => 'required|string|max:600',
            'subheadline' => 'nullable|string|max:600',
            'location' => 'nullable|string|max:160',
            'availability_text' => 'nullable|string|max:160',
            'email' => 'required|email|max:160',
            'phone' => 'nullable|string|max:60',
            'website_url' => 'nullable|url|max:255',
            'github_url' => 'nullable|url|max:255',
            'linkedin_url' => 'nullable|url|max:255',
            'scholar_url' => 'nullable|url|max:500',
            'researchgate_url' => 'nullable|url|max:500',
            'orcid_url' => 'nullable|url|max:255',
            'twitter_url' => 'nullable|url|max:255',
            'bmc_url' => 'nullable|url|max:255',
            'bmc_button_text' => 'nullable|string|max:80',
            'bmc_emoji' => 'nullable|string|max:16',
            'bmc_message' => 'nullable|string|max:255',
            'custom_links' => 'nullable|array|max:12',
            'custom_links.*.label' => 'required_with:custom_links|string|max:60',
            'custom_links.*.url' => 'required_with:custom_links|url|max:500',
        ]);

        $profile = PortfolioProfile::firstOrCreate(
            ['id' => 1],
            PortfolioProfile::defaultAttributes()
        );

        $profile->fill($validated);
        $profile->save();

        Cache::forget(self::CACHE_KEY);

        return response()->json([
            'profile' => $profile->fresh()->toProfileArray(),
            'message' => 'Profile header and contact links updated.',
        ]);
    }
}
