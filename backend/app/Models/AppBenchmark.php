<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppBenchmark extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'url',
        'cluster',
        'containers',
        'note',
        'use_case',
        'probe_url',
        'status',
        'ok',
        'cold_ms',
        'warm_ttfb_median_ms',
        'warm_median_ms',
        'warm_p95_ms',
        'peak_rps',
        'verified_concurrent_vus',
        'active_users_capacity',
        'total_users_capacity',
        'verified_requests_executed',
        'ok_requests_executed',
        'daily_requests_capacity',
        'error_rate_percent',
        'scaling_tiers',
        'payload_bytes',
        'tls_protocol',
        'encoding',
        'checked_at',
        'sort_order',
    ];

    protected $casts = [
        'containers' => 'integer',
        'status' => 'integer',
        'ok' => 'boolean',
        'cold_ms' => 'integer',
        'warm_ttfb_median_ms' => 'integer',
        'warm_median_ms' => 'integer',
        'warm_p95_ms' => 'integer',
        'peak_rps' => 'float',
        'verified_concurrent_vus' => 'integer',
        'active_users_capacity' => 'integer',
        'total_users_capacity' => 'integer',
        'verified_requests_executed' => 'integer',
        'ok_requests_executed' => 'integer',
        'daily_requests_capacity' => 'integer',
        'error_rate_percent' => 'float',
        'scaling_tiers' => 'array',
        'payload_bytes' => 'integer',
        'sort_order' => 'integer',
    ];

    public function toTelemetryArray(): array
    {
        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'url' => $this->url,
            'cluster' => $this->cluster ?? 'Kodotiq VPS',
            'containers' => (int) $this->containers,
            'note' => $this->note ?? '',
            'useCase' => $this->use_case ?? '',
            'probeUrl' => $this->probe_url ?? $this->url,
            'status' => (int) $this->status,
            'ok' => (bool) $this->ok,
            'coldMs' => (int) $this->cold_ms,
            'warmTtfbMedianMs' => (int) $this->warm_ttfb_median_ms,
            'warmMedianMs' => (int) $this->warm_median_ms,
            'warmP95Ms' => (int) $this->warm_p95_ms,
            'peakRps' => round((float) $this->peak_rps, 1),
            'verifiedConcurrentVus' => (int) $this->verified_concurrent_vus,
            'activeUsersCapacity' => (int) $this->active_users_capacity,
            'totalUsersCapacity' => (int) $this->total_users_capacity,
            'verifiedRequestsExecuted' => (int) $this->verified_requests_executed,
            'okRequestsExecuted' => (int) $this->ok_requests_executed,
            'dailyRequestsCapacity' => (int) $this->daily_requests_capacity,
            'errorRatePercent' => round((float) $this->error_rate_percent, 2),
            'scalingTiers' => is_array($this->scaling_tiers) ? $this->scaling_tiers : [],
            'payloadBytes' => (int) $this->payload_bytes,
            'tlsProtocol' => $this->tls_protocol ?? 'TLSv1.3',
            'encoding' => $this->encoding ?? 'gzip',
            'checkedAt' => $this->checked_at ?? $this->updated_at?->toIso8601String() ?? '',
        ];
    }
}
