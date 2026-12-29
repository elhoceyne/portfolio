<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('app_benchmarks', function (Blueprint $table) {
            $table->string('use_case')->nullable()->after('note');
            $table->string('probe_url')->nullable()->after('use_case');
            $table->unsignedInteger('ok_requests_executed')->default(0)->after('verified_requests_executed');
        });
    }

    public function down(): void
    {
        Schema::table('app_benchmarks', function (Blueprint $table) {
            $table->dropColumn(['use_case', 'probe_url', 'ok_requests_executed']);
        });
    }
};
