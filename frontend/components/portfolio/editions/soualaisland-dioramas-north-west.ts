import * as THREE from 'three'
import {
  MicroVoxelBuilder,
  OSS_SHIFT_X,
  WEST_SHIFT_X,
  createLedSignTexture,
  getOrigClusterShift,
  sculptApartmentTower,
} from './soualaisland-archipelago-layout'

// =========================================================================
// SHARED ARCHITECTURE ANCHORS (0.24-UNIT MICRO-VOXEL GRID ALIGNED)
// =========================================================================
const VOXEL_UNIT = 0.24

function snapGrid(worldVal: number): number {
  return Math.round(worldVal / VOXEL_UNIT) * VOXEL_UNIT
}

// Hyperscale Data Center (-6, 0, -40)
const DC_OX = -6
const DC_OZ = -40
const DC_SUPER_TOP_LY = 124 // ~29.8m tall (twin spires up to ly = 140 ≈ 33.6m)
const DC_SKYBRIDGE_LY = 32 // y ≈ 7.8m clear walkway bridge to IBM Quantum Lab
const DC_SKYBRIDGE_Z = -38

// 6 West Chiller Plant rooftop fan centers (world X, Z)
const CHILLER_FAN_COORDS: ReadonlyArray<readonly [number, number]> = [
  [-21.12, -45.12],
  [-17.28, -45.12],
  [-21.12, -40.08],
  [-17.28, -40.08],
  [-21.12, -35.04],
  [-17.28, -35.04],
]

// 4 Central 24-Story Super-Tower rooftop fan centers (world X, Z)
const TOWER_FAN_COORDS: ReadonlyArray<readonly [number, number]> = [
  [-8.4, -42.48],
  [-3.6, -42.48],
  [-8.4, -37.68],
  [-3.6, -37.68],
]

// IBM Quantum Lab (25, 0, -38)
const QUANTUM_OX = 25
const QUANTUM_OZ = -40

// FlashMind (-20, 0, -4)
const FLASH_OX = -19.2
const FLASH_OZ = -6.24
const FLASH_VAULT_OX = -25.44
const FLASH_VAULT_OZ = -6.0

// Career HQ (28, 0, -4) — Strictly confidential-safe Akakus Energy & Kodotiq HQ
const CAREER_DERRICK_OX = 24.0
const CAREER_DERRICK_OZ = -7.68
const CAREER_PUMP_OX = 24.0
const CAREER_PUMP_OZ = -1.92
const CAREER_TOWER_OX = 31.68
const CAREER_TOWER_OZ = -2.4

// OSS CI/CD Foundry (66, 0, -50)
const OSS_OX = 66.0
const OSS_OZ = -50.0
const OSS_LANE_Z: readonly [number, number, number] = [-53.28, -50.0, -46.72]

// Island 2 Landmarks (100% clear of z ∈ [-22.5, -13.5] and x ∈ [-106.5, -97.5] highways)
const OPENDESK_OX = -118.08
const OPENDESK_OZ = -38.88
const KODOTIQ_OX = -88.32
const KODOTIQ_OZ = -39.36
const MAGIC_OX = -74.16
const MAGIC_OZ = -31.68
const MATRIX_OX = -74.16
const MATRIX_OZ = -44.4
const SERVOS_OX = -118.56
const SERVOS_OZ = -5.76
const SERVOS_OVEN_X: readonly [number, number] = [-123.36, -119.52]
const GEMGYM_OX = -118.56
const GEMGYM_OZ = 12.72
const GEMGYM_GATE_X: readonly [number, number] = [-121.44, -115.68]
const GEMGYM_GATE_Z = 7.44
const AUTOHUB_SHOWROOM_OX = -83.04
const AUTOHUB_SHOWROOM_OZ = -1.2
const AUTOHUB_GARAGE_OX = -74.4
const AUTOHUB_GARAGE_OZ = 9.6
const AUTOHUB_SPARES_OX = -89.52
const AUTOHUB_SPARES_OZ = 10.08

// =========================================================================
// INTERNAL VOXEL SCULPTING HELPERS
// =========================================================================

/**
 * Draws a 1-voxel-thick rectangular perimeter ring at height `ly`.
 * Avoids wasting roof/floor interior voxels on transparent glass-core towers.
 */
function addLocalRing(
  b: MicroVoxelBuilder,
  ox: number,
  oz: number,
  lx0: number,
  ly: number,
  lz0: number,
  w: number,
  d: number,
  color: number,
  opts?: { landmarkId?: string; nightColor?: number },
) {
  b.addLocalBox(ox, oz, lx0, ly, lz0, w, 1, 1, color, opts)
  b.addLocalBox(ox, oz, lx0, ly, lz0 + d - 1, w, 1, 1, color, opts)
  if (d > 2) {
    b.addLocalBox(ox, oz, lx0, ly, lz0 + 1, 1, 1, d - 2, color, opts)
    b.addLocalBox(ox, oz, lx0 + w - 1, ly, lz0 + 1, 1, 1, d - 2, color, opts)
  }
}

/**
 * Carves clean window openings or applies glowing window bands onto a hollow box tower.
 */
function addCurtainWallWindows(
  b: MicroVoxelBuilder,
  ox: number,
  oz: number,
  hw: number,
  hd: number,
  w: number,
  d: number,
  startY: number,
  stories: number,
  floorStep: number,
  dayColor: number,
  nightColor: number,
  landmarkId: string,
  accentNight?: number,
) {
  for (let s = 0; s < stories; s++) {
    const fy = startY + s * floorStep
    // Front (+Z) & Back (-Z) facades
    for (let lx = -hw + 2; lx <= hw - 4; lx += 3) {
      const nc = accentNight && (lx + s) % 5 === 0 ? accentNight : (lx + s * 3) % 4 === 0 ? 0x1e293b : nightColor
      b.addLocalBox(ox, oz, lx, fy, hd - 1, 2, 2, 1, dayColor, { landmarkId, nightColor: nc })
      b.addLocalBox(ox, oz, lx, fy, -hd, 2, 2, 1, dayColor, { landmarkId, nightColor: nc })
    }
    // West (-X) & East (+X) facades
    for (let lz = -hd + 2; lz <= hd - 4; lz += 3) {
      const nc = accentNight && (lz + s) % 5 === 0 ? accentNight : (lz + s * 2) % 4 === 0 ? 0x1e293b : nightColor
      b.addLocalBox(ox, oz, -hw, fy, lz, 1, 2, 2, dayColor, { landmarkId, nightColor: nc })
      b.addLocalBox(ox, oz, hw - 1, fy, lz, 1, 2, 2, dayColor, { landmarkId, nightColor: nc })
    }
  }
  // Subtle corner highlight strips
  void w
  void d
}

// =========================================================================
// 1. HYPERSCALE 24-STORY DATA CENTER CITADEL (-6, 0, -40)
// =========================================================================
function sculptHyperscaleDataCenter(b: MicroVoxelBuilder) {
  const lm = 'district-benchmarks'
  const obs = 0x0f172a
  const slate = 0x1e293b
  const titanium = 0x94a3b8
  const steel = 0x475569
  const cyanDay = 0x06b6d4
  const cyanNight = 0x38bdf8
  const emeraldDay = 0x10b981
  const emeraldNight = 0x34d399
  const amberDay = 0xf59e0b
  const amberNight = 0xfbbf24

  // --- A. CENTRAL 24-STORY TRANSPARENT GLASS-CORE MAINFRAME SUPER-TOWER ---
  // w = 30 (7.20m), d = 30 (7.20m), ly = 0..124 (~29.8m) + twin spires to ly = 140 (~33.6m)
  const tw = 30
  const td = 30
  const thw = 15
  const thd = 15

  // Sleek podium collar (ly = 0..3)
  addLocalRing(b, DC_OX, DC_OZ, -thw - 1, 0, -thd - 1, tw + 2, td + 2, slate, { landmarkId: lm })
  addLocalRing(b, DC_OX, DC_OZ, -thw - 1, 1, -thd - 1, tw + 2, td + 2, slate, { landmarkId: lm })
  addLocalRing(b, DC_OX, DC_OZ, -thw - 1, 2, -thd - 1, tw + 2, td + 2, obs, { landmarkId: lm })
  addLocalRing(b, DC_OX, DC_OZ, -thw - 1, 3, -thd - 1, tw + 2, td + 2, cyanDay, {
    landmarkId: lm,
    nightColor: cyanNight,
  })

  // 4 Corner Titanium Exo-Columns (sleek architectural corner piers)
  const cornerCoords: ReadonlyArray<readonly [number, number]> = [
    [-thw, -thd],
    [thw - 1, -thd],
    [-thw, thd - 1],
    [thw - 1, thd - 1],
  ]
  for (const [cx, cz] of cornerCoords) {
    b.addLocalBox(DC_OX, DC_OZ, cx, 3, cz, 1, DC_SUPER_TOP_LY - 3, 1, titanium, {
      landmarkId: lm,
    })
  }

  // 8 Glowing Cyan Vertical Coolant Risers flanking the 4 corner titanium columns
  const riserOffsets: ReadonlyArray<readonly [number, number]> = [
    [-thw + 1, -thd],
    [-thw, -thd + 1],
    [thw - 2, -thd],
    [thw - 1, -thd + 1],
    [-thw + 1, thd - 1],
    [-thw, thd - 2],
    [thw - 2, thd - 1],
    [thw - 1, thd - 2],
  ]
  for (const [rx, rz] of riserOffsets) {
    b.addLocalBox(DC_OX, DC_OZ, rx, 3, rz, 1, DC_SUPER_TOP_LY - 6, 1, cyanDay, {
      landmarkId: lm,
      nightColor: cyanNight,
    })
  }

  // 4 Central Face Obsidian Exo-Mullions (framing wide open recessed glass bays)
  b.addLocalBox(DC_OX, DC_OZ, 0, 3, -thd, 1, DC_SUPER_TOP_LY - 3, 1, obs, { landmarkId: lm })
  b.addLocalBox(DC_OX, DC_OZ, 0, 3, thd - 1, 1, DC_SUPER_TOP_LY - 3, 1, obs, { landmarkId: lm })
  b.addLocalBox(DC_OX, DC_OZ, -thw, 3, 0, 1, DC_SUPER_TOP_LY - 3, 1, obs, { landmarkId: lm })
  b.addLocalBox(DC_OX, DC_OZ, thw - 1, 3, 0, 1, DC_SUPER_TOP_LY - 3, 1, obs, { landmarkId: lm })

  // Central Obsidian Mainframe Power & Cooling Spine (2x2 core)
  b.addLocalBox(DC_OX, DC_OZ, -1, 3, -1, 2, DC_SUPER_TOP_LY - 5, 2, obs, { landmarkId: lm })

  // 24 Stories of Transparent Glass-Core Mainframe + 64+ Distinct Color-Coded Glowing Server Racks!
  // Story 0..23 -> fy = 4 + story * 5 (reaches ly = 119; crown = 120..124)
  // Mid-tower mechanical cooling band occupies stories 11..12 (ly = 59..68)
  for (let story = 0; story < 24; story++) {
    const fy = 4 + story * 5
    const isMechBand = story === 11 || story === 12

    // Floor slab rings every 2 stories (double-height open glass bays!) + mid-tower band
    if (story % 2 === 0 || isMechBand) {
      addLocalRing(b, DC_OX, DC_OZ, -thw, fy, -thd, tw, td, isMechBand ? titanium : obs, {
        landmarkId: lm,
      })
    }

    if (isMechBand) {
      addLocalRing(b, DC_OX, DC_OZ, -thw, fy + 2, -thd, tw, td, cyanDay, {
        landmarkId: lm,
        nightColor: cyanNight,
      })
      addLocalRing(b, DC_OX, DC_OZ, -thw + 1, fy + 3, -thd + 1, tw - 2, td - 2, steel, {
        landmarkId: lm,
      })
      continue
    }

    // 3 Color-Coded Server Clusters (64 distinct visible racks across 22 server stories!)
    // Stories 0..10 (11 floors × 4 racks = 44 racks -> Kodotiq Cloud Emerald 41+)
    // Stories 13..17 (5 floors × 2–4 racks = 12+ racks -> OpenDesk Prod/Staging Cyan 10+)
    // Stories 18..22 (5 floors × 2 racks = 10 racks -> FenTec IoT Amber 6+)
    let rackDay = emeraldDay
    let rackNight = emeraldNight
    if (story >= 13 && story <= 17) {
      rackDay = cyanDay
      rackNight = cyanNight
    } else if (story >= 18) {
      rackDay = amberDay
      rackNight = amberNight
    }

    const ry = fy + 1
    // South & North visible server racks (sleek 4×3×1 blade racks with glowing status LED bars)
    b.addLocalBox(DC_OX, DC_OZ, -9, ry, 10, 4, 3, 1, obs, { landmarkId: lm })
    b.addLocalBox(DC_OX, DC_OZ, -8, ry + 1, 10, 2, 1, 1, rackDay, {
      landmarkId: lm,
      nightColor: rackNight,
    })
    b.addLocalBox(DC_OX, DC_OZ, 5, ry, 10, 4, 3, 1, obs, { landmarkId: lm })
    b.addLocalBox(DC_OX, DC_OZ, 6, ry + 1, 10, 2, 1, 1, rackDay, {
      landmarkId: lm,
      nightColor: rackNight,
    })

    b.addLocalBox(DC_OX, DC_OZ, -9, ry, -11, 4, 3, 1, obs, { landmarkId: lm })
    b.addLocalBox(DC_OX, DC_OZ, -8, ry + 1, -11, 2, 1, 1, rackDay, {
      landmarkId: lm,
      nightColor: rackNight,
    })
    b.addLocalBox(DC_OX, DC_OZ, 5, ry, -11, 4, 3, 1, obs, { landmarkId: lm })
    b.addLocalBox(DC_OX, DC_OZ, 6, ry + 1, -11, 2, 1, 1, rackDay, {
      landmarkId: lm,
      nightColor: rackNight,
    })

    // West & East recessed server racks on alternating stories
    const sideOffset = story % 2 === 0 ? -8 : 4
    b.addLocalBox(DC_OX, DC_OZ, -11, ry, sideOffset, 1, 3, 4, obs, { landmarkId: lm })
    b.addLocalBox(DC_OX, DC_OZ, -11, ry + 1, sideOffset + 1, 1, 1, 2, rackDay, {
      landmarkId: lm,
      nightColor: rackNight,
    })
    b.addLocalBox(DC_OX, DC_OZ, 10, ry, -sideOffset - 3, 1, 3, 4, obs, { landmarkId: lm })
    b.addLocalBox(DC_OX, DC_OZ, 10, ry + 1, -sideOffset - 2, 1, 1, 2, rackDay, {
      landmarkId: lm,
      nightColor: rackNight,
    })
  }

  // Rooftop Helipad & Cooling Crown (ly = 121..125)
  b.addLocalBox(DC_OX, DC_OZ, -thw, 121, -thd, tw, 3, td, obs, { landmarkId: lm, hollow: true })
  addLocalRing(b, DC_OX, DC_OZ, -thw, 124, -thd, tw, td, emeraldDay, {
    landmarkId: lm,
    nightColor: emeraldNight,
  })
  addLocalRing(b, DC_OX, DC_OZ, -thw + 1, 125, -thd + 1, tw - 2, td - 2, titanium, {
    landmarkId: lm,
  })

  // Central Rooftop Helipad "H" Marking on ly = 123
  b.addLocalBox(DC_OX, DC_OZ, -4, 123, -4, 9, 1, 9, slate, { landmarkId: lm })
  b.addLocalBox(DC_OX, DC_OZ, -2, 124, -3, 1, 1, 7, amberDay, {
    landmarkId: lm,
    nightColor: amberNight,
  })
  b.addLocalBox(DC_OX, DC_OZ, 2, 124, -3, 1, 1, 7, amberDay, {
    landmarkId: lm,
    nightColor: amberNight,
  })
  b.addLocalBox(DC_OX, DC_OZ, -1, 124, 0, 3, 1, 1, amberDay, {
    landmarkId: lm,
    nightColor: amberNight,
  })

  // 4 Rooftop Circular Cooling Fan Cowlings (matched to TOWER_FAN_COORDS)
  for (const [fx, fz] of TOWER_FAN_COORDS) {
    b.addLocalCylinder(fx, fz, 0, 124, 0, 3.1, 2, steel, { landmarkId: lm, hollow: true })
  }

  // Twin Comms / Telemetry Spires up to ly = 140 (~33.6m)
  for (const sx of [-12, 11]) {
    b.addLocalBox(DC_OX, DC_OZ, sx, 124, -12, 2, 5, 2, titanium, { landmarkId: lm })
    b.addLocalBox(DC_OX, DC_OZ, sx, 129, -12, 1, 10, 1, 0xe2e8f0, { landmarkId: lm })
    b.addLocal(DC_OX, DC_OZ, sx, 139, -12, 0xf43f5e, {
      landmarkId: lm,
      nightColor: 0xfb7185,
    })
    b.addLocal(DC_OX, DC_OZ, sx, 140, -12, cyanDay, {
      landmarkId: lm,
      nightColor: cyanNight,
    })
  }

  // --- B. WEST LIQUID-COOLING CHILLER PLANT WING (x ∈ [-24, -14.5], z ∈ [-51, -29]) ---
  const chOx = -19.2
  const chOz = -40.08
  b.addLocalBox(chOx, chOz, -12, 0, -27, 24, 11, 54, slate, { landmarkId: lm, hollow: true })
  addLocalRing(b, chOx, chOz, -12, 11, -27, 24, 54, steel, { landmarkId: lm })
  // Industrial louver stripes along the west facade
  for (let lz = -23; lz <= 23; lz += 6) {
    b.addLocalBox(chOx, chOz, -12, 2, lz, 1, 7, 2, obs, { landmarkId: lm })
    b.addLocalBox(chOx, chOz, -12, 5, lz, 1, 2, 1, cyanDay, {
      landmarkId: lm,
      nightColor: cyanNight,
    })
  }

  // 6 Circular Rooftop Fan Cowlings (matched to CHILLER_FAN_COORDS)
  for (const [fx, fz] of CHILLER_FAN_COORDS) {
    b.addLocalCylinder(fx, fz, 0, 11, 0, 3.8, 3, titanium, { landmarkId: lm, hollow: true })
  }

  // Frost-Cyan Cryo Coolant Manifolds bridging Chiller Wing -> Central Super-Tower
  for (const mz of [-45.12, -40.08, -35.04]) {
    b.addLocalBox(-13.44, mz, -10, 6, 0, 16, 1, 2, cyanDay, {
      landmarkId: lm,
      nightColor: cyanNight,
    })
    b.addLocalBox(-13.44, mz, -10, 8, 0, 16, 1, 1, titanium, { landmarkId: lm })
  }

  // Ocean Heat-Exchanger Intake Pipes running north from Chiller Wing toward Northern Cliff Headland
  for (const px of [-17.04, -15.36]) {
    b.addLocalBox(px, -59.0, 0, 3, -36, 1, 1, 72, cyanDay, {
      landmarkId: lm,
      nightColor: cyanNight,
    })
    for (let lz = -32; lz <= 32; lz += 16) {
      b.addLocalBox(px, -59.0, 0, 0, lz, 1, 3, 1, steel, { landmarkId: lm })
    }
  }

  // --- C. EAST HIGH-VOLTAGE SUBSTATION & BACKUP UPS GENERATOR WING (x ∈ [+2, +11], z ∈ [-51, -28]) ---
  addLocalRing(b, 6.72, -39.6, -16, 0, -40, 32, 80, steel, { landmarkId: lm })

  // 4 Yellow Caterpillar-Style Backup Diesel/UPS Generators
  const genZCoords = [-47.52, -42.24, -36.96, -31.68]
  for (const gz of genZCoords) {
    b.addLocalBox(8.16, gz, -5, 0, -4, 11, 7, 8, amberDay, { landmarkId: lm, hollow: true })
    addLocalRing(b, 8.16, gz, -5, 7, -4, 11, 8, slate, { landmarkId: lm })
    b.addLocalBox(8.16, gz, 5, 2, -2, 1, 3, 4, obs, { landmarkId: lm })
    b.addLocalBox(8.16, gz, -4, 7, -2, 1, 5, 1, titanium, { landmarkId: lm })
    b.addLocal(8.16, gz, -5, 5, 0, emeraldDay, { landmarkId: lm, nightColor: emeraldNight })
  }

  // High-Voltage Transformer Coils & Porcelain Insulator Stacks
  for (const tz of [-45.6, -39.6, -33.6]) {
    b.addLocalBox(3.6, tz, -3, 0, -3, 6, 6, 6, slate, { landmarkId: lm, hollow: true })
    b.addLocalBox(3.6, tz, -2, 2, -3, 4, 1, 1, 0xd97706, { landmarkId: lm })
    b.addLocalBox(3.6, tz, -2, 4, -3, 4, 1, 1, 0xd97706, { landmarkId: lm })
    b.addLocalBox(3.6, tz, -1, 6, -1, 1, 5, 1, 0xe2e8f0, { landmarkId: lm })
    b.addLocalBox(3.6, tz, 1, 6, -1, 1, 5, 1, 0xe2e8f0, { landmarkId: lm })
    b.addLocalBox(3.6, tz, -1, 11, -1, 3, 1, 1, cyanDay, {
      landmarkId: lm,
      nightColor: cyanNight,
    })
  }

  // Glowing Elevated Glass Cryo-Data Skybridge (y ≈ 7.8, z = -38) linking Super-Tower -> IBM Quantum Lab!
  const sbStartGx = b.toGrid(-2.16)
  const sbEndGx = b.toGrid(19.2)
  const sbGz = b.toGrid(DC_SKYBRIDGE_Z)
  const sbLen = sbEndGx - sbStartGx + 1
  b.addBox(sbStartGx, DC_SKYBRIDGE_LY, sbGz - 2, sbLen, 1, 5, obs, { landmarkId: lm })
  b.addBox(sbStartGx, DC_SKYBRIDGE_LY + 1, sbGz - 2, sbLen, 1, 1, cyanDay, {
    landmarkId: lm,
    nightColor: cyanNight,
  })
  b.addBox(sbStartGx, DC_SKYBRIDGE_LY + 1, sbGz + 2, sbLen, 1, 1, cyanDay, {
    landmarkId: lm,
    nightColor: cyanNight,
  })
  b.addBox(sbStartGx, DC_SKYBRIDGE_LY + 5, sbGz - 2, sbLen, 1, 1, titanium, { landmarkId: lm })
  b.addBox(sbStartGx, DC_SKYBRIDGE_LY + 5, sbGz + 2, sbLen, 1, 1, titanium, { landmarkId: lm })
  for (let gx = sbStartGx + 4; gx <= sbEndGx - 4; gx += 12) {
    b.addBox(gx, DC_SKYBRIDGE_LY + 1, sbGz - 2, 1, 5, 1, titanium, { landmarkId: lm })
    b.addBox(gx, DC_SKYBRIDGE_LY + 1, sbGz + 2, 1, 5, 1, titanium, { landmarkId: lm })
    b.addBox(gx, DC_SKYBRIDGE_LY + 5, sbGz - 1, 1, 1, 3, slate, { landmarkId: lm })
  }

  // --- D. SOUTH NOC GLASS COMMAND ATRIUM (x ∈ [-14, +2], z ∈ [-28, -24.5]) ---
  const nocOx = -6.0
  const nocOz = -26.88
  b.addLocalBox(nocOx, nocOz, -20, 0, -6, 40, 13, 12, obs, { landmarkId: lm, hollow: true })
  // Cantilevered upper glass roof rim facing the z = -18 highway
  addLocalRing(b, nocOx, nocOz, -22, 13, -6, 44, 15, slate, { landmarkId: lm })
  addLocalRing(b, nocOx, nocOz, -22, 14, -6, 44, 15, emeraldDay, {
    landmarkId: lm,
    nightColor: emeraldNight,
  })
  // Emerald-framed grand entrance portal facing south
  b.addLocalBox(nocOx, nocOz, -7, 0, 5, 14, 11, 1, emeraldDay, {
    landmarkId: lm,
    nightColor: emeraldNight,
  })
  // Carve wide walk-in glass lobby doorway (lx = -6..+5, ly = 0..9) revealing NOC command atrium
  for (let lx = -6; lx <= 5; lx++) {
    for (let ly = 0; ly <= 9; ly++) {
      b.removeCell(b.toGrid(nocOx) + lx, ly, b.toGrid(nocOz) + 5)
    }
  }
  // Glowing panoramic NOC wall displays inside the atrium
  b.addLocalBox(nocOx, nocOz, -11, 3, -3, 7, 4, 1, cyanDay, {
    landmarkId: lm,
    nightColor: cyanNight,
  })
  b.addLocalBox(nocOx, nocOz, -3, 3, -3, 6, 4, 1, emeraldDay, {
    landmarkId: lm,
    nightColor: emeraldNight,
  })
  b.addLocalBox(nocOx, nocOz, 4, 3, -3, 7, 4, 1, amberDay, {
    landmarkId: lm,
    nightColor: amberNight,
  })
  // Central 3-monitor SRE operator command desk inside glass atrium facing panoramic NOC displays
  b.addLocalBox(nocOx, nocOz, -4, 0, -1, 8, 3, 2, slate, { landmarkId: lm })
  b.addLocalBox(nocOx, nocOz, -4, 3, -1, 2, 2, 1, cyanDay, {
    landmarkId: lm,
    nightColor: cyanNight,
  })
  b.addLocalBox(nocOx, nocOz, -1, 3, -1, 2, 2, 1, emeraldDay, {
    landmarkId: lm,
    nightColor: emeraldNight,
  })
  b.addLocalBox(nocOx, nocOz, 2, 3, -1, 2, 2, 1, amberDay, {
    landmarkId: lm,
    nightColor: amberNight,
  })
  b.addLocalBox(nocOx, nocOz, -3, 0, 1, 2, 2, 1, obs, { landmarkId: lm })
  b.addLocalBox(nocOx, nocOz, 1, 0, 1, 2, 2, 1, obs, { landmarkId: lm })
  // Side showcase windows on NOC atrium
  for (let lx = -17; lx <= -9; lx += 4) {
    b.addLocalBox(nocOx, nocOz, lx, 3, 5, 3, 6, 1, 0x0ea5e9, {
      landmarkId: lm,
      nightColor: cyanNight,
    })
  }
  for (let lx = 8; lx <= 16; lx += 4) {
    b.addLocalBox(nocOx, nocOz, lx, 3, 5, 3, 6, 1, 0x0ea5e9, {
      landmarkId: lm,
      nightColor: cyanNight,
    })
  }
}

// =========================================================================
// 2. IBM QUANTUM CRYOGENICS LAB & QFF-26 / QTC COURTYARD (25, 0, -38)
// =========================================================================
function sculptQuantumLab(b: MicroVoxelBuilder) {
  const lm = 'district-research'
  const obs = 0x0f172a
  const slate = 0x1e293b
  const gold = 0xf59e0b
  const goldBright = 0xfbbf24
  const cyan = 0x06b6d4
  const cyanGlow = 0x38bdf8
  const qiskitPurple = 0x8b5cf6
  const qiskitGlow = 0xa78bfa
  const silver = 0xcbd5e1

  // Circular Dark Obsidian Observatory Deck (hollow tiered rings)
  b.addLocalCylinder(QUANTUM_OX, QUANTUM_OZ, 0, 0, 0, 18, 2, obs, {
    landmarkId: lm,
    hollow: true,
  })
  b.addLocalCylinder(QUANTUM_OX, QUANTUM_OZ, 0, 2, 0, 18, 1, cyan, {
    landmarkId: lm,
    hollow: true,
    nightColor: cyanGlow,
  })
  // Inner pedestal dais under the dilution chandelier
  b.addLocalCylinder(QUANTUM_OX, QUANTUM_OZ, 0, 0, 0, 6, 2, slate, { landmarkId: lm, hollow: true })
  b.addLocalCylinder(QUANTUM_OX, QUANTUM_OZ, 0, 2, 0, 5, 1, cyan, {
    landmarkId: lm,
    hollow: true,
    nightColor: cyanGlow,
  })

  // 4 Gantry Towers suspending the 5-Stage Golden Dilution Refrigerator Chandelier
  const gantryDirs: ReadonlyArray<readonly [number, number]> = [
    [-12, -12],
    [11, -12],
    [-12, 11],
    [11, 11],
  ]
  for (const [gx, gz] of gantryDirs) {
    b.addLocalBox(QUANTUM_OX, QUANTUM_OZ, gx, 0, gz, 2, 40, 2, slate, { landmarkId: lm })
    b.addLocalBox(QUANTUM_OX, QUANTUM_OZ, gx, 4, gz, 1, 32, 1, cyan, {
      landmarkId: lm,
      nightColor: cyanGlow,
    })
  }
  // Upper suspension gantry ring + crossbeams at ly = 38..40
  b.addLocalCylinder(QUANTUM_OX, QUANTUM_OZ, 0, 39, 0, 16, 1, obs, {
    landmarkId: lm,
    hollow: true,
  })
  b.addLocalBox(QUANTUM_OX, QUANTUM_OZ, -12, 40, 0, 25, 1, 1, silver, { landmarkId: lm })
  b.addLocalBox(QUANTUM_OX, QUANTUM_OZ, 0, 40, -12, 1, 1, 25, silver, { landmarkId: lm })

  // 5-Stage Golden Dilution Refrigerator Chandelier (tapered gold flanges from ly = 36 down to 14)
  const stages: ReadonlyArray<readonly [number, number]> = [
    [36, 6.5], // 50K stage
    [31, 5.4], // 4K stage
    [26, 4.4], // Still stage
    [21, 3.4], // Cold plate
    [16, 2.4], // 15mK Mixing Chamber
  ]
  for (const [sy, rad] of stages) {
    b.addLocalCylinder(QUANTUM_OX, QUANTUM_OZ, 0, sy, 0, rad, 1, gold, {
      landmarkId: lm,
      nightColor: goldBright,
    })
  }
  // Vertical cryogenic coax rods connecting the 5 stages
  for (const [rx, rz] of [
    [-2, -2],
    [2, -2],
    [-2, 2],
    [2, 2],
  ]) {
    b.addLocalBox(QUANTUM_OX, QUANTUM_OZ, rx, 17, rz, 1, 22, 1, silver, { landmarkId: lm })
  }
  // Glowing 15mK quantum chip mixing chamber at bottom tip
  b.addLocalBox(QUANTUM_OX, QUANTUM_OZ, -1, 13, -1, 3, 3, 3, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })

  // Twin Liquid-Helium Cryo-Dewar Silo Tanks on East Pad (x = 32.6, z = -47 & -41.5)
  for (const dz of [-47.04, -41.52]) {
    b.addLocalCylinder(32.64, dz, 0, 0, 0, 3.4, 14, silver, { landmarkId: lm, hollow: true })
    b.addLocalCylinder(32.64, dz, 0, 14, 0, 2.6, 1, 0x94a3b8, { landmarkId: lm })
    b.addLocalBox(32.64, dz, -3, 3, 0, 1, 9, 1, cyan, {
      landmarkId: lm,
      nightColor: cyanGlow,
    })
    b.addLocalBox(30.24, dz, -10, 13, 0, 13, 1, 1, cyan, {
      landmarkId: lm,
      nightColor: cyanGlow,
    })
  }

  // Front Qiskit Fall Fest & QTC Hackathon Courtyard (z ∈ [-31.5, -27.2])
  const qOz = -29.28
  addLocalRing(b, QUANTUM_OX, qOz, -24, 0, -7, 48, 15, slate, { landmarkId: lm })
  // Glowing Qiskit Terminal Podium at center (25, 0, -29.28)
  b.addLocalBox(QUANTUM_OX, qOz, -4, 0, -3, 8, 5, 6, obs, { landmarkId: lm, hollow: true })
  b.addLocalBox(QUANTUM_OX, qOz, -3, 5, -2, 6, 4, 4, qiskitPurple, {
    landmarkId: lm,
    nightColor: qiskitGlow,
  })
  b.addLocalBox(QUANTUM_OX, qOz, -2, 9, -1, 4, 2, 2, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
  // 4 Hackathon team workstations flanking the podium
  for (const hx of [-17, -10, 8, 15]) {
    b.addLocalBox(QUANTUM_OX, qOz, hx, 0, -2, 5, 3, 4, slate, { landmarkId: lm })
    b.addLocalBox(QUANTUM_OX, qOz, hx + 1, 3, -1, 3, 2, 1, cyan, {
      landmarkId: lm,
      nightColor: cyanGlow,
    })
  }
}

// =========================================================================
// 3. FLASHMIND 8-STORY AI NEURAL TOWER & SHA-256 VAULT (-20, 0, -4)
// =========================================================================
function sculptFlashMind(b: MicroVoxelBuilder) {
  const lm = 'bldg-flashmind'
  const navy = 0x0f172a
  const navyMid = 0x1e3a5f
  const gold = 0xeab308
  const goldGlow = 0xfef08a
  const steel = 0x475569
  const steelLight = 0x64748b

  // 8-Story Navy-Gold Neural Tower (w = 16, d = 14, h = 38 ≈ 9.1m)
  const w = 16
  const d = 14
  const hw = 8
  const hd = 7
  b.addLocalBox(FLASH_OX, FLASH_OZ, -hw, 0, -hd, w, 38, d, navyMid, {
    landmarkId: lm,
    hollow: true,
  })
  // Corner gold structural ribs
  for (const [cx, cz] of [
    [-hw, -hd],
    [hw - 1, -hd],
    [-hw, hd - 1],
    [hw - 1, hd - 1],
  ]) {
    b.addLocalBox(FLASH_OX, FLASH_OZ, cx, 0, cz, 1, 40, 1, gold, {
      landmarkId: lm,
      nightColor: goldGlow,
    })
  }
  // 8 stories of luminous study & neural windows
  addCurtainWallWindows(
    b,
    FLASH_OX,
    FLASH_OZ,
    hw,
    hd,
    w,
    d,
    4,
    7,
    5,
    0x38bdf8,
    0xfef08a,
    lm,
    0x38bdf8,
  )
  // Carve East walk-in doorway (lx = hw - 1, lz = -3..+2, ly = 0..11) into ground-floor study lounge
  for (let lz = -3; lz <= 2; lz++) {
    for (let ly = 0; ly <= 11; ly++) {
      b.removeCell(b.toGrid(FLASH_OX) + hw - 1, ly, b.toGrid(FLASH_OZ) + lz)
    }
  }
  // Gold entrance portal frame on East facade + interior ground-floor ceiling slab (ly = 13)
  b.addLocalBox(FLASH_OX, FLASH_OZ, hw - 1, 0, -4, 1, 13, 1, gold, {
    landmarkId: lm,
    nightColor: goldGlow,
  })
  b.addLocalBox(FLASH_OX, FLASH_OZ, hw - 1, 0, 3, 1, 13, 1, gold, {
    landmarkId: lm,
    nightColor: goldGlow,
  })
  b.addLocalBox(FLASH_OX, FLASH_OZ, hw - 1, 12, -4, 1, 1, 8, gold, {
    landmarkId: lm,
    nightColor: goldGlow,
  })
  b.addLocalBox(FLASH_OX, FLASH_OZ, -hw + 1, 13, -hd + 1, w - 2, 1, d - 2, navy, {
    landmarkId: lm,
  })
  // Furnish ground-floor study lounge with glowing AI flashcard holo-desks (clear of East entrance)
  for (const dz of [-4, 1]) {
    b.addLocalBox(FLASH_OX, FLASH_OZ, -6, 0, dz, 4, 3, 3, navy, { landmarkId: lm })
    b.addLocalBox(FLASH_OX, FLASH_OZ, -6, 3, dz, 4, 1, 3, gold, { landmarkId: lm })
    b.addLocalBox(FLASH_OX, FLASH_OZ, -5, 4, dz + 1, 2, 2, 1, 0x06b6d4, {
      landmarkId: lm,
      nightColor: 0x38bdf8,
    })
  }
  // West wall glowing spaced-repetition holo-board inside lounge
  b.addLocalBox(FLASH_OX, FLASH_OZ, -hw + 1, 3, -3, 1, 6, 6, 0x06b6d4, {
    landmarkId: lm,
    nightColor: 0x38bdf8,
  })
  // Crown neural ring
  addLocalRing(b, FLASH_OX, FLASH_OZ, -hw - 1, 38, -hd - 1, w + 2, d + 2, navy, { landmarkId: lm })
  addLocalRing(b, FLASH_OX, FLASH_OZ, -hw, 39, -hd, w, d, gold, {
    landmarkId: lm,
    nightColor: goldGlow,
  })

  // Open Voxel Tome Atrium at South Front (x = -19.2, z = -2.4)
  const tomeOz = -2.4
  addLocalRing(b, FLASH_OX, tomeOz, -7, 0, -5, 14, 10, navy, { landmarkId: lm })
  // Sculpted open Voxel Tome monument (left & right angled cream pages + golden spine!)
  b.addLocalBox(FLASH_OX, tomeOz, -5, 1, -2, 10, 1, 6, gold, { landmarkId: lm })
  b.addLocalBox(FLASH_OX, tomeOz, -5, 2, -1, 4, 2, 4, 0xfef3c7, {
    landmarkId: lm,
    nightColor: goldGlow,
  })
  b.addLocalBox(FLASH_OX, tomeOz, 1, 2, -1, 4, 2, 4, 0xfef3c7, {
    landmarkId: lm,
    nightColor: goldGlow,
  })
  b.addLocalBox(FLASH_OX, tomeOz, -4, 4, 0, 3, 1, 2, 0x38bdf8, {
    landmarkId: lm,
    nightColor: 0x7dd3fc,
  })
  b.addLocalBox(FLASH_OX, tomeOz, 1, 4, 0, 3, 1, 2, 0x38bdf8, {
    landmarkId: lm,
    nightColor: 0x7dd3fc,
  })

  // Armored Steel SHA-256 Bank-Vault Wing (west of tower, x ≈ -25.4, z ≈ -6.0)
  b.addLocalBox(FLASH_VAULT_OX, FLASH_VAULT_OZ, -6, 0, -7, 12, 14, 14, steel, {
    landmarkId: lm,
    hollow: true,
  })
  // Beveled vault roof rim & armored steel corner plates
  addLocalRing(b, FLASH_VAULT_OX, FLASH_VAULT_OZ, -5, 14, -6, 10, 12, steelLight, { landmarkId: lm })
  // Recessed dark circular vault door frame on south face (wheel attaches at z = -2.1)
  b.addLocalBox(FLASH_VAULT_OX, FLASH_VAULT_OZ, -4, 3, 6, 8, 8, 1, navy, { landmarkId: lm })
  b.addLocalBox(FLASH_VAULT_OX, FLASH_VAULT_OZ, -5, 2, 6, 10, 1, 1, gold, { landmarkId: lm })
  b.addLocalBox(FLASH_VAULT_OX, FLASH_VAULT_OZ, -5, 11, 6, 10, 1, 1, gold, { landmarkId: lm })

  // Courtyard Study Benches (z ≈ +0.72, cleanly inside collider z <= 2.0)
  for (const bx of [-25.0, -19.2, -14.2]) {
    b.addLocalBox(bx, 0.72, -3, 0, -1, 6, 2, 2, 0x92400e, { landmarkId: lm })
    b.addLocalBox(bx, 0.72, -3, 2, -1, 6, 1, 1, gold, { landmarkId: lm })
  }
}

// =========================================================================
// 4. CAREER HQ — AKAKUS ENERGY DERRICK & 8-STORY CONTROL TOWER (28, 0, -4)
// =========================================================================
function sculptCareerHQ(b: MicroVoxelBuilder) {
  const lm = 'district-career'
  const obs = 0x0f172a
  const slate = 0x1e293b
  const steel = 0x64748b
  const silver = 0xcbd5e1
  const amber = 0xf59e0b
  const amberGlow = 0xfbbf24

  // Lattice Steel Drilling Derrick (ly = 0..42, tapering 4-leg truss)
  for (let ly = 0; ly <= 42; ly++) {
    const spread = Math.max(1, Math.round(5.5 - (ly / 42) * 4.2))
    const col = ly % 4 < 2 ? steel : 0x94a3b8
    b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, -spread, ly, -spread, col, { landmarkId: lm })
    b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, spread, ly, -spread, col, { landmarkId: lm })
    b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, -spread, ly, spread, col, { landmarkId: lm })
    b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, spread, ly, spread, col, { landmarkId: lm })

    // Horizontal cross-braces every 6 layers
    if (ly > 0 && ly % 6 === 0) {
      for (let k = -spread; k <= spread; k++) {
        b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, k, ly, -spread, steel, { landmarkId: lm })
        b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, k, ly, spread, steel, { landmarkId: lm })
        b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, -spread, ly, k, steel, { landmarkId: lm })
        b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, spread, ly, k, steel, { landmarkId: lm })
      }
    }
  }
  // Crown block & amber aviation beacon
  b.addLocalBox(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, -2, 42, -2, 5, 2, 5, amber, {
    landmarkId: lm,
  })
  b.addLocal(CAREER_DERRICK_OX, CAREER_DERRICK_OZ, 0, 44, 0, 0xf43f5e, {
    landmarkId: lm,
    nightColor: 0xfb7185,
  })

  // Pumpjack concrete plinth south of derrick (for animated rocking pumpjack beam!)
  b.addLocalBox(CAREER_PUMP_OX, CAREER_PUMP_OZ, -5, 0, -3, 10, 2, 6, slate, { landmarkId: lm })

  // Twin Silver Storage Silos (north-east of derrick)
  for (const sx of [29.28, 33.12]) {
    b.addLocalCylinder(sx, -8.88, 0, 0, 0, 3.2, 12, silver, { landmarkId: lm, hollow: true })
    b.addLocalCylinder(sx, -8.88, 0, 9, 0, 3.3, 1, amber, {
      landmarkId: lm,
      hollow: true,
      nightColor: amberGlow,
    })
    b.addLocalCylinder(sx, -8.88, 0, 12, 0, 2.5, 1, 0x94a3b8, { landmarkId: lm })
  }

  // 8-Story Obsidian & Amber Software Control Tower (w = 14, d = 14, h = 38 ≈ 9.1m + antennas)
  const tw = 14
  const td = 14
  const thw = 7
  const thd = 7
  b.addLocalBox(CAREER_TOWER_OX, CAREER_TOWER_OZ, -thw, 0, -thd, tw, 38, td, obs, {
    landmarkId: lm,
    hollow: true,
  })
  addCurtainWallWindows(
    b,
    CAREER_TOWER_OX,
    CAREER_TOWER_OZ,
    thw,
    thd,
    tw,
    td,
    4,
    7,
    5,
    amber,
    amberGlow,
    lm,
    0x38bdf8,
  )
  // Top cantilevered glass control deck & twin antennas
  addLocalRing(b, CAREER_TOWER_OX, CAREER_TOWER_OZ, -thw - 1, 38, -thd - 1, tw + 2, td + 2, slate, {
    landmarkId: lm,
  })
  addLocalRing(b, CAREER_TOWER_OX, CAREER_TOWER_OZ, -thw - 1, 39, -thd - 1, tw + 2, td + 2, amber, {
    landmarkId: lm,
    nightColor: amberGlow,
  })
  b.addLocalBox(CAREER_TOWER_OX, CAREER_TOWER_OZ, -4, 39, -4, 1, 10, 1, silver, { landmarkId: lm })
  b.addLocalBox(CAREER_TOWER_OX, CAREER_TOWER_OZ, 3, 39, -4, 1, 8, 1, silver, { landmarkId: lm })
  b.addLocal(CAREER_TOWER_OX, CAREER_TOWER_OZ, -4, 49, -4, amber, {
    landmarkId: lm,
    nightColor: amberGlow,
  })
}

// =========================================================================
// 5. SUB-ISLAND 1B: OPEN-SOURCE 5-STORY CI/CD FOUNDRY (66, 0, -50)
// =========================================================================
function sculptOssFoundry(b: MicroVoxelBuilder) {
  const lm = 'district-oss'
  const dark = 0x111827
  const slate = 0x1f2937
  const rose = 0xf43f5e
  const roseGlow = 0xfb7185
  const amber = 0xf59e0b
  const amberGlow = 0xfbbf24
  const cyan = 0x06b6d4
  const cyanGlow = 0x38bdf8
  const emerald = 0x10b981
  const emeraldGlow = 0x34d399

  // 5-Story Dark CI/CD Foundry Building (east side of islet, x ∈ [68, 74.5], z ∈ [-56.5, -43.5])
  const bOx = 71.28
  b.addLocalBox(bOx, OSS_OZ, -9, 0, -11, 18, 22, 22, dark, { landmarkId: lm, hollow: true })
  addCurtainWallWindows(b, bOx, OSS_OZ, 9, 11, 18, 22, 3, 4, 5, 0x334155, roseGlow, lm, cyanGlow)
  addLocalRing(b, bOx, OSS_OZ, -9, 22, -11, 18, 22, rose, {
    landmarkId: lm,
    nightColor: roseGlow,
  })

  // 3-Lane Git Branch Merge Conveyor (West x = 58.2 -> MERGED Core x = 67.8)
  const laneColors: ReadonlyArray<readonly [number, number]> = [
    [rose, roseGlow], // Lane 0: Laravel #62445
    [amber, amberGlow], // Lane 1: Flock #164
    [cyan, cyanGlow], // Lane 2: IBM Qiskit / iQuantum
  ]
  const startGx = b.toGrid(58.32)
  const endGx = b.toGrid(67.68)
  const len = endGx - startGx + 1
  for (let i = 0; i < 3; i++) {
    const gz = b.toGrid(OSS_LANE_Z[i])
    const [dayC, nightC] = laneColors[i]
    b.addBox(startGx, 0, gz, len, 1, 1, slate, { landmarkId: lm })
    b.addBox(startGx, 1, gz, len, 1, 1, dayC, { landmarkId: lm, nightColor: nightC })
  }
  // Orthogonal merge bus connecting outer lanes into the central MERGED core
  const mergeGx = b.toGrid(67.68)
  b.addBox(mergeGx, 0, b.toGrid(OSS_LANE_Z[0]), 2, 2, b.toGrid(OSS_LANE_Z[2]) - b.toGrid(OSS_LANE_Z[0]) + 1, emerald, {
    landmarkId: lm,
    nightColor: emeraldGlow,
  })

  // Emerald CI Test-Gate Arch spanning all 3 lanes at x = 63.36
  const gateGx = b.toGrid(63.36)
  const gNorth = b.toGrid(OSS_LANE_Z[0]) - 2
  const gSouth = b.toGrid(OSS_LANE_Z[2]) + 2
  const gSpan = gSouth - gNorth + 1
  b.addBox(gateGx, 0, gNorth, 2, 12, 2, slate, { landmarkId: lm })
  b.addBox(gateGx, 0, gSouth - 1, 2, 12, 2, slate, { landmarkId: lm })
  b.addBox(gateGx, 11, gNorth, 2, 2, gSpan, emerald, {
    landmarkId: lm,
    nightColor: emeraldGlow,
  })

  // Glowing MERGED Core Reactor at (67.68, 0, -50.0)
  b.addLocalCylinder(67.68, OSS_OZ, 0, 0, 0, 3.6, 7, dark, { landmarkId: lm, hollow: true })
  b.addLocalBox(67.68, OSS_OZ, -2, 2, -2, 4, 6, 4, emerald, {
    landmarkId: lm,
    nightColor: emeraldGlow,
  })

  // Rooftop Edge CDN Parabolic Dish atop the Foundry (ly = 22..33)
  b.addLocalBox(bOx, OSS_OZ, -1, 22, -1, 2, 4, 2, 0x64748b, { landmarkId: lm })
  b.addLocalCylinder(bOx, OSS_OZ, 0, 26, 0, 4.5, 1, 0xcbd5e1, { landmarkId: lm, hollow: true })
  b.addLocalCylinder(bOx, OSS_OZ, 0, 27, 0, 5.5, 1, 0xe2e8f0, { landmarkId: lm, hollow: true })
  b.addLocalBox(bOx, OSS_OZ, 0, 27, 0, 1, 5, 1, 0x94a3b8, { landmarkId: lm })
  b.addLocal(bOx, OSS_OZ, 0, 32, 0, cyan, { landmarkId: lm, nightColor: cyanGlow })
}

// =========================================================================
// 6. ISLAND 1 NORTHERN CLIFF HEADLAND, TWIN TELECOM MASTS & STREETSCAPING
// =========================================================================
function sculptIsland1HeadlandAndTrees(b: MicroVoxelBuilder) {
  // Terraced basalt headland outcrops beneath the twin telecom masts inside col-isl1-north-cliff
  b.addLocalBox(-10.0, -71.5, -6, 0, -5, 12, 6, 10, 0x334155, { hollow: true })
  b.addLocalBox(12.0, -71.5, -6, 0, -5, 12, 6, 10, 0x334155, { hollow: true })
  b.addLocalBox(1.0, -72.5, -8, 0, -4, 16, 4, 8, 0x475569, { hollow: true })

  // Twin Telecom Masts on Northern Cliff Headland (z = -71)
  for (const mx of [-10.0, 12.0]) {
    b.addLocalBox(mx, -71.0, -1, 6, -1, 3, 3, 3, 0x64748b, { hollow: true })
    for (let ly = 9; ly <= 35; ly++) {
      const col = ly % 6 < 3 ? 0xe2e8f0 : 0xef4444
      b.addLocal(mx, -71.0, 0, ly, 0, col)
      if (ly < 24 && ly % 5 === 0) {
        b.addLocal(mx, -71.0, -1, ly, 0, 0x94a3b8)
        b.addLocal(mx, -71.0, 1, ly, 0, 0x94a3b8)
        b.addLocal(mx, -71.0, 0, ly, -1, 0x94a3b8)
        b.addLocal(mx, -71.0, 0, ly, 1, 0x94a3b8)
      }
    }
    b.addLocal(mx, -71.0, 0, 36, 0, 0xf43f5e, { nightColor: 0xfb7185 })
  }

  // Clean street trees on Island 1 & 1B (100% off highways, bridges, spawn & build pad)
  const isl1Trees: ReadonlyArray<readonly [number, number, 'cypress' | 'olive' | 'pine']> = [
    [-29.5, -56.0, 'pine'],
    [-29.5, 9.0, 'olive'],
    [-11.0, 9.5, 'cypress'],
    [10.0, 9.5, 'olive'],
    [36.0, 9.0, 'cypress'],
    [35.5, -56.5, 'pine'],
    [56.5, -60.0, 'pine'],
    [77.0, -39.0, 'olive'],
  ]
  for (const [tx, tz, style] of isl1Trees) {
    b.addMicroTree(tx, tz, style)
  }
}

// =========================================================================
// 7. ISLAND 2 — OPENDESKDZ TWIN 9-STORY TOWERS & WORKSHOP PAVILION
// =========================================================================
function sculptOpenDesk(b: MicroVoxelBuilder) {
  const lm = 'bldg-opendesk'
  const frame = 0xe2e8f0
  const slate = 0x334155
  const sky = 0x38bdf8
  const skyGlow = 0x7dd3fc

  // Twin 9-Story Glass Skyscrapers (West at -123.36, East at -112.80, z = -39.60)
  const towerXs = [-123.36, -112.8]
  const tw = 14
  const td = 12
  const th = 40 // 9 stories + rooftop garden terraces
  for (const tx of towerXs) {
    b.addLocalBox(tx, -39.6, -7, 0, -6, tw, th, td, slate, { landmarkId: lm, hollow: true })
    for (const [cx, cz] of [
      [-7, -6],
      [6, -6],
      [-7, 5],
      [6, 5],
    ]) {
      b.addLocalBox(tx, -39.6, cx, 0, cz, 1, th + 2, 1, frame, { landmarkId: lm })
    }
    addCurtainWallWindows(b, tx, -39.6, 7, 6, tw, td, 3, 8, 4, sky, 0xfef08a, lm, skyGlow)
    // Rooftop Garden Terrace
    addLocalRing(b, tx, -39.6, -7, th, -6, tw, td, frame, { landmarkId: lm })
    addLocalRing(b, tx, -39.6, -5, th, -4, tw - 4, td - 4, 0x22c55e, { landmarkId: lm })
  }

  // 6th-Floor Glass Skybridge linking West & East Towers (ly = 24..29)
  const sbX0 = b.toGrid(-121.68)
  const sbX1 = b.toGrid(-114.48)
  const sbZ = b.toGrid(-39.6)
  const sbW = sbX1 - sbX0 + 1
  b.addBox(sbX0, 24, sbZ - 2, sbW, 1, 5, frame, { landmarkId: lm })
  b.addBox(sbX0, 29, sbZ - 2, sbW, 1, 5, frame, { landmarkId: lm })
  b.addBox(sbX0, 25, sbZ - 2, sbW, 4, 1, sky, { landmarkId: lm, nightColor: skyGlow })
  b.addBox(sbX0, 25, sbZ + 2, sbW, 4, 1, sky, { landmarkId: lm, nightColor: skyGlow })

  // Front Reception Plaza Kiosk (-114.48, -30.24)
  b.addLocalBox(-114.48, -30.24, -6, 0, -4, 12, 8, 8, frame, { landmarkId: lm, hollow: true })
  b.addLocalBox(-114.48, -30.24, -4, 2, 3, 8, 4, 1, sky, { landmarkId: lm, nightColor: skyGlow })
  addLocalRing(b, -114.48, -30.24, -7, 8, -5, 14, 10, 0x0284c7, { landmarkId: lm })

  // Expanded Walk-In Glass Workshop & Coworking Pavilion (-123.36, -30.24, w=20, d=16, h=13)
  const pavOx = -123.36
  const pavOz = -30.24
  const pw = 20
  const pd = 16
  const phw = 10
  const phd = 8
  b.addLocalBox(pavOx, pavOz, -phw, 0, -phd, pw, 13, pd, slate, { landmarkId: lm, hollow: true })
  addLocalRing(b, pavOx, pavOz, -phw - 1, 13, -phd - 1, pw + 2, pd + 2, frame, { landmarkId: lm })
  addLocalRing(b, pavOx, pavOz, -phw, 12, -phd, pw, pd, sky, {
    landmarkId: lm,
    nightColor: skyGlow,
  })
  // Carve wide South walk-in doorway (lx = -5..+4, ly = 0..10) + flanking panoramic windows
  for (let lx = -5; lx <= 4; lx++) {
    for (let ly = 0; ly <= 10; ly++) {
      b.removeCell(b.toGrid(pavOx) + lx, ly, b.toGrid(pavOz) + phd - 1)
    }
  }
  for (const lx of [-8, -7, 6, 7]) {
    for (let ly = 2; ly <= 10; ly++) {
      b.removeCell(b.toGrid(pavOx) + lx, ly, b.toGrid(pavOz) + phd - 1)
    }
  }
  // West & East panoramic glass cutouts revealing coworking interior
  for (let lz = -4; lz <= 3; lz++) {
    for (let ly = 3; ly <= 10; ly++) {
      b.removeCell(b.toGrid(pavOx) - phw, ly, b.toGrid(pavOz) + lz)
      b.removeCell(b.toGrid(pavOx) + phw - 1, ly, b.toGrid(pavOz) + lz)
    }
  }
  // Shared Oak Coworking Desks & Glowing Cyan Dual-Monitor Setups inside pavilion
  const oak = 0xb45309
  const oakTop = 0xd97706
  for (const deskLx of [-8, 4]) {
    b.addLocalBox(pavOx, pavOz, deskLx, 0, -3, 4, 2, 5, oak, { landmarkId: lm })
    b.addLocalBox(pavOx, pavOz, deskLx, 2, -3, 4, 1, 5, oakTop, { landmarkId: lm })
    b.addLocalBox(pavOx, pavOz, deskLx + 1, 3, -2, 2, 2, 1, 0x06b6d4, {
      landmarkId: lm,
      nightColor: 0x38bdf8,
    })
    b.addLocalBox(pavOx, pavOz, deskLx + 1, 3, 0, 2, 2, 1, 0x06b6d4, {
      landmarkId: lm,
      nightColor: 0x38bdf8,
    })
  }
  // North-wall Espresso & Coffee Bar inside coworking lounge
  b.addLocalBox(pavOx, pavOz, -5, 0, -6, 10, 3, 2, 0x451a03, { landmarkId: lm })
  b.addLocalBox(pavOx, pavOz, -5, 3, -6, 10, 1, 2, frame, { landmarkId: lm })
  b.addLocalBox(pavOx, pavOz, -2, 4, -6, 4, 2, 1, 0xcbd5e1, { landmarkId: lm })
  b.addLocalBox(pavOx, pavOz, -4, 9, -6, 8, 1, 1, 0xfef08a, {
    landmarkId: lm,
    nightColor: 0xfde047,
  })
}

// =========================================================================
// 8. ISLAND 2 — KODOTIQ 10-STORY BILINGUAL STUDIO HIGH-RISE (-88, 0, -38)
// =========================================================================
function sculptKodotiq(b: MicroVoxelBuilder) {
  const lm = 'bldg-kodotiq'
  const indigoDark = 0x1e1b4b
  const indigoMid = 0x312e81
  const indigoGlow = 0x818cf8
  const cyan = 0x06b6d4
  const cyanGlow = 0x38bdf8

  // 10-Story Indigo/Cyan Curtain-Wall Studio Tower (w = 18, d = 16, h = 46 ≈ 11.0m + spire)
  const w = 18
  const d = 16
  const hw = 9
  const hd = 8
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -hw, 0, -hd, w, 46, d, indigoDark, {
    landmarkId: lm,
    hollow: true,
  })
  for (const [cx, cz] of [
    [-hw, -hd],
    [hw - 1, -hd],
    [-hw, hd - 1],
    [hw - 1, hd - 1],
  ]) {
    b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, cx, 0, cz, 1, 48, 1, cyan, {
      landmarkId: lm,
      nightColor: cyanGlow,
    })
  }
  addCurtainWallWindows(
    b,
    KODOTIQ_OX,
    KODOTIQ_OZ,
    hw,
    hd,
    w,
    d,
    3,
    9,
    4,
    0x6366f1,
    indigoGlow,
    lm,
    cyanGlow,
  )
  // Carve South ground-floor walk-in archway (lx = -4..+3, ly = 0..11 at z = -37.44)
  for (let lx = -4; lx <= 3; lx++) {
    for (let ly = 0; ly <= 11; ly++) {
      b.removeCell(b.toGrid(KODOTIQ_OX) + lx, ly, b.toGrid(KODOTIQ_OZ) + hd - 1)
    }
  }
  // Glowing cyan doorway frame + ground-floor interior ceiling slab (ly = 13)
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -5, 0, hd - 1, 1, 13, 1, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, 4, 0, hd - 1, 1, 13, 1, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -5, 12, hd - 1, 10, 1, 1, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -hw + 1, 13, -hd + 1, w - 2, 1, d - 2, indigoDark, {
    landmarkId: lm,
  })
  // Furnish inside with glowing multi-screen dev war-room desk & Kanban sprint board
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -5, 0, -3, 10, 3, 2, indigoMid, { landmarkId: lm })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -4, 3, -3, 2, 2, 1, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -1, 3, -3, 2, 2, 1, 0x6366f1, {
    landmarkId: lm,
    nightColor: indigoGlow,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, 2, 3, -3, 2, 2, 1, 0x10b981, {
    landmarkId: lm,
    nightColor: 0x34d399,
  })
  // Glowing Sprint Board on back North interior wall
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -6, 3, -hd + 1, 12, 7, 1, 0x0f172a, { landmarkId: lm })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -5, 7, -hd + 2, 3, 2, 1, 0x10b981, {
    landmarkId: lm,
    nightColor: 0x34d399,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -1, 7, -hd + 2, 3, 2, 1, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, 3, 7, -hd + 2, 2, 2, 1, 0xf59e0b, {
    landmarkId: lm,
    nightColor: 0xfbbf24,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -5, 4, -hd + 2, 4, 2, 1, 0x6366f1, {
    landmarkId: lm,
    nightColor: indigoGlow,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, 1, 4, -hd + 2, 4, 2, 1, 0xec4899, {
    landmarkId: lm,
    nightColor: 0xf472b6,
  })
  // Crown parapet + Rooftop Spire (ly = 46..64)
  addLocalRing(b, KODOTIQ_OX, KODOTIQ_OZ, -hw, 46, -hd, w, d, indigoMid, { landmarkId: lm })
  addLocalRing(b, KODOTIQ_OX, KODOTIQ_OZ, -hw + 2, 47, -hd + 2, w - 4, d - 4, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, -1, 46, -1, 3, 5, 3, indigoMid, { landmarkId: lm })
  b.addLocalBox(KODOTIQ_OX, KODOTIQ_OZ, 0, 51, 0, 1, 12, 1, 0xe2e8f0, { landmarkId: lm })
  b.addLocal(KODOTIQ_OX, KODOTIQ_OZ, 0, 63, 0, cyan, { landmarkId: lm, nightColor: cyanGlow })

  // Illuminated Studio Courtyard facing south
  addLocalRing(b, KODOTIQ_OX, -32.4, -10, 0, -5, 20, 10, indigoMid, { landmarkId: lm })
  b.addLocalBox(KODOTIQ_OX, -32.4, -5, 0, -1, 10, 1, 3, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
}

// =========================================================================
// 9. ISLAND 2 — MAGIC TECHNOLOGY ⌘K GLASS SHOWROOM PAVILION (-74, 0, -32)
// =========================================================================
function sculptMagicShowroom(b: MicroVoxelBuilder) {
  const lm = 'bldg-magic'
  const obs = 0x0f172a
  const white = 0xf8fafc
  const rose = 0xec4899
  const roseGlow = 0xf472b6

  // Sleek Rose/Magenta & Glass Showroom Pavilion (w = 22, d = 18, h = 13, cutaway glass front)
  const w = 22
  const d = 18
  const hw = 11
  const hd = 9
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, -hw, 0, -hd, w, 13, d, obs, { landmarkId: lm, hollow: true })
  addLocalRing(b, MAGIC_OX, MAGIC_OZ, -hw - 1, 13, -hd - 1, w + 2, d + 2, white, { landmarkId: lm })
  addLocalRing(b, MAGIC_OX, MAGIC_OZ, -hw - 1, 14, -hd - 1, w + 2, d + 2, rose, {
    landmarkId: lm,
    nightColor: roseGlow,
  })

  // Carve wide panoramic display windows on South (+Z) and West (-X) faces
  for (let lx = -hw + 2; lx <= hw - 3; lx++) {
    for (let ly = 2; ly <= 10; ly++) {
      b.removeCell(b.toGrid(MAGIC_OX) + lx, ly, b.toGrid(MAGIC_OZ) + hd - 1)
    }
  }
  // Extend South opening down to ly = 0 across lx = -5..+4 for walk-in entry
  for (let lx = -5; lx <= 4; lx++) {
    for (let ly = 0; ly <= 10; ly++) {
      b.removeCell(b.toGrid(MAGIC_OX) + lx, ly, b.toGrid(MAGIC_OZ) + hd - 1)
    }
  }
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, -6, 0, hd - 1, 1, 11, 1, rose, {
    landmarkId: lm,
    nightColor: roseGlow,
  })
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, 5, 0, hd - 1, 1, 11, 1, rose, {
    landmarkId: lm,
    nightColor: roseGlow,
  })
  for (let lz = -hd + 2; lz <= hd - 3; lz++) {
    for (let ly = 2; ly <= 10; ly++) {
      b.removeCell(b.toGrid(MAGIC_OX) - hw, ly, b.toGrid(MAGIC_OZ) + lz)
    }
  }

  // 4 Glowing RGB Gaming PC Tower Displays & Curved Monitors on interior plinths
  const plinths: ReadonlyArray<readonly [number, number, number, number]> = [
    [-7, -4, rose, roseGlow],
    [3, -4, 0x06b6d4, 0x38bdf8],
    [-7, 2, 0xf59e0b, 0xfbbf24],
    [3, 2, 0x10b981, 0x34d399],
  ]
  for (const [px, pz, dc, nc] of plinths) {
    // Sleek white hardware showcase plinth
    b.addLocalBox(MAGIC_OX, MAGIC_OZ, px, 0, pz, 4, 3, 2, white, { landmarkId: lm })
    // RGB Gaming PC Tower (obsidian chassis + glowing RGB vertical light strip)
    b.addLocalBox(MAGIC_OX, MAGIC_OZ, px, 3, pz, 1, 4, 2, obs, { landmarkId: lm })
    b.addLocalBox(MAGIC_OX, MAGIC_OZ, px, 4, pz + 1, 1, 3, 1, dc, {
      landmarkId: lm,
      nightColor: nc,
    })
    // Wide Glowing Gaming Monitor right beside the PC tower
    b.addLocalBox(MAGIC_OX, MAGIC_OZ, px + 1, 3, pz, 3, 1, 1, 0x475569, { landmarkId: lm })
    b.addLocalBox(MAGIC_OX, MAGIC_OZ, px + 1, 4, pz, 3, 3, 1, dc, {
      landmarkId: lm,
      nightColor: nc,
    })
  }
  // Back-wall PC Hardware & ⌘K Demo Bar display
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, -7, 3, -hd + 1, 14, 5, 1, obs, { landmarkId: lm })
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, -6, 4, -hd + 2, 4, 3, 1, rose, {
    landmarkId: lm,
    nightColor: roseGlow,
  })
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, -1, 4, -hd + 2, 4, 3, 1, 0x06b6d4, {
    landmarkId: lm,
    nightColor: 0x38bdf8,
  })
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, 4, 4, -hd + 2, 2, 3, 1, 0x10b981, {
    landmarkId: lm,
    nightColor: 0x34d399,
  })

  // Rooftop Sculpted "⌘K" Emblem Monolith (ly = 14..21)
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, -5, 14, -1, 10, 6, 2, obs, { landmarkId: lm })
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, -4, 15, 0, 3, 4, 1, rose, {
    landmarkId: lm,
    nightColor: roseGlow,
  })
  b.addLocalBox(MAGIC_OX, MAGIC_OZ, 1, 15, 0, 1, 4, 1, white, { landmarkId: lm })
  b.addLocal(MAGIC_OX, MAGIC_OZ, 2, 17, 0, rose, { landmarkId: lm, nightColor: roseGlow })
  b.addLocal(MAGIC_OX, MAGIC_OZ, 3, 18, 0, rose, { landmarkId: lm, nightColor: roseGlow })
  b.addLocal(MAGIC_OX, MAGIC_OZ, 3, 16, 0, rose, { landmarkId: lm, nightColor: roseGlow })
}

// =========================================================================
// 10. ISLAND 2 — EISENHOWER 4-QUADRANT KINETIC MATRIX PLAZA (-74, 0, -44)
// =========================================================================
function sculptEisenhowerMatrix(b: MicroVoxelBuilder) {
  const lm = 'bldg-matrix'
  const obs = 0x0f172a
  const slate = 0x1e293b
  const white = 0xf8fafc

  addLocalRing(b, MATRIX_OX, MATRIX_OZ, -14, 0, -12, 28, 24, slate, { landmarkId: lm })

  // Monumental 4-Quadrant Glowing Eisenhower Matrix Monolith (centered at x = -75.12, z = -45.12)
  const mOx = -75.12
  const mOz = -45.12
  b.addLocalBox(mOx, mOz, -10, 1, -1, 20, 26, 3, obs, { landmarkId: lm, hollow: true })
  b.addLocalBox(mOx, mOz, -1, 2, -1, 2, 24, 3, white, { landmarkId: lm })
  b.addLocalBox(mOx, mOz, -10, 13, -1, 20, 2, 3, white, { landmarkId: lm })

  // 4 Luminous Color-Coded Quadrant Panels
  b.addLocalBox(mOx, mOz, -8, 16, -1, 6, 9, 3, 0x10b981, {
    landmarkId: lm,
    nightColor: 0x34d399,
    hollow: true,
  })
  b.addLocalBox(mOx, mOz, 2, 16, -1, 6, 9, 3, 0x0ea5e9, {
    landmarkId: lm,
    nightColor: 0x38bdf8,
    hollow: true,
  })
  b.addLocalBox(mOx, mOz, -8, 3, -1, 6, 9, 3, 0xf59e0b, {
    landmarkId: lm,
    nightColor: 0xfbbf24,
    hollow: true,
  })
  b.addLocalBox(mOx, mOz, 2, 3, -1, 6, 9, 3, 0xf43f5e, {
    landmarkId: lm,
    nightColor: 0xfb7185,
    hollow: true,
  })

  // Pomodoro Focus Pod beside the monolith
  b.addLocalCylinder(-70.56, -41.76, 0, 0, 0, 3.6, 9, slate, { landmarkId: lm, hollow: true })
  b.addLocalCylinder(-70.56, -41.76, 0, 9, 0, 3.8, 2, 0xef4444, {
    landmarkId: lm,
    nightColor: 0xf87171,
    hollow: true,
  })
  b.addLocalBox(-70.56, -41.76, 0, 11, 0, 1, 2, 1, 0x22c55e, { landmarkId: lm })
}

// =========================================================================
// 11. ISLAND 2 — SERVOS 4-ACTOR HOSPITALITY PIAZZA & BISTRO (-118, 0, -2)
// =========================================================================
function sculptServosPiazza(b: MicroVoxelBuilder) {
  const lm = 'bldg-servos'
  const terracotta = 0xd97706
  const cream = 0xfef3c7
  const brick = 0x9a3412
  const bistroRed = 0xef4444
  const darkWood = 0x451a03

  // Ground-Floor Cutaway Bistro (ly = 0..12 ≈ 2.88m ceiling) + 4 Upper Stories Terracotta Apartments (ly = 12..26)
  const w = 28
  const d = 14
  const hw = 14
  const hd = 7
  b.addLocalBox(SERVOS_OX, SERVOS_OZ, -hw, 0, -hd, w, 12, d, cream, {
    landmarkId: lm,
    hollow: true,
  })
  for (let lx = -hw + 2; lx <= hw - 3; lx++) {
    for (let ly = 0; ly <= 9; ly++) {
      b.removeCell(b.toGrid(SERVOS_OX) + lx, ly, b.toGrid(SERVOS_OZ) + hd - 1)
    }
  }

  // Dual Wood-Fired Brick Pizza Ovens inside cutaway kitchen
  for (const ox of SERVOS_OVEN_X) {
    b.addLocalBox(ox, SERVOS_OZ, -3, 0, -4, 7, 5, 6, brick, { landmarkId: lm, hollow: true })
    b.addLocalBox(ox, SERVOS_OZ, -2, 5, -3, 5, 1, 4, 0xb45309, { landmarkId: lm })
    b.addLocalBox(ox, SERVOS_OZ, 0, 6, -2, 1, 5, 1, 0x475569, { landmarkId: lm })
    for (let dx = -1; dx <= 1; dx++) {
      b.removeCell(b.toGrid(ox) + dx, 2, b.toGrid(SERVOS_OZ) + 1)
      b.removeCell(b.toGrid(ox) + dx, 3, b.toGrid(SERVOS_OZ) + 1)
    }
  }

  // Pizza Chef Prep Counter inside west interior kitchen bay (marble top + tomato/cheese prep trays)
  b.addLocalBox(SERVOS_OX, SERVOS_OZ, -12, 0, -5, 5, 3, 3, darkWood, { landmarkId: lm })
  b.addLocalBox(SERVOS_OX, SERVOS_OZ, -12, 3, -5, 5, 1, 3, 0xf8fafc, { landmarkId: lm })
  b.addLocalBox(SERVOS_OX, SERVOS_OZ, -11, 4, -4, 2, 1, 1, bistroRed, {
    landmarkId: lm,
    nightColor: 0xf87171,
  })
  b.addLocalBox(SERVOS_OX, SERVOS_OZ, -9, 4, -4, 2, 1, 1, 0xfacc15, {
    landmarkId: lm,
    nightColor: 0xfef08a,
  })

  // Indoor Red-Leather Dining Booths along east interior bistro bay (clear of center entrance)
  for (const bz of [-5, 0]) {
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, 5, 0, bz, 6, 3, 1, 0xdc2626, { landmarkId: lm })
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, 6, 0, bz + 1, 4, 2, 2, darkWood, { landmarkId: lm })
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, 6, 2, bz + 1, 4, 1, 2, cream, { landmarkId: lm })
    b.addLocal(SERVOS_OX, SERVOS_OZ, 7, 3, bz + 1, 0x38bdf8, {
      landmarkId: lm,
      nightColor: 0x7dd3fc,
    })
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, 5, 0, bz + 3, 6, 3, 1, 0xdc2626, { landmarkId: lm })
  }

  // Waiter POS Podium inside east kitchen bay
  b.addLocalBox(-114.24, -4.32, -2, 0, -1, 4, 4, 2, darkWood, { landmarkId: lm })
  b.addLocalBox(-114.24, -4.32, -1, 4, -1, 2, 2, 1, 0x06b6d4, {
    landmarkId: lm,
    nightColor: 0x38bdf8,
  })

  // Striped Red & Cream Bistro Awning protruding south (raised to ly = 10..11)
  for (let lx = -hw; lx < hw; lx++) {
    const col = Math.floor((lx + hw) / 2) % 2 === 0 ? bistroRed : cream
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, lx, 11, hd, 1, 1, 3, col, { landmarkId: lm })
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, lx, 10, hd + 2, 1, 1, 2, col, { landmarkId: lm })
  }

  // 4 Upper Stories of Mediterranean Terracotta Apartments (ly = 12..26)
  b.addLocalBox(SERVOS_OX, SERVOS_OZ, -hw, 12, -hd, w, 14, d, terracotta, {
    landmarkId: lm,
    hollow: true,
  })
  addCurtainWallWindows(
    b,
    SERVOS_OX,
    SERVOS_OZ,
    hw,
    hd,
    w,
    d,
    14,
    3,
    4,
    0x38bdf8,
    0xfef08a,
    lm,
  )
  for (const by of [17, 21]) {
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, -hw, by, hd, w, 1, 1, darkWood, { landmarkId: lm })
  }

  // Owner Rooftop Pergola (ly = 26..31) with warm string lanterns
  for (const [px, pz] of [
    [-10, -4],
    [9, -4],
    [-10, 3],
    [9, 3],
  ]) {
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, px, 26, pz, 1, 5, 1, darkWood, { landmarkId: lm })
  }
  for (let lx = -10; lx <= 9; lx += 4) {
    b.addLocalBox(SERVOS_OX, SERVOS_OZ, lx, 31, -4, 1, 1, 8, darkWood, { landmarkId: lm })
    b.addLocal(SERVOS_OX, SERVOS_OZ, lx, 30, 0, 0xfef08a, {
      landmarkId: lm,
      nightColor: 0xfde047,
    })
  }

  // Outdoor QR Dining Patio Tables (z = +0.24)
  for (const tx of [-125.04, -120.72, -116.4, -112.08]) {
    b.addLocalBox(tx, 0.24, -1, 0, -1, 3, 2, 3, darkWood, { landmarkId: lm })
    b.addLocalBox(tx, 0.24, -1, 2, -1, 3, 1, 3, cream, { landmarkId: lm })
    b.addLocal(tx, 0.24, 0, 3, 0, 0x38bdf8, { landmarkId: lm, nightColor: 0x7dd3fc })
    b.addLocalBox(tx, 0.24, -3, 0, -1, 1, 2, 2, bistroRed, { landmarkId: lm })
    b.addLocalBox(tx, 0.24, 3, 0, -1, 1, 2, 2, bistroRed, { landmarkId: lm })
  }
}

// =========================================================================
// 12. ISLAND 2 — GEMGYM WALK-IN PANORAMIC GLASS FITNESS & WEIGHTS CLUB (-118.56, 0, +12.72)
// =========================================================================
function sculptGemGym(b: MicroVoxelBuilder) {
  const lm = 'bldg-gemgym'
  const charcoal = 0x1e293b
  const obs = 0x0f172a
  const slateFloor = 0x334155
  const emerald = 0x10b981
  const emeraldDark = 0x059669
  const emeraldGlow = 0x34d399
  const crimson = 0xef4444
  const chrome = 0xe2e8f0
  const cyanDay = 0x06b6d4
  const cyanGlow = 0x38bdf8

  // Expanded Panoramic Athletic Club Shell (w = 34, d = 22, h = 16 ≈ 3.84m ceiling)
  const w = 34
  const d = 22
  const hw = 17
  const hd = 11
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, -hw, 0, -hd, w, 16, d, charcoal, {
    landmarkId: lm,
    hollow: true,
  })
  // Corner obsidian piers
  for (const [cx, cz] of [
    [-hw, -hd],
    [hw - 1, -hd],
    [-hw, hd - 1],
    [hw - 1, hd - 1],
  ]) {
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, cx, 0, cz, 1, 16, 1, obs, { landmarkId: lm })
  }
  // Emerald neon trim rings at ly = 15 & ly = 16
  addLocalRing(b, GEMGYM_OX, GEMGYM_OZ, -hw, 15, -hd, w, d, emerald, {
    landmarkId: lm,
    nightColor: emeraldGlow,
  })
  addLocalRing(b, GEMGYM_OX, GEMGYM_OZ, -hw, 16, -hd, w, d, emerald, {
    landmarkId: lm,
    nightColor: emeraldGlow,
  })

  // Carve WIDE panoramic cutaway glass openings (ly = 2..13, lx = -14..+13) on South & North walls
  const gx0 = b.toGrid(GEMGYM_OX)
  const gz0 = b.toGrid(GEMGYM_OZ)
  for (let lx = -14; lx <= 13; lx++) {
    for (let ly = 2; ly <= 13; ly++) {
      b.removeCell(gx0 + lx, ly, gz0 + hd - 1)
      b.removeCell(gx0 + lx, ly, gz0 - hd)
    }
  }
  // Carve full-height walk-in central doorways (lx = -6..+5, ly = 0..13) on BOTH North & South
  for (let lx = -6; lx <= 5; lx++) {
    for (let ly = 0; ly <= 13; ly++) {
      b.removeCell(gx0 + lx, ly, gz0 - hd)
      b.removeCell(gx0 + lx, ly, gz0 + hd - 1)
    }
  }
  // Doorway obsidian mullion frames & glowing emerald entrance headers
  for (const dz of [-hd, hd - 1]) {
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, -7, 0, dz, 1, 14, 1, obs, { landmarkId: lm })
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 6, 0, dz, 1, 14, 1, obs, { landmarkId: lm })
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, -7, 14, dz, 14, 1, 1, emerald, {
      landmarkId: lm,
      nightColor: emeraldGlow,
    })
  }
  // Carve side panoramic glass windows on West & East (ly = 3..12, lz = -6..+5)
  for (let lz = -6; lz <= 5; lz++) {
    for (let ly = 3; ly <= 12; ly++) {
      b.removeCell(gx0 - hw, ly, gz0 + lz)
      b.removeCell(gx0 + hw - 1, ly, gz0 + lz)
    }
  }

  // Shock-Absorbing Blue-Slate & Emerald Gym Floor Mats (ly = 0 inside)
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, -hw + 1, 0, -hd + 1, w - 2, 1, d - 2, slateFloor, {
    landmarkId: lm,
  })
  // Central emerald turf sprint lane through the walk-in aisle
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, -5, 0, -hd + 1, 10, 1, d - 2, emeraldDark, {
    landmarkId: lm,
  })
  // Emerald accent turf borders along cardio & weights zones
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, -hw + 2, 0, 2, w - 4, 1, 1, emerald, { landmarkId: lm })
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, -hw + 2, 0, -8, w - 4, 1, 1, emerald, { landmarkId: lm })

  // 3 Treadmills inside facing South panoramic glass (lx = -11, -6, -1, lz = 4..7)
  for (const tx of [-11, -6, -1]) {
    // Dark rubber running belt base
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, tx - 1, 1, 4, 3, 1, 4, obs, { landmarkId: lm })
    // Side handrails & upright console posts at front (lz = 7 facing South glass)
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, tx - 1, 2, 7, 1, 3, 1, 0x64748b, { landmarkId: lm })
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, tx + 1, 2, 7, 1, 3, 1, 0x64748b, { landmarkId: lm })
    // Glowing cyan cardio console screen
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, tx - 1, 5, 7, 3, 2, 1, cyanDay, {
      landmarkId: lm,
      nightColor: cyanGlow,
    })
  }

  // 2 Bench-Press Stations (lx = 5, 11, lz = 3..7)
  for (const bx of [5, 11]) {
    // Black steel bench legs & crimson padded bench
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, bx, 1, 3, 2, 1, 1, obs, { landmarkId: lm })
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, bx, 1, 7, 2, 1, 1, obs, { landmarkId: lm })
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, bx, 2, 3, 2, 1, 5, crimson, { landmarkId: lm })
    // Black steel barbell uprights
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, bx - 1, 1, 6, 1, 5, 1, obs, { landmarkId: lm })
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, bx + 2, 1, 6, 1, 5, 1, obs, { landmarkId: lm })
    // Horizontal silver chrome barbell at ly = 4
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, bx - 2, 4, 6, 6, 1, 1, chrome, { landmarkId: lm })
    // Coral-red & emerald weight plates on both ends
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, bx - 2, 3, 6, 1, 3, 1, crimson, {
      landmarkId: lm,
      nightColor: 0xf87171,
    })
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, bx + 3, 3, 6, 1, 3, 1, emerald, {
      landmarkId: lm,
      nightColor: emeraldGlow,
    })
  }

  // East Interior Wall (lx = 12..15, lz = -7..+1): Full-Length Mirror, Dumbbell Rack & Power Squat Rack
  // Full-Length Glowing Gym Mirror panel along East wall (lx = 15, lz = -7..-3, ly = 2..10)
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 15, 2, -7, 1, 9, 5, 0xbae6fd, {
    landmarkId: lm,
    nightColor: 0x7dd3fc,
  })
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 15, 1, -7, 1, 1, 5, obs, { landmarkId: lm })
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 15, 11, -7, 1, 1, 5, emerald, {
    landmarkId: lm,
    nightColor: emeraldGlow,
  })
  // Tiered Dumbbell Wall Rack in front of mirror (lx = 14, lz = -7..-3, ly = 1..4)
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 14, 1, -7, 1, 1, 5, obs, { landmarkId: lm })
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 14, 2, -7, 1, 1, 5, chrome, { landmarkId: lm })
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 14, 3, -7, 1, 1, 5, obs, { landmarkId: lm })
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 14, 4, -7, 1, 1, 5, chrome, { landmarkId: lm })
  // Power Squat Rack Cage (lx = 12..14, lz = -2..+1, ly = 1..9)
  for (const [rx, rz] of [
    [12, -2],
    [14, -2],
    [12, 1],
    [14, 1],
  ]) {
    b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, rx, 1, rz, 1, 8, 1, obs, { landmarkId: lm })
  }
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 12, 9, -2, 3, 1, 4, emerald, {
    landmarkId: lm,
    nightColor: emeraldGlow,
  })
  // Loaded squat barbell resting across rack at ly = 5
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 13, 5, -3, 1, 1, 6, chrome, { landmarkId: lm })
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 13, 4, -3, 1, 3, 1, crimson, { landmarkId: lm })
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, 13, 4, 2, 1, 3, 1, crimson, { landmarkId: lm })

  // Ceiling anchor bracket in West bay above the animated heavy punching bag
  b.addLocalBox(GEMGYM_OX, GEMGYM_OZ, -12, 14, -5, 2, 1, 2, obs, { landmarkId: lm })

  // Dual Front Biometric Face-ID Turnstile Gates (at z = 7.44)
  for (const gx of GEMGYM_GATE_X) {
    b.addLocalBox(gx, GEMGYM_GATE_Z, -3, 0, -1, 1, 10, 2, obs, { landmarkId: lm })
    b.addLocalBox(gx, GEMGYM_GATE_Z, 2, 0, -1, 1, 10, 2, obs, { landmarkId: lm })
    b.addLocalBox(gx, GEMGYM_GATE_Z, -3, 10, -1, 6, 1, 2, emerald, {
      landmarkId: lm,
      nightColor: emeraldGlow,
    })
    b.addLocal(gx, GEMGYM_GATE_Z, -2, 7, 0, 0x38bdf8, { landmarkId: lm, nightColor: 0x7dd3fc })
    b.addLocal(gx, GEMGYM_GATE_Z, 1, 7, 0, 0x38bdf8, { landmarkId: lm, nightColor: 0x7dd3fc })
  }
}

// =========================================================================
// 13. ISLAND 2 — AUTOHUB 4-BUILDING AUTOMOTIVE & TOWLINK RESCUE DISTRICT
// =========================================================================
function sculptAutoHubDistrict(b: MicroVoxelBuilder) {
  const lm = 'bldg-autohub'
  const obs = 0x0f172a
  const slate = 0x1e293b
  const orange = 0xf97316
  const orangeGlow = 0xfb923c
  const silver = 0xcbd5e1
  const cyan = 0x06b6d4
  const cyanGlow = 0x38bdf8

  // --- A. GLASS DRIVE-IN CNN AI SCANNER SHOWROOM (x ∈ [-93, -73], z ∈ [-5, +3]) ---
  const sw = 36
  const sd = 16
  const shw = 18
  const shd = 8
  b.addLocalBox(AUTOHUB_SHOWROOM_OX, AUTOHUB_SHOWROOM_OZ, -shw, 0, -shd, sw, 14, sd, obs, {
    landmarkId: lm,
    hollow: true,
  })
  addLocalRing(b, AUTOHUB_SHOWROOM_OX, AUTOHUB_SHOWROOM_OZ, -shw - 1, 14, -shd - 1, sw + 2, sd + 2, orange, {
    landmarkId: lm,
    nightColor: orangeGlow,
  })
  // Large open glass cutaway on South (+Z), West (-X) & East (+X)
  for (let lx = -shw + 2; lx <= shw - 3; lx++) {
    for (let ly = 0; ly <= 11; ly++) {
      b.removeCell(b.toGrid(AUTOHUB_SHOWROOM_OX) + lx, ly, b.toGrid(AUTOHUB_SHOWROOM_OZ) + shd - 1)
    }
  }
  for (let lz = -shd + 2; lz <= shd - 2; lz++) {
    for (let ly = 2; ly <= 10; ly++) {
      b.removeCell(b.toGrid(AUTOHUB_SHOWROOM_OX) - shw, ly, b.toGrid(AUTOHUB_SHOWROOM_OZ) + lz)
      b.removeCell(b.toGrid(AUTOHUB_SHOWROOM_OX) + shw - 1, ly, b.toGrid(AUTOHUB_SHOWROOM_OZ) + lz)
    }
  }
  // Overhead Client Viewing Mezzanine along north interior wall
  b.addLocalBox(AUTOHUB_SHOWROOM_OX, AUTOHUB_SHOWROOM_OZ, -shw + 2, 9, -shd + 1, sw - 4, 1, 3, slate, {
    landmarkId: lm,
  })
  b.addLocalBox(AUTOHUB_SHOWROOM_OX, AUTOHUB_SHOWROOM_OZ, -shw + 2, 10, -shd + 3, sw - 4, 1, 1, cyan, {
    landmarkId: lm,
    nightColor: cyanGlow,
  })
  // Circular Turntable Pad at center (-83.04, 0, -1.20)
  b.addLocalCylinder(AUTOHUB_SHOWROOM_OX, AUTOHUB_SHOWROOM_OZ, 0, 0, 0, 7.2, 1, slate, {
    landmarkId: lm,
  })
  b.addLocalCylinder(AUTOHUB_SHOWROOM_OX, AUTOHUB_SHOWROOM_OZ, 0, 1, 0, 7.6, 1, cyan, {
    landmarkId: lm,
    hollow: true,
    nightColor: cyanGlow,
  })

  // --- B. MECHANICHUB 2-BAY OPEN-FRONT HYDRAULIC LIFT GARAGE (x ∈ [-79, -70], z ∈ [+5, +14]) ---
  const gw = 18
  const gd = 22
  const ghw = 9
  const ghd = 11
  b.addLocalBox(AUTOHUB_GARAGE_OX, AUTOHUB_GARAGE_OZ, -ghw, 0, -ghd, gw, 12, gd, slate, {
    landmarkId: lm,
    hollow: true,
  })
  addLocalRing(b, AUTOHUB_GARAGE_OX, AUTOHUB_GARAGE_OZ, -ghw, 12, -ghd, gw, gd, orange, {
    landmarkId: lm,
    nightColor: orangeGlow,
  })
  // WIDE OPEN 2-BAY DRIVE-IN FACING WEST (-X)
  for (let lz = -ghd + 2; lz <= -2; lz++) {
    for (let ly = 0; ly <= 9; ly++) {
      b.removeCell(b.toGrid(AUTOHUB_GARAGE_OX) - ghw, ly, b.toGrid(AUTOHUB_GARAGE_OZ) + lz)
    }
  }
  for (let lz = 2; lz <= ghd - 3; lz++) {
    for (let ly = 0; ly <= 9; ly++) {
      b.removeCell(b.toGrid(AUTOHUB_GARAGE_OX) - ghw, ly, b.toGrid(AUTOHUB_GARAGE_OZ) + lz)
    }
  }
  // Silver 2-Post Hydraulic Lifts & Red Tool Chests inside Bay 1 & Bay 2
  for (const bayLz of [-5, 5]) {
    b.addLocalBox(AUTOHUB_GARAGE_OX, AUTOHUB_GARAGE_OZ, -1, 0, bayLz - 3, 1, 10, 1, silver, {
      landmarkId: lm,
    })
    b.addLocalBox(AUTOHUB_GARAGE_OX, AUTOHUB_GARAGE_OZ, -1, 0, bayLz + 3, 1, 10, 1, silver, {
      landmarkId: lm,
    })
    b.addLocalBox(AUTOHUB_GARAGE_OX, AUTOHUB_GARAGE_OZ, -1, 9, bayLz - 3, 1, 1, 7, orange, {
      landmarkId: lm,
    })
    b.addLocalBox(AUTOHUB_GARAGE_OX, AUTOHUB_GARAGE_OZ, -4, 3, bayLz - 2, 5, 1, 1, orange, {
      landmarkId: lm,
    })
    b.addLocalBox(AUTOHUB_GARAGE_OX, AUTOHUB_GARAGE_OZ, -4, 3, bayLz + 2, 5, 1, 1, orange, {
      landmarkId: lm,
    })
    b.addLocalBox(AUTOHUB_GARAGE_OX, AUTOHUB_GARAGE_OZ, 5, 0, bayLz - 2, 2, 4, 4, 0xef4444, {
      landmarkId: lm,
    })
  }

  // --- C. AUTOSPARES CORNER STOREFRONT & PARTS WAREHOUSE (x ∈ [-94, -85], z ∈ [+6, +14]) ---
  const pw = 18
  const pd = 18
  const phw = 9
  const phd = 9
  b.addLocalBox(AUTOHUB_SPARES_OX, AUTOHUB_SPARES_OZ, -phw, 0, -phd, pw, 11, pd, obs, {
    landmarkId: lm,
    hollow: true,
  })
  addLocalRing(b, AUTOHUB_SPARES_OX, AUTOHUB_SPARES_OZ, -phw, 11, -phd, pw, pd, 0xf59e0b, {
    landmarkId: lm,
    nightColor: 0xfbbf24,
  })
  // Cutaway illuminated display windows on East (+X) and North (-Z)
  for (let lz = -phd + 2; lz <= phd - 3; lz++) {
    for (let ly = 2; ly <= 8; ly++) {
      b.removeCell(b.toGrid(AUTOHUB_SPARES_OX) + phw - 1, ly, b.toGrid(AUTOHUB_SPARES_OZ) + lz)
    }
  }
  for (let lx = -phw + 2; lx <= phw - 3; lx++) {
    for (let ly = 2; ly <= 8; ly++) {
      b.removeCell(b.toGrid(AUTOHUB_SPARES_OX) + lx, ly, b.toGrid(AUTOHUB_SPARES_OZ) - phd)
    }
  }
  // Stacked rubber tires along north display shelf
  for (const tlx of [-5, -1, 3]) {
    b.addLocalBox(AUTOHUB_SPARES_OX, AUTOHUB_SPARES_OZ, tlx, 1, -5, 3, 3, 3, 0x111827, {
      landmarkId: lm,
      hollow: true,
    })
    b.addLocal(AUTOHUB_SPARES_OX, AUTOHUB_SPARES_OZ, tlx + 1, 2, -4, silver, { landmarkId: lm })
  }
  // Metallic V6 Engine Blocks along east display rack
  for (const elz of [-2, 3]) {
    b.addLocalBox(AUTOHUB_SPARES_OX, AUTOHUB_SPARES_OZ, 3, 1, elz, 3, 3, 3, 0x94a3b8, {
      landmarkId: lm,
    })
    b.addLocalBox(AUTOHUB_SPARES_OX, AUTOHUB_SPARES_OZ, 3, 4, elz, 2, 1, 3, 0xe2e8f0, {
      landmarkId: lm,
    })
    b.addLocal(AUTOHUB_SPARES_OX, AUTOHUB_SPARES_OZ, 4, 3, elz + 1, orange, {
      landmarkId: lm,
      nightColor: orangeGlow,
    })
  }
  b.addLocalBox(AUTOHUB_SPARES_OX, AUTOHUB_SPARES_OZ, -4, 9, -4, 8, 1, 1, 0xfef08a, {
    landmarkId: lm,
    nightColor: 0xfde047,
  })

  // --- D. OPEN YELLOW-STRIPED TOWLINK DISPATCH APRON (x ∈ [-85, -79], z ∈ [+4, +14]) ---
  for (let wz = 4.8; wz <= 13.6; wz += 1.44) {
    const col = Math.round(wz) % 2 === 0 ? 0xfacc15 : 0x1e293b
    b.addLocal(-84.48, wz, 0, 0, 0, col, { landmarkId: lm })
    b.addLocal(-79.68, wz, 0, 0, 0, col, { landmarkId: lm })
  }
  for (let wx = -84.0; wx <= -80.0; wx += 0.96) {
    const col = Math.round(wx) % 2 === 0 ? 0xfacc15 : 0x1e293b
    b.addLocal(wx, 13.92, 0, 0, 0, col, { landmarkId: lm })
  }
}

// =========================================================================
// 14. ISLAND 2 URBAN RESIDENTIAL APARTMENTS & STREET TREES
// =========================================================================
function sculptIsland2ResidentialAndTrees(b: MicroVoxelBuilder) {
  // West Bluff Residential Apartments (inside col-isl2-west-condos, cleanly off z ∈ [-22.5, -13.5])
  sculptApartmentTower(b, -137.5, -26.0, {
    w: 10,
    d: 12,
    stories: 4,
    wallColor: 0xe2c799,
    trimColor: 0xf8fafc,
    baseColor: 0x475569,
    awningColor: 0x0ea5e9,
    windowDay: 0x38bdf8,
    windowNight: 0xfef08a,
    hasWaterTank: true,
  })
  sculptApartmentTower(b, -137.5, -5.5, {
    w: 10,
    d: 12,
    stories: 5,
    wallColor: 0xcbd5e1,
    trimColor: 0x334155,
    baseColor: 0x1e293b,
    awningColor: 0xf59e0b,
    windowDay: 0x60a5fa,
    windowNight: 0xfde68a,
    hasWaterTank: true,
  })

  // North Marina Residential Apartments (inside col-isl2-north-apts, cleanly off x ∈ [-106.5, -97.5])
  sculptApartmentTower(b, -109.5, -58.0, {
    w: 10,
    d: 12,
    stories: 4,
    wallColor: 0xf1f5f9,
    trimColor: 0x0284c7,
    baseColor: 0x334155,
    awningColor: 0x10b981,
    windowDay: 0x38bdf8,
    windowNight: 0xfef08a,
    hasWaterTank: true,
  })
  sculptApartmentTower(b, -93.5, -58.0, {
    w: 10,
    d: 12,
    stories: 4,
    wallColor: 0xfde68a,
    trimColor: 0x92400e,
    baseColor: 0x475569,
    awningColor: 0xef4444,
    windowDay: 0x38bdf8,
    windowNight: 0xfef08a,
    hasWaterTank: true,
  })

  // Street Trees on Island 2 (100% off z ∈ [-22.5, -13.5], x ∈ [-106.5, -97.5] & building colliders)
  const isl2Trees: ReadonlyArray<readonly [number, number, 'cypress' | 'olive' | 'pine']> = [
    [-131.5, -48.5, 'cypress'],
    [-131.5, 4.5, 'cypress'],
    [-109.5, -49.5, 'pine'],
    [-68.0, -50.5, 'pine'],
    [-68.0, 17.5, 'olive'],
    [-109.0, 19.5, 'cypress'],
  ]
  for (const [tx, tz, style] of isl2Trees) {
    b.addMicroTree(tx, tz, style)
  }
}

// =========================================================================
// PUBLIC EXPORT 1: SCULPT ALL NORTH & WEST MICRO-VOXEL DIORAMAS
// =========================================================================
export function sculptNorthWestDioramas(builder: MicroVoxelBuilder): void {
  // Island 1 & Sub-Island 1B
  sculptHyperscaleDataCenter(builder)
  sculptQuantumLab(builder)
  sculptFlashMind(builder)
  sculptCareerHQ(builder)
  sculptOssFoundry(builder)
  sculptIsland1HeadlandAndTrees(builder)

  // Island 2 — West Metropolis
  sculptOpenDesk(builder)
  sculptKodotiq(builder)
  sculptMagicShowroom(builder)
  sculptEisenhowerMatrix(builder)
  sculptServosPiazza(builder)
  sculptGemGym(builder)
  sculptAutoHubDistrict(builder)
  sculptIsland2ResidentialAndTrees(builder)
}

// =========================================================================
// PUBLIC EXPORT 2: ANIMATED ASSEMBLIES & CLICKABLE LED SIGNS
// =========================================================================
export function buildNorthWestAnimatedAssemblies(scene: THREE.Scene): {
  clickableMeshes: THREE.Object3D[]
  disposableTextures: THREE.Texture[]
  update: (t: number, dt: number, nightFactor: number) => void
} {
  const root = new THREE.Group()
  root.name = 'nw-animated-assemblies'
  scene.add(root)

  const coreGroup = new THREE.Group()
  const ossGroup = new THREE.Group()
  ossGroup.position.set(OSS_SHIFT_X, 0, 0)
  const westMetroGroup = new THREE.Group()
  westMetroGroup.position.set(WEST_SHIFT_X, 0, 0)
  root.add(coreGroup, ossGroup, westMetroGroup)

  const clickableMeshes: THREE.Object3D[] = []
  const disposableTextures: THREE.Texture[] = []

  // Helper to create a true 360° Two-Faced 3D Marquee Cabinet LED billboard sign
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.42,
    metalness: 0.65,
  })
  const ledMaterials: THREE.MeshBasicMaterial[] = []

  function addLedSign(opts: {
    title: string
    subtitle: string
    accentHex: string
    landmarkId: string
    x: number
    y: number
    z: number
    w: number
    h: number
    rotY?: number
    bgHex?: string
    doubleSided?: boolean
  }): THREE.Mesh {
    const tex = createLedSignTexture(opts.title, opts.subtitle, opts.accentHex, opts.bgHex)
    disposableTextures.push(tex)

    const panelMat = new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.FrontSide,
    })
    ledMaterials.push(panelMat)

    const holder = new THREE.Group()
    holder.position.set(opts.x, opts.y, opts.z)
    holder.rotation.y = opts.rotY ?? 0

    // Sleek dark obsidian cabinet casing
    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(opts.w + 0.16, opts.h + 0.16, 0.16),
      frameMat,
    )
    cabinet.userData.landmarkId = opts.landmarkId
    holder.add(cabinet)
    clickableMeshes.push(cabinet)

    // Front upright sign plane (reads cleanly forwards from +Z)
    const frontPanel = new THREE.Mesh(new THREE.PlaneGeometry(opts.w, opts.h), panelMat)
    frontPanel.position.z = 0.09
    frontPanel.userData.landmarkId = opts.landmarkId
    holder.add(frontPanel)
    clickableMeshes.push(frontPanel)

    // Rear upright non-mirrored sign plane (rotated Math.PI so text reads cleanly forwards from -Z!)
    const backPanel = new THREE.Mesh(new THREE.PlaneGeometry(opts.w, opts.h), panelMat)
    backPanel.position.z = -0.09
    backPanel.rotation.y = Math.PI
    backPanel.userData.landmarkId = opts.landmarkId
    holder.add(backPanel)
    clickableMeshes.push(backPanel)

    const [sx] = getOrigClusterShift(opts.x, opts.z)
    const targetParent = sx > 5 ? ossGroup : sx < -5 ? westMetroGroup : coreGroup
    targetParent.add(holder)
    return frontPanel
  }

  // =======================================================================
  // 1. HYPERSCALE DATA CENTER CITADEL (-6, 0, -40)
  // =======================================================================
  const dcX = snapGrid(DC_OX)
  const dcZ = snapGrid(DC_OZ)

  // Wrap-around 4-Sided Rooftop LED Telemetry Crown (y ≈ 30.85)
  const crownY = 30.85
  const crownW = 7.4
  const crownH = 1.6
  const crownOffset = 3.76
  addLedSign({
    title: '51 CONTAINERS · 75MS P50 · 408 REQ/S · 0% ERR',
    subtitle: 'DOKPLOY HYPERSCALE 24-STORY DATA CENTER CITADEL',
    accentHex: '#10B981',
    landmarkId: 'district-benchmarks',
    x: dcX,
    y: crownY,
    z: dcZ + crownOffset,
    w: crownW,
    h: crownH,
    rotY: 0,
  })
  addLedSign({
    title: '51 CONTAINERS · 75MS P50 · 408 REQ/S · 0% ERR',
    subtitle: 'DOKPLOY HYPERSCALE 24-STORY DATA CENTER CITADEL',
    accentHex: '#10B981',
    landmarkId: 'district-benchmarks',
    x: dcX,
    y: crownY,
    z: dcZ - crownOffset,
    w: crownW,
    h: crownH,
    rotY: Math.PI,
  })
  addLedSign({
    title: 'DOKPLOY HYPERSCALE 24-STORY DATA CENTER CITADEL',
    subtitle: 'KODOTIQ 41 · OPENDESK 10 · FENTEC 6 · ZERO-DOWNTIME',
    accentHex: '#38BDF8',
    landmarkId: 'district-benchmarks',
    x: dcX + crownOffset,
    y: crownY,
    z: dcZ,
    w: crownW,
    h: crownH,
    rotY: Math.PI / 2,
  })
  addLedSign({
    title: 'DOKPLOY HYPERSCALE 24-STORY DATA CENTER CITADEL',
    subtitle: 'KODOTIQ 41 · OPENDESK 10 · FENTEC 6 · ZERO-DOWNTIME',
    accentHex: '#38BDF8',
    landmarkId: 'district-benchmarks',
    x: dcX - crownOffset,
    y: crownY,
    z: dcZ,
    w: crownW,
    h: crownH,
    rotY: -Math.PI / 2,
  })
  // Lower NOC Atrium Entrance Sign facing highway
  addLedSign({
    title: 'HYPERSCALE DATA CENTER · 51 SERVERS',
    subtitle: '24-STORY MAINFRAME · 75MS · 408 REQ/S',
    accentHex: '#34D399',
    landmarkId: 'district-benchmarks',
    x: dcX,
    y: 4.05,
    z: -25.1,
    w: 7.0,
    h: 1.25,
  })

  // 6 Giant Spinning Chiller Cooling Turbine Fans + 4 Rooftop Super-Tower Cooling Fans
  const turbineBladeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.78,
  })
  const turbineHubMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.7,
  })
  const cryoRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
  })

  interface TurbineEntry {
    rotor: THREE.Group
    baseSpeed: number
    phase: number
    dir: number
  }
  const turbines: TurbineEntry[] = []

  function createCoolingTurbine(
    wx: number,
    wy: number,
    wz: number,
    radius: number,
    baseSpeed: number,
    dir: number,
  ) {
    const housing = new THREE.Group()
    housing.position.set(snapGrid(wx), wy, snapGrid(wz))

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, 0.055, 8, 24),
      cryoRingMat,
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.08
    housing.add(ring)

    const rotor = new THREE.Group()
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.22, radius * 0.26, 0.24, 12),
      turbineHubMat,
    )
    rotor.add(hub)

    const bladeGeo = new THREE.BoxGeometry(radius * 0.82, 0.045, radius * 0.24)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const pivot = new THREE.Group()
      pivot.rotation.y = a
      const blade = new THREE.Mesh(bladeGeo, turbineBladeMat)
      blade.position.x = radius * 0.46
      blade.rotation.x = 0.36 * dir
      pivot.add(blade)
      rotor.add(pivot)
    }

    housing.add(rotor)
    root.add(housing)
    turbines.push({ rotor, baseSpeed, phase: Math.random() * Math.PI * 2, dir })
  }

  for (let i = 0; i < CHILLER_FAN_COORDS.length; i++) {
    const [fx, fz] = CHILLER_FAN_COORDS[i]
    createCoolingTurbine(fx, 3.16, fz, 0.82, 4.2 + (i % 3) * 0.55, i % 2 === 0 ? 1 : -1)
  }
  for (let i = 0; i < TOWER_FAN_COORDS.length; i++) {
    const [fx, fz] = TOWER_FAN_COORDS[i]
    createCoolingTurbine(fx, 30.18, fz, 0.66, 5.1 + (i % 2) * 0.7, i % 2 === 0 ? 1 : -1)
  }

  // 24 Rising High-Speed Telemetry Data Cubes streaming up the 24-story glass core
  interface RisingCube {
    mesh: THREE.Mesh
    speed: number
    phase: number
    minY: number
    maxY: number
  }
  const risingCubes: RisingCube[] = []
  const cubeGeo = new THREE.BoxGeometry(0.24, 0.34, 0.24)
  const clusterCubeMats = [
    new THREE.MeshBasicMaterial({ color: 0x34d399 }), // Kodotiq Cloud Emerald
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), // OpenDesk Cyan
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 }), // FenTec IoT Amber
  ]
  for (let i = 0; i < 24; i++) {
    const face = i % 4
    const laneOffset = ((Math.floor(i / 4) % 3) - 1) * 1.9
    let cx = dcX
    let cz = dcZ
    const dist = 3.68
    if (face === 0) {
      cx = dcX + laneOffset
      cz = dcZ + dist
    } else if (face === 1) {
      cx = dcX + laneOffset
      cz = dcZ - dist
    } else if (face === 2) {
      cx = dcX + dist
      cz = dcZ + laneOffset
    } else {
      cx = dcX - dist
      cz = dcZ + laneOffset
    }
    const matIdx = i < 14 ? 0 : i < 20 ? 1 : 2
    const mesh = new THREE.Mesh(cubeGeo, clusterCubeMats[matIdx])
    mesh.position.set(cx, 2.0, cz)
    root.add(mesh)
    risingCubes.push({
      mesh,
      speed: 0.14 + (i % 5) * 0.032,
      phase: (i / 24) % 1,
      minY: 1.6,
      maxY: 29.2,
    })
  }

  // 6 Cryo-Data Pulses racing across the Elevated Glass Cryo-Data Skybridge -> IBM Quantum Lab
  interface BridgePulse {
    mesh: THREE.Mesh
    dir: 1 | -1
    speed: number
    phase: number
    zOff: number
  }
  const bridgePulses: BridgePulse[] = []
  const pulseGeo = new THREE.BoxGeometry(0.62, 0.18, 0.22)
  const pulseOutMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const pulseInMat = new THREE.MeshBasicMaterial({ color: 0x34d399 })
  const sbY = DC_SKYBRIDGE_LY * VOXEL_UNIT + 0.42
  const sbMinX = -2.0
  const sbMaxX = 19.0
  for (let i = 0; i < 6; i++) {
    const dir: 1 | -1 = i < 4 ? 1 : -1
    const mesh = new THREE.Mesh(pulseGeo, dir === 1 ? pulseOutMat : pulseInMat)
    const zOff = dir === 1 ? -0.45 : 0.45
    mesh.position.set(sbMinX, sbY, DC_SKYBRIDGE_Z + zOff)
    root.add(mesh)
    bridgePulses.push({
      mesh,
      dir,
      speed: 0.34 + (i % 3) * 0.08,
      phase: i / 6,
      zOff,
    })
  }

  // =======================================================================
  // 2. IBM QUANTUM CRYOGENICS LAB (25, 0, -38)
  // =======================================================================
  addLedSign({
    title: 'IBM QUANTUM CRYOGENICS LAB · QFF-26',
    subtitle: '5-STAGE DILUTION CHANDELIER · QTC GRADING ENGINE',
    accentHex: '#38BDF8',
    landmarkId: 'district-research',
    x: QUANTUM_OX,
    y: 4.9,
    z: -31.8,
    w: 6.4,
    h: 1.25,
  })

  // Rotating 3D Wireframe Bloch Sphere + Nested Qubit Core + Orbiting Wave Rings
  const blochGroup = new THREE.Group()
  blochGroup.position.set(snapGrid(QUANTUM_OX), 12.1, snapGrid(QUANTUM_OZ))
  root.add(blochGroup)

  const blochWireMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.52,
  })
  const blochSphere = new THREE.Mesh(new THREE.SphereGeometry(1.72, 16, 12), blochWireMat)
  blochSphere.userData.landmarkId = 'district-research'
  blochGroup.add(blochSphere)
  clickableMeshes.push(blochSphere)

  const qubitCoreMat = new THREE.MeshStandardMaterial({
    color: 0xa78bfa,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.5,
  })
  const qubitCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), qubitCoreMat)
  blochGroup.add(qubitCore)

  const ringGoldMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.85,
  })
  const ringVioletMat = new THREE.MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.78,
  })
  const waveRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.045, 8, 36), ringGoldMat)
  const waveRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.04, 8, 36), ringVioletMat)
  const waveRing3 = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.035, 8, 36), cryoRingMat)
  waveRing1.rotation.x = Math.PI * 0.35
  waveRing2.rotation.y = Math.PI * 0.42
  waveRing3.rotation.x = Math.PI * 0.5
  blochGroup.add(waveRing1, waveRing2, waveRing3)

  // Bloch State Vector Arrow precessing inside the sphere
  const stateVectorPivot = new THREE.Group()
  const vectorShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.45, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
  )
  vectorShaft.position.y = 0.72
  const vectorTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.34, 8),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
  )
  vectorTip.position.y = 1.52
  stateVectorPivot.add(vectorShaft, vectorTip)
  stateVectorPivot.rotation.z = 0.58
  blochGroup.add(stateVectorPivot)

  // =======================================================================
  // 3. FLASHMIND AI NEURAL TOWER & SHA-256 VAULT (-20, 0, -4)
  // =======================================================================
  addLedSign({
    title: 'FLASHMIND · AI STUDY & FLASHCARDS',
    subtitle: 'SPACED REPETITION · P2P SYNC · 129MS',
    accentHex: '#EAB308',
    landmarkId: 'bldg-flashmind',
    x: snapGrid(FLASH_OX),
    y: 9.95,
    z: snapGrid(FLASH_OZ) + 1.85,
    w: 5.4,
    h: 1.1,
  })

  // Rotating Golden SHA-256 Vault Wheel on South Face of Bank-Vault Wing
  const vaultWheel = new THREE.Group()
  vaultWheel.position.set(snapGrid(FLASH_VAULT_OX), 1.72, snapGrid(FLASH_VAULT_OZ) + 1.82)
  const goldMetalMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.85,
  })
  const vaultRim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.09, 10, 24), goldMetalMat)
  vaultWheel.add(vaultRim)
  const vaultHub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 12), goldMetalMat)
  vaultHub.rotation.x = Math.PI / 2
  vaultWheel.add(vaultHub)
  const spokeGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.65, 8)
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(spokeGeo, goldMetalMat)
    spoke.rotation.z = (i / 3) * Math.PI
    vaultWheel.add(spoke)
  }
  vaultWheel.userData.landmarkId = 'bldg-flashmind'
  root.add(vaultWheel)

  // Floating 3D Rooftop Neural Constellation Graph
  const neuralGraph = new THREE.Group()
  neuralGraph.position.set(snapGrid(FLASH_OX), 10.85, snapGrid(FLASH_OZ))
  root.add(neuralGraph)

  const nodePositions: ReadonlyArray<readonly [number, number, number]> = [
    [0, 0.85, 0],
    [-1.2, 0.35, 0.65],
    [1.15, 0.45, 0.72],
    [-0.95, 0.25, -0.95],
    [1.05, 0.3, -0.85],
    [0, -0.45, 1.15],
    [0, -0.4, -1.15],
    [-1.45, -0.35, -0.15],
    [1.45, -0.3, 0.15],
    [0, 0.0, 0],
  ]
  const nodeGeo = new THREE.SphereGeometry(0.16, 10, 8)
  const nodeGoldMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const nodeCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  for (let i = 0; i < nodePositions.length; i++) {
    const [nx, ny, nz] = nodePositions[i]
    const nMesh = new THREE.Mesh(nodeGeo, i % 2 === 0 ? nodeGoldMat : nodeCyanMat)
    nMesh.position.set(nx, ny, nz)
    neuralGraph.add(nMesh)
  }
  const edgePairs: ReadonlyArray<readonly [number, number]> = [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [9, 0],
    [9, 5],
    [9, 6],
    [9, 7],
    [9, 8],
    [1, 5],
    [2, 5],
    [3, 6],
    [4, 6],
    [1, 7],
    [3, 7],
    [2, 8],
    [4, 8],
  ]
  const edgePts: number[] = []
  for (const [a, bIdx] of edgePairs) {
    edgePts.push(...nodePositions[a], ...nodePositions[bIdx])
  }
  const edgeGeo = new THREE.BufferGeometry()
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePts, 3))
  const edgeLines = new THREE.LineSegments(
    edgeGeo,
    new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 }),
  )
  neuralGraph.add(edgeLines)

  // =======================================================================
  // 4. OPEN-SOURCE 5-STORY CI/CD FOUNDRY (66, 0, -50)
  // =======================================================================
  addLedSign({
    title: 'OPEN-SOURCE CI/CD FOUNDRY',
    subtitle: 'LARAVEL #62445 · FLOCK #164 · QISKIT / IQUANTUM',
    accentHex: '#F43F5E',
    landmarkId: 'district-oss',
    x: 68.5,
    y: 6.75,
    z: -46.5,
    w: 6.0,
    h: 1.2,
    rotY: -Math.PI / 4,
  })

  // 6 Animated Git Commit Cubes gliding along the 3 orthogonal lanes
  interface CommitCube {
    mesh: THREE.Mesh
    mat: THREE.MeshBasicMaterial
    baseColor: THREE.Color
    laneZ: number
    phase: number
    speed: number
  }
  const commitCubes: CommitCube[] = []
  const commitGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42)
  const commitMergedColor = new THREE.Color(0x34d399)
  const laneHexes = [0xf43f5e, 0xf59e0b, 0x06b6d4]
  for (let lane = 0; lane < 3; lane++) {
    for (let k = 0; k < 2; k++) {
      const baseColor = new THREE.Color(laneHexes[lane])
      const mat = new THREE.MeshBasicMaterial({ color: baseColor.clone() })
      const mesh = new THREE.Mesh(commitGeo, mat)
      mesh.position.set(58.5, 0.78, OSS_LANE_Z[lane])
      ossGroup.add(mesh)
      commitCubes.push({
        mesh,
        mat,
        baseColor,
        laneZ: OSS_LANE_Z[lane],
        phase: (lane * 0.21 + k * 0.5) % 1,
        speed: 0.16 + lane * 0.025,
      })
    }
  }

  // =======================================================================
  // 5. CAREER HQ — AKAKUS ENERGY PUMPJACK & CONTROL TOWER (28, 0, -4)
  // =======================================================================
  addLedSign({
    title: 'CAREER HQ · AKAKUS & KODOTIQ',
    subtitle: 'SOFTWARE ENGINEER · CO-FOUNDER · DISTRIBUTED & QUANTUM',
    accentHex: '#F59E0B',
    landmarkId: 'district-career',
    x: snapGrid(CAREER_TOWER_OX),
    y: 9.95,
    z: snapGrid(CAREER_TOWER_OZ) + 1.85,
    w: 5.0,
    h: 1.1,
  })

  // Animated Rocking Pumpjack Beam at (24.0, 0.48, -1.92)
  const pumpBase = new THREE.Group()
  pumpBase.position.set(snapGrid(CAREER_PUMP_OX), 0.48, snapGrid(CAREER_PUMP_OZ))
  root.add(pumpBase)

  const pumpSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.72,
  })
  const pumpYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.42,
    metalness: 0.45,
  })

  // A-frame Samson post
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), pumpSteelMat)
  postL.position.set(-0.28, 1.05, 0)
  postL.rotation.z = -0.18
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), pumpSteelMat)
  postR.position.set(0.28, 1.05, 0)
  postR.rotation.z = 0.18
  pumpBase.add(postL, postR)

  // Pivoting Walking Beam + Curved Horsehead
  const pumpBeamPivot = new THREE.Group()
  pumpBeamPivot.position.set(0, 2.08, 0)
  const walkingBeam = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 0.28), pumpYellowMat)
  pumpBeamPivot.add(walkingBeam)
  const horseHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.34), pumpSteelMat)
  horseHead.position.set(-1.55, -0.18, 0)
  pumpBeamPivot.add(horseHead)
  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.44), pumpSteelMat)
  counterWeight.position.set(1.42, -0.06, 0)
  pumpBeamPivot.add(counterWeight)
  pumpBase.add(pumpBeamPivot)

  // Reciprocating vertical sucker rod
  const suckerRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 2.1, 8),
    turbineBladeMat,
  )
  suckerRod.position.set(-1.62, 1.0, 0)
  pumpBase.add(suckerRod)

  // =======================================================================
  // 6. ISLAND 2 ANIMATED PROPS, 3D ROOFTOP MONUMENTS & CLICKABLE LED SIGNS
  // =======================================================================
  const chromeMonumentMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.9,
  })
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.72,
  })

  // OpenDeskDZ Sign + Giant 3D Glowing Dual-Monitor Coworking Desk & Steaming Coffee Mug Monument
  addLedSign({
    title: 'OPENDESK DZ · COWORKING & OFFICES',
    subtitle: 'HOT-DESKS · WORKSHOPS · 10 CONTAINERS',
    accentHex: '#38BDF8',
    landmarkId: 'bldg-opendesk',
    x: snapGrid(OPENDESK_OX),
    y: 10.4,
    z: -37.6,
    w: 7.2,
    h: 1.25,
  })

  const openDeskMonument = new THREE.Group()
  openDeskMonument.position.set(-123.36, 4.1, -30.24)
  westMetroGroup.add(openDeskMonument)

  const oakDeskMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.45,
    metalness: 0.12,
  })
  const screenGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const ceramicWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.1,
  })

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 1.35), oakDeskMat)
  deskTop.userData.landmarkId = 'bldg-opendesk'
  openDeskMonument.add(deskTop)
  clickableMeshes.push(deskTop)

  for (const [lx, lz] of [
    [-1.4, -0.52],
    [1.4, -0.52],
    [-1.4, 0.52],
    [1.4, 0.52],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.74, 0.12), darkMetalMat)
    leg.position.set(lx, -0.37, lz)
    openDeskMonument.add(leg)
  }

  // Dual angled glowing monitors
  for (const [mx, yaw] of [
    [-0.68, 0.22],
    [0.52, -0.22],
  ]) {
    const monGroup = new THREE.Group()
    monGroup.position.set(mx, 0.58, -0.22)
    monGroup.rotation.y = yaw

    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.1), chromeMonumentMat)
    stand.position.y = -0.3
    monGroup.add(stand)

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.72, 0.08), darkMetalMat)
    bezel.userData.landmarkId = 'bldg-opendesk'
    monGroup.add(bezel)
    clickableMeshes.push(bezel)

    const screenF = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.6), screenGlowMat)
    screenF.position.z = 0.045
    monGroup.add(screenF)

    const screenB = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.6), screenGlowMat)
    screenB.position.z = -0.045
    screenB.rotation.y = Math.PI
    monGroup.add(screenB)

    openDeskMonument.add(monGroup)
  }

  const deskKb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.28), screenGlowMat)
  deskKb.position.set(-0.08, 0.11, 0.32)
  openDeskMonument.add(deskKb)

  // Steaming Coffee Mug on right corner of desk
  const mugGroup = new THREE.Group()
  mugGroup.position.set(1.18, 0.36, 0.2)
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.56, 14), ceramicWhiteMat)
  mugBody.userData.landmarkId = 'bldg-opendesk'
  mugGroup.add(mugBody)
  clickableMeshes.push(mugBody)
  const mugCoffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.3 }),
  )
  mugCoffee.position.y = 0.27
  mugGroup.add(mugCoffee)
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 14), ceramicWhiteMat)
  mugHandle.position.set(0.28, 0.02, 0)
  mugGroup.add(mugHandle)
  openDeskMonument.add(mugGroup)

  // Rising steam puffs above coffee mug
  const coffeeSteamPuffs: Array<{ mesh: THREE.Mesh; phase: number }> = []
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.65,
  })
  const steamGeo = new THREE.SphereGeometry(0.11, 8, 6)
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(steamGeo, steamMat)
    puff.position.set(1.18, 0.8 + i * 0.26, 0.2)
    openDeskMonument.add(puff)
    coffeeSteamPuffs.push({ mesh: puff, phase: i / 3 })
  }

  // Kodotiq Sign + Giant Rotating 3D Glowing < / > Code Brackets Monument
  addLedSign({
    title: 'KODOTIQ · SOFTWARE & AI STUDIO',
    subtitle: 'SAAS ENGINEERING · DOKPLOY · 162MS',
    accentHex: '#6366F1',
    landmarkId: 'bldg-kodotiq',
    x: snapGrid(KODOTIQ_OX),
    y: 11.75,
    z: snapGrid(KODOTIQ_OZ) + 2.05,
    w: 5.8,
    h: 1.2,
  })

  const kodotiqBrackets = new THREE.Group()
  kodotiqBrackets.position.set(snapGrid(KODOTIQ_OX), 4.4, -35.8)
  westMetroGroup.add(kodotiqBrackets)

  const bracketCyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.45,
  })
  const bracketIndigoMat = new THREE.MeshStandardMaterial({
    color: 0x818cf8,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.45,
  })
  const armGeo = new THREE.BoxGeometry(1.15, 0.24, 0.26)
  // Left '<' bracket
  const ltTop = new THREE.Mesh(armGeo, bracketCyanMat)
  ltTop.position.set(-1.35, 0.33, 0)
  ltTop.rotation.z = 0.62
  ltTop.userData.landmarkId = 'bldg-kodotiq'
  const ltBot = new THREE.Mesh(armGeo, bracketCyanMat)
  ltBot.position.set(-1.35, -0.33, 0)
  ltBot.rotation.z = -0.62
  ltBot.userData.landmarkId = 'bldg-kodotiq'
  // Center '/' slash
  const slashBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 0.26), bracketIndigoMat)
  slashBar.rotation.z = -0.32
  slashBar.userData.landmarkId = 'bldg-kodotiq'
  // Right '>' bracket
  const gtTop = new THREE.Mesh(armGeo, bracketCyanMat)
  gtTop.position.set(1.35, 0.33, 0)
  gtTop.rotation.z = -0.62
  gtTop.userData.landmarkId = 'bldg-kodotiq'
  const gtBot = new THREE.Mesh(armGeo, bracketCyanMat)
  gtBot.position.set(1.35, -0.33, 0)
  gtBot.rotation.z = 0.62
  gtBot.userData.landmarkId = 'bldg-kodotiq'
  kodotiqBrackets.add(ltTop, ltBot, slashBar, gtTop, gtBot)
  clickableMeshes.push(ltTop, ltBot, slashBar, gtTop, gtBot)

  // Magic Technology ⌘K Sign
  addLedSign({
    title: 'MAGIC TECH · PC & HARDWARE STORE',
    subtitle: 'GAMING PCS · MONITORS · ⌘K SEARCH',
    accentHex: '#EC4899',
    landmarkId: 'bldg-magic',
    x: snapGrid(MAGIC_OX),
    y: 4.35,
    z: snapGrid(MAGIC_OZ) + 2.35,
    w: 5.4,
    h: 1.1,
  })

  // Eisenhower Matrix Sign + 4 Kinetic Priority Cubes
  addLedSign({
    title: 'EISENHOWER MATRIX · TASK PLANNER',
    subtitle: '4-QUADRANT TRIAGE · POMODORO FOCUS',
    accentHex: '#22C55E',
    landmarkId: 'bldg-matrix',
    x: -75.12,
    y: 7.25,
    z: -44.6,
    w: 6.0,
    h: 1.1,
  })
  const matrixOrbs: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; phase: number }> = []
  const matrixOrbSpecs: ReadonlyArray<readonly [number, number, number]> = [
    [-76.5, 5.2, 0x34d399],
    [-73.7, 5.2, 0x38bdf8],
    [-76.5, 2.0, 0xfbbf24],
    [-73.7, 2.0, 0xfb7185],
  ]
  for (let i = 0; i < matrixOrbSpecs.length; i++) {
    const [mx, my, hex] = matrixOrbSpecs[i]
    const orb = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      new THREE.MeshBasicMaterial({ color: hex }),
    )
    orb.position.set(mx, my, -43.9)
    westMetroGroup.add(orb)
    matrixOrbs.push({ mesh: orb, baseX: mx, baseY: my, phase: i * 1.4 })
  }

  // Servos KDS Sign (raised to y: 7.05) + Giant Rotating 3D Golden Pizza & Chef Hat Monument + Flames + Sparks
  addLedSign({
    title: 'SERVOS · RESTAURANT, PIZZA & POS',
    subtitle: 'BRICK-OVEN PIZZA · QR TABLES · LIVE KDS',
    accentHex: '#EF4444',
    landmarkId: 'bldg-servos',
    x: snapGrid(SERVOS_OX),
    y: 7.05,
    z: snapGrid(SERVOS_OZ) + 1.85,
    w: 6.4,
    h: 1.15,
  })

  // Giant Rotating 3D Golden Pizza & White Chef Hat Monument on Servos roof
  const servosMonument = new THREE.Group()
  servosMonument.position.set(snapGrid(SERVOS_OX), 8.2, snapGrid(SERVOS_OZ))
  westMetroGroup.add(servosMonument)

  const pizzaTilt = new THREE.Group()
  pizzaTilt.position.y = 0.16
  pizzaTilt.rotation.x = 0.24
  const pizzaCrust = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.16, 10, 26),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55, metalness: 0.08 }),
  )
  pizzaCrust.rotation.x = Math.PI / 2
  pizzaCrust.userData.landmarkId = 'bldg-servos'
  pizzaTilt.add(pizzaCrust)
  clickableMeshes.push(pizzaCrust)

  const pizzaCheese = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.52, 0.14, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0x854d0e,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    }),
  )
  pizzaCheese.userData.landmarkId = 'bldg-servos'
  pizzaTilt.add(pizzaCheese)
  clickableMeshes.push(pizzaCheese)

  const pepperoniMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 })
  const pepperoniGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10)
  const pepCoords: ReadonlyArray<readonly [number, number]> = [
    [0, 0],
    [0.78, 0.22],
    [-0.78, -0.22],
    [0.24, 0.85],
    [-0.24, -0.85],
    [0.68, -0.68],
    [-0.68, 0.68],
  ]
  for (const [px, pz] of pepCoords) {
    const pep = new THREE.Mesh(pepperoniGeo, pepperoniMat)
    pep.position.set(px, 0.04, pz)
    pizzaTilt.add(pep)
  }
  const basilMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 })
  const basilGeo = new THREE.BoxGeometry(0.22, 0.08, 0.14)
  for (const [bx, bz] of [
    [0.42, 0.36],
    [-0.44, 0.32],
    [0.35, -0.4],
    [-0.38, -0.38],
  ]) {
    const leaf = new THREE.Mesh(basilGeo, basilMat)
    leaf.position.set(bx, 0.11, bz)
    leaf.rotation.y = bx * 2
    pizzaTilt.add(leaf)
  }
  servosMonument.add(pizzaTilt)

  // White Chef Hat (Toque) perched atop the pizza
  const chefHatGroup = new THREE.Group()
  chefHatGroup.position.y = 0.88
  const hatBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.6, 0.6, 16),
    ceramicWhiteMat,
  )
  hatBand.userData.landmarkId = 'bldg-servos'
  chefHatGroup.add(hatBand)
  clickableMeshes.push(hatBand)

  const hatRibbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.62, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }),
  )
  hatRibbon.position.y = -0.18
  chefHatGroup.add(hatRibbon)

  const puffGeo = new THREE.SphereGeometry(0.52, 12, 10)
  for (const [hx, hy, hz] of [
    [0, 0.68, 0],
    [0.36, 0.52, 0],
    [-0.36, 0.52, 0],
    [0, 0.52, 0.36],
    [0, 0.52, -0.36],
  ]) {
    const puff = new THREE.Mesh(puffGeo, ceramicWhiteMat)
    puff.position.set(hx, hy, hz)
    puff.userData.landmarkId = 'bldg-servos'
    chefHatGroup.add(puff)
  }
  servosMonument.add(chefHatGroup)

  // Flickering Pizza Oven Flames (inside both open brick oven hearths)
  const ovenFlames: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = []
  const flameGeo = new THREE.ConeGeometry(0.18, 0.52, 6)
  const flameColors = [0xf97316, 0xfacc15, 0xef4444]
  for (let o = 0; o < SERVOS_OVEN_X.length; o++) {
    const ox = snapGrid(SERVOS_OVEN_X[o])
    for (let k = 0; k < 3; k++) {
      const fMesh = new THREE.Mesh(
        flameGeo,
        new THREE.MeshBasicMaterial({ color: flameColors[k] }),
      )
      fMesh.position.set(ox + (k - 1) * 0.22, 0.72, snapGrid(SERVOS_OZ) - 0.15)
      westMetroGroup.add(fMesh)
      ovenFlames.push({ mesh: fMesh, baseY: 0.72, phase: o * 2.7 + k * 1.9 })
    }
  }

  // WebSocket Order Sparks (Patio QR Tables -> Waiter POS -> Brick-Oven KDS)
  interface OrderSpark {
    mesh: THREE.Mesh
    start: THREE.Vector3
    end: THREE.Vector3
    phase: number
    speed: number
  }
  const orderSparks: OrderSpark[] = []
  const sparkGeo = new THREE.SphereGeometry(0.13, 8, 8)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const sparkRoutes: ReadonlyArray<readonly [THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(-125.0, 1.0, 0.2), new THREE.Vector3(-114.2, 1.3, -4.3)],
    [new THREE.Vector3(-120.7, 1.0, 0.2), new THREE.Vector3(-114.2, 1.3, -4.3)],
    [new THREE.Vector3(-116.4, 1.0, 0.2), new THREE.Vector3(-114.2, 1.3, -4.3)],
    [new THREE.Vector3(-114.2, 1.3, -4.3), new THREE.Vector3(-123.3, 1.2, -5.8)],
    [new THREE.Vector3(-114.2, 1.3, -4.3), new THREE.Vector3(-119.5, 1.2, -5.8)],
  ]
  for (let i = 0; i < sparkRoutes.length; i++) {
    const [start, end] = sparkRoutes[i]
    const mesh = new THREE.Mesh(sparkGeo, sparkMat)
    westMetroGroup.add(mesh)
    orderSparks.push({ mesh, start, end, phase: i * 0.2, speed: 0.42 })
  }

  // GemGym 360° Two-Faced Signs (South + North Entry) + Giant Rotating 4.6m Barbell + Swaying Punching Bag + Face-ID Beams
  addLedSign({
    title: 'GEM GYM · FITNESS & WEIGHTS CLUB',
    subtitle: 'TREADMILLS · FREE WEIGHTS · FACE-ID GATES',
    accentHex: '#10B981',
    landmarkId: 'bldg-gemgym',
    x: snapGrid(GEMGYM_OX),
    y: 4.55,
    z: snapGrid(GEMGYM_OZ) + 2.75,
    w: 7.0,
    h: 1.2,
    rotY: 0,
  })
  addLedSign({
    title: 'GEM GYM · FITNESS & WEIGHTS CLUB',
    subtitle: 'TREADMILLS · FREE WEIGHTS · FACE-ID GATES',
    accentHex: '#10B981',
    landmarkId: 'bldg-gemgym',
    x: snapGrid(GEMGYM_OX),
    y: 4.55,
    z: snapGrid(GEMGYM_OZ) - 2.75,
    w: 7.0,
    h: 1.2,
    rotY: Math.PI,
  })

  // Rooftop Pedestal Anchor + Giant Rotating 4.6m 3D Chrome & Coral-Red/Emerald Barbell Monument
  const barbellPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.44, 1.7, 12),
    darkMetalMat,
  )
  barbellPedestal.position.set(snapGrid(GEMGYM_OX), 4.9, snapGrid(GEMGYM_OZ))
  barbellPedestal.userData.landmarkId = 'bldg-gemgym'
  westMetroGroup.add(barbellPedestal)

  const gemGymBarbell = new THREE.Group()
  gemGymBarbell.position.set(snapGrid(GEMGYM_OX), 5.8, snapGrid(GEMGYM_OZ))
  westMetroGroup.add(gemGymBarbell)

  const barbellBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 4.6, 12),
    chromeMonumentMat,
  )
  barbellBar.rotation.z = Math.PI / 2
  barbellBar.userData.landmarkId = 'bldg-gemgym'
  gemGymBarbell.add(barbellBar)
  clickableMeshes.push(barbellBar)

  const plateSpecs: ReadonlyArray<readonly [number, number, number, number]> = [
    [1.48, 0.82, 0.18, 0xef4444], // Inner giant coral-red bumper plate
    [1.72, 0.66, 0.16, 0x10b981], // Middle emerald plate
    [1.94, 0.48, 0.14, 0x1e293b], // Outer obsidian plate
  ]
  const emeraldRimMat = new THREE.MeshBasicMaterial({ color: 0x34d399 })
  for (const sign of [-1, 1]) {
    for (const [xOff, rad, thick, hex] of plateSpecs) {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(rad, rad, thick, 20),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, metalness: 0.45 }),
      )
      plate.rotation.z = Math.PI / 2
      plate.position.x = sign * xOff
      plate.userData.landmarkId = 'bldg-gemgym'
      gemGymBarbell.add(plate)
      if (rad === 0.82) clickableMeshes.push(plate)
    }
    // Glowing emerald rim ring around the largest bumper plate
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.045, 8, 24), emeraldRimMat)
    rimRing.rotation.y = Math.PI / 2
    rimRing.position.x = sign * 1.48
    rimRing.userData.landmarkId = 'bldg-gemgym'
    gemGymBarbell.add(rimRing)
    // Chrome lock collar
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.16, 10),
      chromeMonumentMat,
    )
    collar.rotation.z = Math.PI / 2
    collar.position.x = sign * 2.12
    gemGymBarbell.add(collar)
  }

  // Swaying Red Heavy Punching Bag inside GemGym's west bay at (-121.3, 2.75, 11.6)
  const punchingBagPivot = new THREE.Group()
  punchingBagPivot.position.set(-121.3, 3.55, 11.6)
  westMetroGroup.add(punchingBagPivot)

  const bagChain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.86, 6),
    darkMetalMat,
  )
  bagChain.position.y = -0.43
  punchingBagPivot.add(bagChain)

  const punchingBag = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 1.32, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.12 }),
  )
  punchingBag.position.y = -1.42
  punchingBag.userData.landmarkId = 'bldg-gemgym'
  punchingBagPivot.add(punchingBag)
  clickableMeshes.push(punchingBag)

  const bagCapTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.285, 0.285, 0.12, 10),
    darkMetalMat,
  )
  bagCapTop.position.y = -0.78
  punchingBagPivot.add(bagCapTop)

  const faceIdBeams: Array<{ bar: THREE.Mesh; phase: number }> = []
  const faceLaserMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  })
  for (let i = 0; i < GEMGYM_GATE_X.length; i++) {
    const gx = snapGrid(GEMGYM_GATE_X[i])
    const gz = snapGrid(GEMGYM_GATE_Z)
    // Translucent biometric field curtain
    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 2.0),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      }),
    )
    curtain.position.set(gx, 1.25, gz)
    westMetroGroup.add(curtain)
    // Active horizontal scanning laser bar sweeping vertically
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.12), faceLaserMat)
    bar.position.set(gx, 1.25, gz)
    westMetroGroup.add(bar)
    faceIdBeams.push({ bar, phase: i * Math.PI * 0.65 })
  }

  // AutoHub Signs (Showroom + Mechanic Garage + AutoSpares) + Giant Crossed Chrome Wrench & Orange Gear-Wheel Monument
  addLedSign({
    title: 'AUTOHUB · AI CAR DIAGNOSTICS',
    subtitle: 'CNN SCANNER · TOWLINK RESCUE · 75MS',
    accentHex: '#F97316',
    landmarkId: 'bldg-autohub',
    x: snapGrid(AUTOHUB_SHOWROOM_OX),
    y: 4.1,
    z: snapGrid(AUTOHUB_SHOWROOM_OZ) + 2.1,
    w: 6.4,
    h: 1.15,
  })
  addLedSign({
    title: 'MECHANIC GARAGE · 2-BAY CAR LIFT',
    subtitle: 'HYDRAULIC LIFTS · ENGINE REPAIR',
    accentHex: '#F97316',
    landmarkId: 'bldg-autohub',
    x: -74.4,
    y: 3.65,
    z: 9.6,
    w: 5.2,
    h: 1.0,
    rotY: Math.PI / 2,
  })
  addLedSign({
    title: 'AUTO SPARES · TIRES & PARTS SHOP',
    subtitle: 'OEM PARTS · TIRES · V6 ENGINES',
    accentHex: '#F59E0B',
    landmarkId: 'bldg-autohub',
    x: -89.52,
    y: 3.45,
    z: 10.08,
    w: 4.8,
    h: 1.0,
    rotY: 0,
  })

  // Giant Rotating 3D Crossed Chrome Wrench & Orange Gear-Wheel Monument atop AutoHub Showroom
  const autoHubPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.38, 0.72, 10),
    darkMetalMat,
  )
  autoHubPedestal.position.set(snapGrid(AUTOHUB_SHOWROOM_OX), 3.96, snapGrid(AUTOHUB_SHOWROOM_OZ))
  autoHubPedestal.userData.landmarkId = 'bldg-autohub'
  westMetroGroup.add(autoHubPedestal)

  const autoHubMonument = new THREE.Group()
  autoHubMonument.position.set(snapGrid(AUTOHUB_SHOWROOM_OX), 5.45, snapGrid(AUTOHUB_SHOWROOM_OZ))
  westMetroGroup.add(autoHubMonument)

  const gearOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.38,
    roughness: 0.32,
    metalness: 0.55,
  })
  const gearRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.2, 10, 24), gearOrangeMat)
  gearRing.userData.landmarkId = 'bldg-autohub'
  autoHubMonument.add(gearRing)
  clickableMeshes.push(gearRing)

  const gearHub = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.26, 14), gearOrangeMat)
  gearHub.rotation.x = Math.PI / 2
  autoHubMonument.add(gearHub)

  const toothGeo = new THREE.BoxGeometry(0.3, 0.34, 0.26)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const tooth = new THREE.Mesh(toothGeo, gearOrangeMat)
    tooth.position.set(Math.cos(a) * 1.36, Math.sin(a) * 1.36, 0)
    tooth.rotation.z = a
    autoHubMonument.add(tooth)
  }
  for (let i = 0; i < 2; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 0.16), gearOrangeMat)
    spoke.rotation.z = (i * Math.PI) / 2
    autoHubMonument.add(spoke)
  }

  // Crossed Chrome Mechanic Wrench spanning boldly across the orange gear
  const wrenchGroup = new THREE.Group()
  wrenchGroup.rotation.z = Math.PI / 4
  wrenchGroup.position.z = 0.26
  const wrenchShaft = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.28, 0.16), chromeMonumentMat)
  wrenchShaft.userData.landmarkId = 'bldg-autohub'
  wrenchGroup.add(wrenchShaft)
  clickableMeshes.push(wrenchShaft)
  for (const sign of [-1, 1]) {
    const headBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.18), chromeMonumentMat)
    headBase.position.set(sign * 1.65, 0, 0)
    wrenchGroup.add(headBase)
    for (const py of [-0.28, 0.28]) {
      const jawProng = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.18), chromeMonumentMat)
      jawProng.position.set(sign * 1.92, py, 0)
      wrenchGroup.add(jawProng)
    }
  }
  autoHubMonument.add(wrenchGroup)

  // Handcrafted Micro-Voxel Red Sports Coupe on Showroom Turntable
  const sportsCoupe = new THREE.Group()
  sportsCoupe.position.set(snapGrid(AUTOHUB_SHOWROOM_OX), 0.3, snapGrid(AUTOHUB_SHOWROOM_OZ))
  westMetroGroup.add(sportsCoupe)

  const redPaintMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.25,
    metalness: 0.55,
  })
  const cabinGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.15,
    metalness: 0.85,
  })
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 })
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.85,
  })

  // Lower chassis + sculpted hood & rear deck
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.48, 1.48), redPaintMat)
  chassis.position.y = 0.42
  chassis.userData.landmarkId = 'bldg-autohub'
  sportsCoupe.add(chassis)
  clickableMeshes.push(chassis)

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.46, 1.24), cabinGlassMat)
  cabin.position.set(-0.12, 0.86, 0)
  sportsCoupe.add(cabin)

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 1.18), redPaintMat)
  roofCap.position.set(-0.18, 1.1, 0)
  sportsCoupe.add(roofCap)

  // Rear GT carbon wing spoiler
  const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 1.52), cabinGlassMat)
  spoilerWing.position.set(-1.38, 0.94, 0)
  sportsCoupe.add(spoilerWing)
  for (const sz of [-0.52, 0.52]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.08), cabinGlassMat)
    strut.position.set(-1.36, 0.78, sz)
    sportsCoupe.add(strut)
  }

  // Headlights (+X) & Taillights (-X)
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  for (const lz of [-0.46, 0.46]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.32), headMat)
    hl.position.set(1.56, 0.48, lz)
    sportsCoupe.add(hl)
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.36), tailMat)
    tl.position.set(-1.56, 0.5, lz)
    sportsCoupe.add(tl)
  }

  // 4 Wheels with metallic alloy rims
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12)
  const rimGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.24, 10)
  for (const [wx, wz] of [
    [0.95, 0.72],
    [0.95, -0.72],
    [-0.95, 0.72],
    [-0.95, -0.72],
  ]) {
    const wMesh = new THREE.Mesh(wheelGeo, tireMat)
    wMesh.rotation.x = Math.PI / 2
    wMesh.position.set(wx, 0.32, wz)
    sportsCoupe.add(wMesh)
    const rMesh = new THREE.Mesh(rimGeo, alloyMat)
    rMesh.rotation.x = Math.PI / 2
    rMesh.position.set(wx, 0.32, wz)
    sportsCoupe.add(rMesh)
  }

  // Sweeping Cyan CNN Scanner Laser Sheet + Arch Emitter sweeping over the turntable!
  const cnnScannerGroup = new THREE.Group()
  cnnScannerGroup.position.set(snapGrid(AUTOHUB_SHOWROOM_OX), 0.5, snapGrid(AUTOHUB_SHOWROOM_OZ))
  westMetroGroup.add(cnnScannerGroup)

  const cnnLaserMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  // Full translucent vertical scan sheet (width across Z = 3.5m, height = 2.05m)
  const cnnCurtain = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.05), cnnLaserMat)
  cnnCurtain.rotation.y = Math.PI / 2
  cnnCurtain.position.y = 1.15
  cnnScannerGroup.add(cnnCurtain)

  const cnnBarMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
  const cnnTopEmitter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 3.65), cnnBarMat)
  cnnTopEmitter.position.y = 2.2
  cnnScannerGroup.add(cnnTopEmitter)

  // =======================================================================
  // PER-FRAME ANIMATION UPDATE (ZERO ALLOCATIONS, ZERO DISPOSALS)
  // =======================================================================
  const tmpColor = new THREE.Color()
  const baseShowroomX = snapGrid(AUTOHUB_SHOWROOM_OX)

  function update(t: number, dt: number, nightFactor: number) {
    const safeDt = Math.min(Math.max(dt, 0), 0.1)
    const nf = Math.max(0, Math.min(1, nightFactor))

    // Periodic Hyperscale Load-Burst Wave (surges fan RPM & telemetry speed every ~11s)
    const burstWave = Math.pow(Math.max(0, Math.sin(t * 0.55)), 4)

    // 1. Hyperscale Cooling Turbines (6 Chiller + 4 Super-Tower)
    const rpmBoost = 1.0 + burstWave * 2.4
    for (let i = 0; i < turbines.length; i++) {
      const tb = turbines[i]
      tb.phase += safeDt * tb.baseSpeed * rpmBoost * tb.dir
      tb.rotor.rotation.y = tb.phase
    }
    cryoRingMat.opacity = 0.62 + burstWave * 0.25 + nf * 0.13

    // 2. 24 Rising Telemetry Data Cubes up the 24-Story Glass Core
    const cubeBoost = 1.0 + burstWave * 1.4
    for (let i = 0; i < risingCubes.length; i++) {
      const rc = risingCubes[i]
      rc.phase = (rc.phase + safeDt * rc.speed * cubeBoost) % 1
      rc.mesh.position.y = rc.minY + rc.phase * (rc.maxY - rc.minY)
      rc.mesh.rotation.y = t * 2.2 + i
    }

    // 3. 6 Cryo-Data Pulses across Elevated Glass Skybridge -> IBM Quantum Lab
    for (let i = 0; i < bridgePulses.length; i++) {
      const bp = bridgePulses[i]
      bp.phase = (bp.phase + safeDt * bp.speed * (1 + burstWave * 0.8)) % 1
      const frac = bp.dir === 1 ? bp.phase : 1 - bp.phase
      bp.mesh.position.x = sbMinX + frac * (sbMaxX - sbMinX)
    }

    // 4. IBM Quantum Bloch Sphere, Qubit Core & Orbiting Wave Rings
    blochGroup.position.y = 12.1 + Math.sin(t * 1.6) * 0.28
    blochSphere.rotation.y = t * 0.55
    blochSphere.rotation.x = Math.sin(t * 0.35) * 0.22
    qubitCore.rotation.y = -t * 1.85
    qubitCore.rotation.x = t * 1.15
    const coreScale = 0.92 + Math.sin(t * 3.4) * 0.12
    qubitCore.scale.setScalar(coreScale)
    qubitCoreMat.emissiveIntensity = 0.75 + nf * 0.55 + Math.sin(t * 3.4) * 0.2
    waveRing1.rotation.z = t * 0.95
    waveRing2.rotation.x = t * 0.72
    waveRing3.rotation.y = -t * 1.1
    stateVectorPivot.rotation.y = t * 1.9

    // 5. FlashMind Golden SHA-256 Vault Wheel & Rooftop Neural Constellation
    const lockStep = Math.sin(t * 0.9)
    vaultWheel.rotation.z = t * 0.65 + lockStep * 0.55
    neuralGraph.rotation.y = t * 0.45
    neuralGraph.position.y = 10.85 + Math.sin(t * 1.8) * 0.22

    // 6. OSS Foundry 6 Git Commit Cubes along 3 Orthogonal Lanes
    const ciGateX = 63.36
    const laneStart = 58.4
    const laneEnd = 67.5
    for (let i = 0; i < commitCubes.length; i++) {
      const cc = commitCubes[i]
      cc.phase = (cc.phase + safeDt * cc.speed) % 1
      const x = laneStart + cc.phase * (laneEnd - laneStart)
      cc.mesh.position.x = x
      cc.mesh.position.y = 0.78 + Math.abs(Math.sin(t * 5 + i)) * 0.08
      cc.mesh.rotation.y = t * 1.6 + i
      // Flash bright emerald once past the CI Test-Gate Arch
      if (x >= ciGateX) {
        tmpColor.copy(cc.baseColor).lerp(commitMergedColor, 0.88)
        cc.mat.color.copy(tmpColor)
      } else {
        cc.mat.color.copy(cc.baseColor)
      }
    }

    // 7. Career HQ Rocking Pumpjack Beam
    const pumpAngle = Math.sin(t * 2.1) * 0.26
    pumpBeamPivot.rotation.z = pumpAngle
    suckerRod.position.y = 1.0 - Math.sin(pumpAngle) * 1.45

    // 8. Eisenhower Matrix Floating Quadrant Orbs
    for (let i = 0; i < matrixOrbs.length; i++) {
      const mo = matrixOrbs[i]
      mo.mesh.position.y = mo.baseY + Math.sin(t * 2.2 + mo.phase) * 0.22
      mo.mesh.rotation.y = t * 1.4 + mo.phase
      mo.mesh.rotation.x = t * 0.9
    }

    // 9. Servos Flickering Pizza Oven Flames & WebSocket Order Sparks
    for (let i = 0; i < ovenFlames.length; i++) {
      const fl = ovenFlames[i]
      const flicker =
        0.78 + Math.sin(t * 14.0 + fl.phase) * 0.22 + Math.cos(t * 21.5 + fl.phase * 1.3) * 0.14
      fl.mesh.scale.set(0.9 + flicker * 0.15, Math.max(0.45, flicker * 1.25), 0.9 + flicker * 0.15)
      fl.mesh.position.y = fl.baseY + (flicker - 0.8) * 0.15
    }
    for (let i = 0; i < orderSparks.length; i++) {
      const sp = orderSparks[i]
      sp.phase = (sp.phase + safeDt * sp.speed) % 1
      sp.mesh.position.lerpVectors(sp.start, sp.end, sp.phase)
      sp.mesh.position.y += Math.sin(sp.phase * Math.PI) * 1.15
    }

    // 10. GemGym Rotating Rooftop Barbell, Swaying Heavy Punching Bag & Scanning Face-ID Laser Beams
    gemGymBarbell.rotation.y = t * 0.85
    punchingBagPivot.rotation.z = Math.sin(t * 2.4) * 0.12
    for (let i = 0; i < faceIdBeams.length; i++) {
      const fb = faceIdBeams[i]
      const sweep = 0.5 + 0.5 * Math.sin(t * 3.1 + fb.phase)
      fb.bar.position.y = 0.45 + sweep * 1.75
    }
    faceLaserMat.opacity = 0.65 + nf * 0.3

    // 11. AutoHub Rotating Sports Coupe, Sweeping Cyan CNN Scanner & Rooftop Wrench/Gear Monument
    sportsCoupe.rotation.y = t * 0.68
    cnnScannerGroup.position.x = baseShowroomX + Math.sin(t * 1.75) * 2.1
    cnnLaserMat.opacity = 0.26 + nf * 0.24 + Math.abs(Math.cos(t * 1.75)) * 0.12
    autoHubMonument.rotation.y = t * 0.78

    // 12. Servos Rooftop Pizza & Chef Hat, Kodotiq < / > Code Brackets, OpenDesk Coworking Desk & Coffee Steam
    servosMonument.rotation.y = t * 0.72
    kodotiqBrackets.rotation.y = t * 0.85
    kodotiqBrackets.position.y = 4.4 + Math.sin(t * 2.0) * 0.18
    openDeskMonument.rotation.y = t * 0.42
    for (let i = 0; i < coffeeSteamPuffs.length; i++) {
      const sp = coffeeSteamPuffs[i]
      const p = (t * 0.45 + sp.phase) % 1
      sp.mesh.position.y = 0.72 + p * 0.88
      sp.mesh.position.x = 1.18 + Math.sin(t * 2.5 + i * 2.1) * 0.09
      const s = 0.65 + Math.sin(p * Math.PI) * 0.65
      sp.mesh.scale.setScalar(s)
    }

    // Keep LED signage crisp day & night (MeshBasicMaterial ignores scene lighting)
    void ledMaterials
  }

  return {
    clickableMeshes,
    disposableTextures,
    update,
  }
}
