<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('app_benchmarks', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('name');
            $table->string('url', 2048);
            $table->string('cluster', 120)->nullable();
            $table->unsignedInteger('containers')->default(1);
            $table->string('note', 512)->nullable();
            $table->unsignedSmallInteger('status')->default(200);
            $table->boolean('ok')->default(true);
            $table->unsignedInteger('cold_ms')->default(0);
            $table->unsignedInteger('warm_ttfb_median_ms')->default(0);
            $table->unsignedInteger('warm_median_ms')->default(0);
            $table->unsignedInteger('warm_p95_ms')->default(0);
            $table->double('peak_rps')->default(0);
            $table->unsignedInteger('verified_concurrent_vus')->default(1);
            $table->unsignedInteger('active_users_capacity')->default(0);
            $table->unsignedBigInteger('total_users_capacity')->default(0);
            $table->unsignedBigInteger('verified_requests_executed')->default(0);
            $table->unsignedBigInteger('daily_requests_capacity')->default(0);
            $table->double('error_rate_percent')->default(0);
            $table->json('scaling_tiers')->nullable();
            $table->unsignedInteger('payload_bytes')->default(0);
            $table->string('tls_protocol', 32)->default('TLSv1.3');
            $table->string('encoding', 32)->default('gzip');
            $table->string('checked_at', 64)->nullable();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('app_benchmarks');
    }
};
