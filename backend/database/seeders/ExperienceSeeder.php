<?php

namespace Database\Seeders;

use App\Models\Experience;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ExperienceSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $experiences = [
            [
                'slug' => 'akakus-oil-operations',
                'title' => 'Software Engineer',
                'company' => 'Akakus Oil Operations',
                'location' => 'On-site',
                'employment_type' => 'Full-time',
                'start' => '2026-11',
                'end' => null,
                'description' => 'Software Engineer at Akakus Oil Operations.',
                'highlight' => 'Current Position · Full-Time Software Engineer',
                'impact_bullets' => [],
                'metrics' => [],
                'tech' => [],
                'sort_order' => 10,
            ],
            [
                'slug' => 'kodotiq-co-founder',
                'title' => 'Co-Founder & Solutions Architect',
                'company' => 'Kodotiq',
                'location' => 'Algiers & Remote',
                'employment_type' => 'Co-Founder',
                'start' => '2025-09',
                'end' => null,
                'description' => 'Co-founded Kodotiq to deliver end-to-end production software, AI systems, and cloud infrastructure — operating 51 active Docker containers across Dokploy VPS clusters powering SaaS platforms across scheduling, hospitality, healthcare, education, and IoT.',
                'highlight' => '12+ live production apps · 51 active containers · Multi-cluster Dokploy & Traefik TLS fleet',
                'impact_bullets' => [
                    'Shipped and operate OpenDeskDZ (10-container prod/staging cluster), Servos Restaurant OS & KDS, AutoHub 4-actor automotive platform, Niro multi-tenant campus/event/library OS, GemGym offline-first Tauri/web OS, and FlashMind PQC study vault.',
                    'Architected FenTec Mobility IoT telemetry VPS connecting MV730 GPS scooters (Traccar H02) and 6-dock Raspberry Pi stations over Mosquitto MQTT.',
                ],
                'metrics' => [
                    ['label' => 'Live Production Apps', 'value' => '12+', 'detail' => 'Verified HTTP 200 across Dokploy VPS clusters', 'verified' => true],
                    ['label' => 'Active Containers', 'value' => '51', 'detail' => 'Dokploy + Traefik automated TLS 1.3', 'verified' => true],
                    ['label' => 'Warm Edge Latency', 'value' => '75–175 ms', 'detail' => 'Measured p50 across flagship services', 'verified' => true],
                ],
                'tech' => ['Next.js 16', 'Laravel 12', 'FastAPI', 'Rust/Tauri', 'Dokploy', 'PostgreSQL', 'Redis'],
                'sort_order' => 20,
            ],
            [
                'slug' => 'independent-freelancer',
                'title' => 'Freelance Software & AI Engineer',
                'company' => 'Freelancer (Time-to-Time Projects)',
                'location' => 'Remote',
                'employment_type' => 'Freelance · Selective',
                'start' => '2025-10',
                'end' => null,
                'description' => 'Independent freelancer accepting selective software engineering, AI/ML pipeline, and cloud architecture projects from time to time alongside full-time engineering and doctoral research.',
                'highlight' => 'Accepting selective projects from time to time · Custom AI, backend & cloud systems',
                'impact_bullets' => [
                    'Partnered with clinical radiologists to engineer MedGemma-27B RAG training workflows (RadAssist) and MRI/X-ray DICOM annotation pipelines.',
                    'Delivering targeted backend, real-time WebSocket, and containerized infrastructure engagements on a selective time-to-time basis.',
                ],
                'metrics' => [
                    ['label' => 'Availability', 'value' => 'Selective', 'detail' => 'Accepting time-to-time projects', 'verified' => true],
                    ['label' => 'Focus', 'value' => 'AI & Systems', 'detail' => 'Custom backends, RAG/CV & cloud ops', 'verified' => true],
                ],
                'tech' => ['Python', 'FastAPI', 'Laravel', 'Next.js', 'Docker', 'MedGemma / RAG'],
                'sort_order' => 25,
            ],
            [
                'slug' => 'qworld-quantum-intern',
                'title' => 'Quantum Simulation Project Intern',
                'company' => 'QWorld (iQuantum)',
                'location' => 'Remote · International Research',
                'employment_type' => 'Research Internship',
                'start' => '2026-07',
                'end' => '2026-08',
                'description' => 'Contributed backend simulation architecture and CI reliability fixes to CloudBus iQuantum, a Java toolkit for modelling and simulating distributed quantum computing environments.',
                'highlight' => '3 merged upstream PRs (#25, #18, #14) · Quantum cloud backend simulation & CI repair',
                'impact_bullets' => [
                    'Implemented backend simulation modules (`iQuantum#25`) for modelling quantum resource scheduling and execution environments.',
                    'Resolved GitHub Actions CI pipeline failures (`iQuantum#18`) and integrated cross-team contributor branches (`iQuantum#14`).',
                ],
                'metrics' => [
                    ['label' => 'Merged PRs', 'value' => '3', 'detail' => 'a-sawaika/iQuantum #25, #18, #14', 'verified' => true],
                    ['label' => 'Domain', 'value' => 'Quantum Sim', 'detail' => 'Distributed quantum cloud toolkit', 'verified' => true],
                ],
                'tech' => ['Java', 'Quantum Simulation', 'GitHub Actions', 'Qiskit'],
                'sort_order' => 30,
            ],
            [
                'slug' => 'sobiapi-backend',
                'title' => 'Backend Engineer',
                'company' => 'SobiAPI',
                'location' => 'France · Remote',
                'employment_type' => 'Full-time',
                'start' => '2025-08',
                'end' => '2025-11',
                'description' => 'Engineered production AI voice agents and event-driven automation workflows for French real estate agencies, orchestrating customer calls, coaching sessions, CRM synchronization, and calendar booking.',
                'highlight' => 'AI voice/workflow agents · NestJS microservices · n8n orchestration · Azure & GCP',
                'impact_bullets' => [
                    'Built multi-step n8n + NestJS microservice pipelines automating lead qualification, AI customer calls, document parsing, and real-time CRM/calendar synchronization.',
                    'Deployed containerized microservice environments across Azure and Google Cloud with MongoDB persistence.',
                ],
                'metrics' => [
                    ['label' => 'Architecture', 'value' => 'Microservices', 'detail' => 'NestJS + n8n event workflows', 'verified' => true],
                    ['label' => 'Market', 'value' => 'France B2B', 'detail' => 'Real estate agency automation', 'verified' => true],
                ],
                'tech' => ['NestJS', 'n8n', 'MongoDB', 'Next.js', 'Docker', 'Azure', 'GCP'],
                'sort_order' => 40,
            ],
            [
                'slug' => 'apollo-digital-solutions',
                'title' => 'Software Engineer',
                'company' => 'Apollo Digital Solutions',
                'location' => 'Algiers, Algeria · On-site',
                'employment_type' => 'Full-time',
                'start' => '2024-07',
                'end' => '2025-09',
                'description' => 'Delivered and scaled three multi-portal production SaaS ecosystems across influencer marketing (Jahir), French waste logistics (CashMétaux), and digital commerce (Tech360) over 14 months.',
                'highlight' => '3 production SaaS platforms shipped · Real-time Reverb · Apify scraping & WooCommerce sync',
                'impact_bullets' => [
                    'Built Jahir multi-portal influencer SaaS (admin, creator, brand portals) with automated Apify social analytics scraping and real-time Reverb messaging.',
                    'Developed CashMétaux logistics & dumpster rental operations platform in Laravel API + FilamentPHP for French waste routing.',
                    'Engineered Tech360 reels-driven technology marketplace in Next.js with automated WooCommerce catalog synchronization and mentored junior engineers.',
                ],
                'metrics' => [
                    ['label' => 'Flagship Platforms', 'value' => '3 SaaS', 'detail' => 'Jahir, CashMétaux, Tech360', 'verified' => true],
                    ['label' => 'Tenure', 'value' => '14 Months', 'detail' => 'Production delivery & mentorship', 'verified' => true],
                ],
                'tech' => ['Laravel', 'Next.js', 'Vue.js', 'FilamentPHP', 'Laravel Reverb', 'MySQL', 'Apify'],
                'sort_order' => 50,
            ],
            [
                'slug' => 'labri-sba-research',
                'title' => 'Research & Development Intern',
                'company' => 'LabRI-SBA (ESI-SBA)',
                'location' => 'Sidi Bel Abbès, Algeria · Hybrid',
                'employment_type' => 'Research Internship',
                'start' => '2024-01',
                'end' => '2024-10',
                'description' => 'Conducted computer vision deep learning research for real-time automotive spare-part recognition, bridging curated image datasets and CNN evaluation into the live AutoHub production ecosystem.',
                'highlight' => 'Dual Master\'s & Engineering thesis · CNN visual search pipeline · FastAPI inference service',
                'impact_bullets' => [
                    'Curated, cleaned, and labeled custom automotive spare-parts datasets and benchmarked CNN architectures for real-time camera recognition.',
                    'Integrated trained TensorFlow/OpenCV models into a containerized FastAPI inference microservice powering AutoHub visual search.',
                ],
                'metrics' => [
                    ['label' => 'Output', 'value' => '2 Theses', 'detail' => 'Master\'s Research + Engineering Graduation', 'verified' => true],
                    ['label' => 'Live Service', 'value' => '8 Containers', 'detail' => 'Deployed at autohub.kodotiq.com', 'verified' => true],
                ],
                'tech' => ['Python', 'TensorFlow', 'OpenCV', 'FastAPI', 'CNN'],
                'sort_order' => 60,
            ],
            [
                'slug' => 'sonelgaz-batna',
                'title' => 'System Engineer Intern',
                'company' => 'SPE (SONELGAZ Algerian Power Company) — Batna',
                'location' => 'Batna, Algeria · On-site',
                'employment_type' => 'Internship',
                'start' => '2023-12',
                'end' => '2024-01',
                'description' => 'Monitored enterprise power-distribution IT infrastructure, diagnosed server and network faults, and built internal operational automation tools under the Chief Computer Science Engineer.',
                'highlight' => 'Enterprise server monitoring · Infrastructure reliability · Internal operational automation',
                'impact_bullets' => [
                    'Monitored mission-critical distribution servers and resolved operational software incidents.',
                    'Built internal utilities automating repetitive administrative reporting workflows.',
                ],
                'metrics' => [
                    ['label' => 'Environment', 'value' => 'National Grid', 'detail' => 'Enterprise IT & server operations', 'verified' => true],
                ],
                'tech' => ['Linux', 'Networking', 'Server Monitoring', 'Automation'],
                'sort_order' => 70,
            ],
            [
                'slug' => 'sonelgaz-ain-djasser',
                'title' => 'System Engineer Intern',
                'company' => 'SPE (SONELGAZ Algerian Power Company) — Aïn Djasser',
                'location' => 'Aïn Djasser, Batna, Algeria · On-site',
                'employment_type' => 'Internship',
                'start' => '2022-09',
                'end' => '2022-10',
                'description' => 'Completed foundational industrial IT operations internship covering enterprise network administration, server maintenance, and troubleshooting.',
                'highlight' => 'Network maintenance · Systems administration · Industrial IT operations',
                'impact_bullets' => [
                    'Assisted with server administration, network troubleshooting, and internal tooling.',
                ],
                'metrics' => [
                    ['label' => 'Scope', 'value' => 'Enterprise IT', 'detail' => 'Network & system administration', 'verified' => true],
                ],
                'tech' => ['Networking', 'System Administration', 'Linux'],
                'sort_order' => 80,
            ],
        ];

        $activeSlugs = array_column($experiences, 'slug');
        Experience::whereNotIn('slug', $activeSlugs)->delete();

        foreach ($experiences as $exp) {
            Experience::updateOrCreate(['slug' => $exp['slug']], $exp);
        }
    }
}
