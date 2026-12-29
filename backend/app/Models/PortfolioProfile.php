<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PortfolioProfile extends Model
{
    protected $fillable = [
        'full_name',
        'headline',
        'subheadline',
        'location',
        'availability_text',
        'email',
        'phone',
        'website_url',
        'github_url',
        'linkedin_url',
        'scholar_url',
        'researchgate_url',
        'orcid_url',
        'twitter_url',
        'bmc_url',
        'bmc_button_text',
        'bmc_emoji',
        'bmc_message',
        'custom_links',
    ];

    protected $casts = [
        'custom_links' => 'array',
    ];

    public static function defaultAttributes(): array
    {
        return [
            'full_name' => 'Souala Elhoussine',
            'headline' => 'I solve hard problems from first principles, designing and shipping fast, reliable systems across operations, AI, and quantum computing.',
            'subheadline' => 'Computer Systems Engineer, Solutions Architect & Quantum Computing PhD Researcher — shipping verified high-throughput platforms and post-quantum systems.',
            'location' => 'Algiers, Algeria · Remote',
            'availability_text' => 'Selective Availability',
            'email' => 'e.souala@esi-sba.dz',
            'phone' => null,
            'website_url' => 'https://elhoceyne.tech',
            'github_url' => 'https://github.com/elhoceyne',
            'linkedin_url' => 'https://www.linkedin.com/in/elhoceyne/',
            'scholar_url' => 'https://scholar.google.com/citations?user=BXwJEmgAAAAJ&hl=en',
            'researchgate_url' => 'https://www.researchgate.net/profile/Souala-Elhoussine',
            'orcid_url' => null,
            'twitter_url' => null,
            'bmc_url' => 'https://www.buymeacoffee.com/elhoceyne',
            'bmc_button_text' => 'Buy me a book',
            'bmc_emoji' => '📖',
            'bmc_message' => 'Thank you. Please consider supporting me.',
            'custom_links' => [],
        ];
    }

    public function toProfileArray(): array
    {
        return [
            'id' => $this->id,
            'full_name' => $this->full_name,
            'headline' => $this->headline,
            'subheadline' => $this->subheadline,
            'location' => $this->location,
            'availability_text' => $this->availability_text,
            'email' => $this->email,
            'phone' => $this->phone,
            'website_url' => $this->website_url,
            'github_url' => $this->github_url,
            'linkedin_url' => $this->linkedin_url,
            'scholar_url' => $this->scholar_url,
            'researchgate_url' => $this->researchgate_url,
            'orcid_url' => $this->orcid_url,
            'twitter_url' => $this->twitter_url,
            'bmc_url' => $this->bmc_url,
            'bmc_button_text' => $this->bmc_button_text ?: 'Buy me a book',
            'bmc_emoji' => $this->bmc_emoji ?: '📖',
            'bmc_message' => $this->bmc_message ?: 'Thank you. Please consider supporting me.',
            'custom_links' => is_array($this->custom_links) ? $this->custom_links : [],
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
