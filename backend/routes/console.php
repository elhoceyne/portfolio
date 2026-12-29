<?php

use App\Http\Controllers\Api\PortfolioOverviewController;
use App\Models\AppBenchmark;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('portfolio:sync-benchmarks {--file=}', function () {
    $customFile = $this->option('file');
    $path = $customFile
        ? (string) $customFile
        : base_path('../frontend/public/benchmarks/live-telemetry.json');

    if (!is_file($path)) {
        $this->error("Telemetry JSON not found at: {$path}");
        return 1;
    }

    $decoded = json_decode((string) file_get_contents($path), true);
    $apps = is_array($decoded['apps'] ?? null) ? $decoded['apps'] : [];
    if (empty($apps)) {
        $this->error('No apps found in live-telemetry.json');
        return 1;
    }

    $count = 0;
    foreach ($apps as $idx => $app) {
        $slug = (string) ($app['slug'] ?? '');
        if ($slug === '') {
            continue;
        }
        $existing = AppBenchmark::where('slug', $slug)->first();
        $runReqs = (int) ($app['verifiedRequestsExecuted'] ?? 0);
        $checkedAt = (string) ($app['checkedAt'] ?? ($decoded['generatedAt'] ?? now()->toIso8601String()));
        $cumulativeReqs = $runReqs;
        if ($existing && $existing->checked_at !== $checkedAt) {
            $cumulativeReqs = (int) $existing->verified_requests_executed + $runReqs;
        } elseif ($existing) {
            $cumulativeReqs = max((int) $existing->verified_requests_executed, $runReqs);
        }

        AppBenchmark::updateOrCreate(
            ['slug' => $slug],
            [
                'name' => (string) ($app['name'] ?? $slug),
                'url' => (string) ($app['url'] ?? ''),
                'cluster' => (string) ($app['cluster'] ?? 'Kodotiq VPS'),
                'containers' => (int) ($app['containers'] ?? 1),
                'note' => (string) ($app['note'] ?? ''),
                'status' => (int) ($app['status'] ?? 200),
                'ok' => (bool) ($app['ok'] ?? true),
                'cold_ms' => (int) ($app['coldMs'] ?? 0),
                'warm_ttfb_median_ms' => (int) ($app['warmTtfbMedianMs'] ?? 0),
                'warm_median_ms' => (int) ($app['warmMedianMs'] ?? 0),
                'warm_p95_ms' => (int) ($app['warmP95Ms'] ?? 0),
                'peak_rps' => (float) ($app['peakRps'] ?? 0),
                'verified_concurrent_vus' => (int) ($app['verifiedConcurrentVus'] ?? 1),
                'active_users_capacity' => (int) ($app['activeUsersCapacity'] ?? 0),
                'total_users_capacity' => (int) ($app['totalUsersCapacity'] ?? 0),
                'verified_requests_executed' => $cumulativeReqs,
                'daily_requests_capacity' => (int) ($app['dailyRequestsCapacity'] ?? 0),
                'error_rate_percent' => (float) ($app['errorRatePercent'] ?? 0),
                'scaling_tiers' => is_array($app['scalingTiers'] ?? null) ? $app['scalingTiers'] : [],
                'payload_bytes' => (int) ($app['payloadBytes'] ?? 0),
                'tls_protocol' => (string) ($app['tlsProtocol'] ?? 'TLSv1.3'),
                'encoding' => (string) ($app['encoding'] ?? 'gzip'),
                'checked_at' => $checkedAt,
                'sort_order' => ($idx + 1) * 10,
            ],
        );
        $count++;
    }

    Cache::forget(PortfolioOverviewController::CACHE_KEY);
    $this->info("Synced {$count} live app benchmarks into MySQL app_benchmarks table.");
    return 0;
})->purpose('Sync verified per-app scaling benchmark telemetry into MySQL');
