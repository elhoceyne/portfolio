<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('portfolio_profiles', function (Blueprint $table) {
            $table->id();
            $table->string('full_name')->default('Souala Elhoussine');
            $table->text('headline')->nullable();
            $table->text('subheadline')->nullable();
            $table->string('location')->default('Algiers, Algeria · Remote');
            $table->string('availability_text')->nullable();
            $table->string('email')->default('e.souala@esi-sba.dz');
            $table->string('phone')->nullable();
            $table->string('website_url')->nullable();
            $table->string('github_url')->nullable();
            $table->string('linkedin_url')->nullable();
            $table->string('scholar_url')->nullable();
            $table->string('researchgate_url')->nullable();
            $table->string('orcid_url')->nullable();
            $table->string('twitter_url')->nullable();
            $table->string('bmc_url')->nullable();
            $table->string('bmc_button_text')->default('Buy me a book');
            $table->string('bmc_emoji', 16)->default('📖');
            $table->string('bmc_message')->nullable();
            $table->json('custom_links')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('portfolio_profiles');
    }
};
