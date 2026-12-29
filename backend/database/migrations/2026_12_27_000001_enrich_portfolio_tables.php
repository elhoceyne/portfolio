<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            if (!Schema::hasColumn('projects', 'slug')) {
                $table->string('slug')->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('projects', 'tagline')) {
                $table->string('tagline')->nullable()->after('title');
            }
            if (!Schema::hasColumn('projects', 'pillar')) {
                $table->string('pillar', 50)->default('product')->after('category');
            }
            if (!Schema::hasColumn('projects', 'live_url')) {
                $table->string('live_url', 2048)->nullable()->after('link');
            }
            if (!Schema::hasColumn('projects', 'repo_url')) {
                $table->string('repo_url', 2048)->nullable()->after('live_url');
            }
            if (!Schema::hasColumn('projects', 'is_live')) {
                $table->boolean('is_live')->default(false)->after('repo_url');
            }
            if (!Schema::hasColumn('projects', 'architecture_summary')) {
                $table->text('architecture_summary')->nullable()->after('description');
            }
            if (!Schema::hasColumn('projects', 'screenshots')) {
                $table->json('screenshots')->nullable()->after('tech');
            }
            if (!Schema::hasColumn('projects', 'walkthrough_steps')) {
                $table->json('walkthrough_steps')->nullable()->after('screenshots');
            }
            if (!Schema::hasColumn('projects', 'metrics')) {
                $table->json('metrics')->nullable()->after('walkthrough_steps');
            }
        });

        Schema::table('experiences', function (Blueprint $table) {
            if (!Schema::hasColumn('experiences', 'slug')) {
                $table->string('slug')->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('experiences', 'location')) {
                $table->string('location')->nullable()->after('company');
            }
            if (!Schema::hasColumn('experiences', 'employment_type')) {
                $table->string('employment_type', 100)->nullable()->after('location');
            }
            if (!Schema::hasColumn('experiences', 'impact_bullets')) {
                $table->json('impact_bullets')->nullable()->after('highlight');
            }
            if (!Schema::hasColumn('experiences', 'metrics')) {
                $table->json('metrics')->nullable()->after('impact_bullets');
            }
        });

        Schema::table('publications', function (Blueprint $table) {
            if (!Schema::hasColumn('publications', 'slug')) {
                $table->string('slug')->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('publications', 'category')) {
                $table->string('category', 50)->default('paper')->after('title');
            }
            if (!Schema::hasColumn('publications', 'status')) {
                $table->string('status', 100)->nullable()->after('category');
            }
            if (!Schema::hasColumn('publications', 'metrics')) {
                $table->json('metrics')->nullable()->after('link');
            }
        });
    }

    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $cols = array_filter(
                ['slug', 'tagline', 'pillar', 'live_url', 'repo_url', 'is_live', 'architecture_summary', 'screenshots', 'walkthrough_steps', 'metrics'],
                fn ($c) => Schema::hasColumn('projects', $c)
            );
            if ($cols) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('experiences', function (Blueprint $table) {
            $cols = array_filter(
                ['slug', 'location', 'employment_type', 'impact_bullets', 'metrics'],
                fn ($c) => Schema::hasColumn('experiences', $c)
            );
            if ($cols) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('publications', function (Blueprint $table) {
            $cols = array_filter(
                ['slug', 'category', 'status', 'metrics'],
                fn ($c) => Schema::hasColumn('publications', $c)
            );
            if ($cols) {
                $table->dropColumn($cols);
            }
        });
    }
};
