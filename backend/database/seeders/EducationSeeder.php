<?php

namespace Database\Seeders;

use App\Models\Education;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EducationSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $educations = [
            [
                'title' => 'PhD in Quantum Computing',
                'institution' => 'University of Science and Technology Houari Boumediene (USTHB) — RIIMA Lab',
                'start' => '2025-11',
                'end' => '2029-11',
                'thesis' => 'Quantum-Safe Blockchain and Distributed Ledger Technologies',
                'details' => 'Ranked #1 nationally among Quantum Computing Master\'s candidates (51 admitted out of 3,000+ candidates across 7 universities). Research spans post-quantum cryptography (ML-KEM/ML-DSA), quantum-safe DLT architectures, quantum optimization (QAOA/QUBO), and fault-tolerant quantum circuit compilation.',
                'sort_order' => 10,
            ],
            [
                'title' => 'Computer Systems Engineering Degree (ISI) & Master\'s Research Track',
                'institution' => 'Higher School of Computer Science 08 May 1945, Sidi Bel Abbès (ESI-SBA)',
                'start' => '2019-09',
                'end' => '2024-10',
                'thesis' => 'Real-Time Spare Parts Detection with Deep Learning; AutoHub AI Automotive Platform',
                'details' => 'Ranked Top 10 nationally in the preparatory-cycle engineering entrance exam; achieved perfect 20/20 marks in Computer Architecture. Specialization in Computer Systems Engineering covering distributed systems, cryptography, cybersecurity, network architecture, embedded IoT, and applied deep learning.',
                'sort_order' => 20,
            ],
        ];

        foreach ($educations as $edu) {
            Education::updateOrCreate(['title' => $edu['title']], $edu);
        }
    }
}
