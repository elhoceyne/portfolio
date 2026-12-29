<?php

namespace Database\Seeders;

use App\Models\PortfolioProfile;
use Illuminate\Database\Seeder;

class PortfolioProfileSeeder extends Seeder
{
    public function run(): void
    {
        PortfolioProfile::firstOrCreate(
            ['id' => 1],
            PortfolioProfile::defaultAttributes()
        );
    }
}
