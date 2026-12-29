'use client'

import { Radio, Cpu } from 'lucide-react'

interface SystemBlueprintStageProps {
  blueprintId: string
  title: string
}

export function SystemBlueprintStage({ blueprintId, title }: SystemBlueprintStageProps) {
  if (blueprintId === 'fentec-iot') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between bg-[#090d16] p-6 text-slate-100 sm:p-8">
        <div className="observatory-grid pointer-events-none absolute inset-0 opacity-35" />
        <div className="relative z-10 flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-emerald-400" />
            <span className="font-mono text-xs text-emerald-400">FENTEC MOBILITY · LIVE IOT TELEMETRY VPS</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">UBUNTU 24.04 KVM · UFW HARDENED</span>
        </div>

        <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3.5">
            <div className="font-mono text-xs font-semibold text-blue-400">1. Edge Hardware</div>
            <p className="mt-1.5 text-xs text-slate-300">
              MiCODUS MV730 GPS trackers (H02 TCP:5013) + 6-Dock Raspberry Pi NFC charging stations.
            </p>
          </div>
          <div className="rounded-lg border border-blue-500/40 bg-blue-950/30 p-3.5">
            <div className="font-mono text-xs font-semibold text-emerald-400">2. Brokers &amp; APIs</div>
            <p className="mt-1.5 text-xs text-slate-200">
              Traccar Docker + Mosquitto MQTT (:1883 QoS 1) + PM2 Express Scooter/Station APIs + Flask SQLite telemetry.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3.5">
            <div className="font-mono text-xs font-semibold text-blue-400">3. Remote Fleet Control</div>
            <p className="mt-1.5 text-xs text-slate-300">
              Live GPS history, battery voltage monitoring, NFC dock unlock, and remote engineStop / engineResume commands.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 font-mono text-[11px] text-slate-400">
          <span>TOPICS: fentec/&lt;id&gt;/location · status · ack · cmd</span>
          <span className="text-emerald-400">6 PRODUCTION DAEMONS</span>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#090d16] p-6 text-slate-100 sm:p-8">
      <div className="observatory-grid pointer-events-none absolute inset-0 opacity-35" />
      <div className="relative z-10 flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-blue-400" />
          <span className="font-mono text-xs text-blue-400">CLINICAL AI &amp; IMAGING PIPELINE</span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">MEDGEMMA-27B · MEDSIGLIP · DICOM</span>
      </div>

      <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="font-mono text-xs font-semibold text-blue-400">DICOM Ingestion</div>
          <p className="mt-1.5 text-xs text-slate-300">
            MRI &amp; X-ray browser viewing with structured lesion annotation workflows co-designed with radiologists.
          </p>
        </div>
        <div className="rounded-lg border border-blue-500/40 bg-blue-950/30 p-3.5">
          <div className="font-mono text-xs font-semibold text-emerald-400">Multimodal Retrieval</div>
          <p className="mt-1.5 text-xs text-slate-200">
            MedSigLIP medical vision embeddings paired with grounded clinical textbook retrieval over FastAPI.
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="font-mono text-xs font-semibold text-blue-400">MedGemma-27B Tutor</div>
          <p className="mt-1.5 text-xs text-slate-300">
            Interactive diagnostic reasoning and training feedback for radiology residents and medical students.
          </p>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-slate-800 pt-3 font-mono text-[11px] text-slate-400">
        <span>{title}</span>
        <span className="text-emerald-400">GOOGLE HAI-DEF STACK</span>
      </div>
    </div>
  )
}
