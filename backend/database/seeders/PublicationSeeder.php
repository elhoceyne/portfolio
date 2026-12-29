<?php

namespace Database\Seeders;

use App\Models\Publication;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class PublicationSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $items = [
            [
                'slug' => 'qcai-2026-cyber-defense-qubo',
                'title' => 'A Hybrid Quantum-Classical State-Space Framework for Cyber-Defense Optimization: LQR-to-QUBO Formulation and IBM Quantum Validation',
                'category' => 'paper',
                'status' => 'Presented at QCAI 2026 (Oct 11–12, USTHB Algiers)',
                'authors' => 'Souala, E.',
                'publication' => 'International Conference on Quantum Computing and Artificial Intelligence (QCAI 2026), USTHB Algiers. Formulates finite-horizon LQR cyber-defense control exactly into QUBO and validates QAOA execution on simulated and real IBM Quantum hardware.',
                'link' => 'https://github.com/elhoceyne/quantum-cyber-defense-optimization',
                'metrics' => [
                    ['label' => 'Venue', 'value' => 'QCAI 2026'],
                    ['label' => 'Hardware', 'value' => 'IBM Quantum QAOA'],
                ],
                'sort_order' => 10,
            ],
            [
                'slug' => 'quantum-safe-blockchain-survey',
                'title' => 'Quantum-Safe Blockchain and Distributed Ledger Technologies',
                'category' => 'paper',
                'status' => 'Doctoral Survey (In Preparation)',
                'authors' => 'Souala, E.',
                'publication' => 'USTHB RIIMA Lab PhD Research. Systematic evaluation of post-quantum cryptographic migration paths (ML-KEM, ML-DSA, hash-based signatures) for consensus protocols and distributed ledger infrastructures.',
                'link' => null,
                'metrics' => [
                    ['label' => 'Program', 'value' => 'USTHB PhD'],
                    ['label' => 'National Rank', 'value' => '#1 / 3,000+'],
                ],
                'sort_order' => 20,
            ],
            [
                'slug' => 'google-quantum-ai-vqcc',
                'title' => 'Google Quantum AI — Verifiable Quantum Circuit Compilation (VQCC) Workbench',
                'category' => 'benchmark',
                'status' => 'Active Research Harness',
                'authors' => 'Souala, E.',
                'publication' => 'Local compilation, multi-salt verification, and automated optimization harness minimizing fault-tolerant T-gate/Toffoli circuit costs across fusion-energy invsqrt Coulomb phasing benchmarks.',
                'link' => 'https://github.com/elhoceyne',
                'metrics' => [
                    ['label' => 'Target', 'value' => 'Fault-Tolerant VQCC'],
                    ['label' => 'Domain', 'value' => 'Fusion invsqrt'],
                ],
                'sort_order' => 30,
            ],
            [
                'slug' => 'oss-laravel-62445',
                'title' => 'Laravel Framework (#62445): Preserve PHPRC & INI scan dir across serve reloads',
                'category' => 'oss_pr',
                'status' => 'Upstream PR',
                'authors' => 'elhoceyne',
                'publication' => 'Preserves custom PHP runtime configuration across artisan serve process restarts.',
                'link' => 'https://github.com/laravel/framework/pull/62445',
                'metrics' => [
                    ['label' => 'Repo', 'value' => 'laravel/framework'],
                    ['label' => 'Ecosystem', 'value' => 'PHP / Web'],
                ],
                'sort_order' => 40,
            ],
            [
                'slug' => 'oss-flock-164',
                'title' => 'Flock (#164): Fix Windows npx path resolution for user directories with spaces',
                'category' => 'oss_pr',
                'status' => 'Upstream PR',
                'authors' => 'elhoceyne',
                'publication' => 'Fixes CLI child-process argument quoting on Windows environments with spaced paths.',
                'link' => 'https://github.com/flock-php/flock/pull/164',
                'metrics' => [
                    ['label' => 'Project', 'value' => 'Flock'],
                    ['label' => 'Ecosystem', 'value' => 'Dev Tooling'],
                ],
                'sort_order' => 45,
            ],
            [
                'slug' => 'oss-qiskit-c-api-17594',
                'title' => 'Qiskit Core (#17594): Unroll custom gate definitions before basis translation in C API',
                'category' => 'oss_pr',
                'status' => 'Open Upstream PR',
                'authors' => 'elhoceyne',
                'publication' => 'Upstream contribution to IBM Qiskit core transpiler C API handling custom gate definition unrolling prior to basis translation.',
                'link' => 'https://github.com/Qiskit/qiskit/pull/17594',
                'metrics' => [
                    ['label' => 'Repo', 'value' => 'Qiskit/qiskit'],
                    ['label' => 'Ecosystem', 'value' => 'Quantum SDK'],
                ],
                'sort_order' => 50,
            ],
            [
                'slug' => 'oss-qiskit-runtime-3593',
                'title' => 'Qiskit IBM Runtime (#3593): Enhance type annotations in fake_provider and api modules',
                'category' => 'oss_pr',
                'status' => 'Open Upstream PR',
                'authors' => 'elhoceyne',
                'publication' => 'Upstream Python static typing improvements across IBM Quantum Runtime fake_provider and API client layers.',
                'link' => 'https://github.com/Qiskit/qiskit-ibm-runtime/pull/3593',
                'metrics' => [
                    ['label' => 'Repo', 'value' => 'Qiskit/qiskit-ibm-runtime'],
                    ['label' => 'Ecosystem', 'value' => 'Quantum SDK'],
                ],
                'sort_order' => 60,
            ],
            [
                'slug' => 'oss-qiskit-docs-6039',
                'title' => 'Qiskit Documentation (#6039): Add frontmatter for transpiler_builtin_plugins and update tests',
                'category' => 'oss_pr',
                'status' => 'Open Upstream PR',
                'authors' => 'elhoceyne',
                'publication' => 'Upstream IBM Quantum documentation metadata and test suite contribution.',
                'link' => 'https://github.com/Qiskit/documentation/pull/6039',
                'metrics' => [
                    ['label' => 'Repo', 'value' => 'Qiskit/documentation'],
                    ['label' => 'Ecosystem', 'value' => 'Quantum SDK'],
                ],
                'sort_order' => 70,
            ],
            [
                'slug' => 'oss-iquantum-25',
                'title' => 'CloudBus / QWorld iQuantum (#25, #18, #14): Quantum backend simulation & CI fixes',
                'category' => 'oss_pr',
                'status' => 'Merged',
                'authors' => 'elhoceyne',
                'publication' => 'Merged backend simulation modules and GitHub Actions reliability fixes for the iQuantum distributed quantum computing simulator.',
                'link' => 'https://github.com/a-sawaika/iQuantum/pull/25',
                'metrics' => [
                    ['label' => 'Merged PRs', 'value' => '3'],
                    ['label' => 'Ecosystem', 'value' => 'Quantum SDK'],
                ],
                'sort_order' => 80,
            ],
            [
                'slug' => 'cert-google-qec',
                'title' => 'Hands-on Quantum Error Correction with Google Quantum AI',
                'category' => 'certification',
                'status' => 'Certified (2026)',
                'authors' => 'Google Quantum AI / Coursera',
                'publication' => 'Surface codes, logical qubits, fault-tolerant thresholds, and quantum noise mitigation.',
                'link' => null,
                'metrics' => [['label' => 'Issuer', 'value' => 'Google Quantum AI']],
                'sort_order' => 90,
            ],
            [
                'slug' => 'cert-ibm-qgss-2026',
                'title' => 'Qiskit Global Summer School 2026 — Quantum Excellence',
                'category' => 'certification',
                'status' => 'Issued Aug 2026',
                'authors' => 'IBM Quantum',
                'publication' => 'Awarded Quantum Excellence distinction for completing hands-on Qiskit labs across quantum physics, chemistry, and algorithm circuits.',
                'link' => 'https://github.com/elhoceyne/qgss-2026',
                'metrics' => [['label' => 'Issuer', 'value' => 'IBM Quantum']],
                'sort_order' => 100,
            ],
            [
                'slug' => 'cert-qvolution-2026',
                'title' => 'Q-Volution Hackathon 2026 (Track C) — Classiq & Girls in Quantum',
                'category' => 'certification',
                'status' => 'Credential ID QH-2026-149',
                'authors' => 'Classiq & Girls in Quantum',
                'publication' => 'Quantum algorithm engineering and collaborative problem-solving using Classiq synthesis platform.',
                'link' => null,
                'metrics' => [['label' => 'ID', 'value' => 'QH-2026-149']],
                'sort_order' => 110,
            ],
            [
                'slug' => 'thesis-esi-dual-2024',
                'title' => 'Real-Time Detection of Automotive Spare Parts Using Deep Learning & AutoHub Platform',
                'category' => 'thesis',
                'status' => 'Completed (Oct 2024, ESI-SBA)',
                'authors' => 'Souala, E.',
                'publication' => 'Dual Master\'s Research & Engineering Graduation Theses at ESI-SBA: CNN visual recognition pipeline integrated into the full-stack AutoHub automotive ecosystem.',
                'link' => 'https://autohub.kodotiq.com',
                'metrics' => [['label' => 'Institution', 'value' => 'ESI-SBA']],
                'sort_order' => 120,
            ],
        ];

        foreach ($items as $item) {
            Publication::updateOrCreate(['slug' => $item['slug']], $item);
        }
    }
}
