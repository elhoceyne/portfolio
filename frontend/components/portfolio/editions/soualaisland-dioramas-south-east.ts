import * as THREE from 'three'
import {
  GARDEN_EXTRA_X,
  GARDEN_SHIFT_X,
  MicroVoxelBuilder,
  SOUTH_SHIFT_Z,
  WEST_SHIFT_X,
  createLedSignTexture,
  getOrigClusterShift,
} from './soualaisland-archipelago-layout'

// =========================================================================
// MAIN ISLAND 3 WEST — SGE NEOCLASSICAL CIVIC PROCUREMENT PALACE (-120, 0, 52)
// Stays strictly within z ∈ [49.8, 53.7] so z ∈ [54, 62] stays 100% clear!
// =========================================================================
function sculptSgePalace(builder: MicroVoxelBuilder): void {
  const ox = -120
  const oz = 51.8
  const id = 'bldg-sge'

  // White marble podium & south-facing colonnade approach steps (max lz = +7 → z <= 53.5)
  builder.addLocalBox(ox, oz, -22, 0, -7, 44, 2, 13, 0xf1f5f9, { landmarkId: id, hollow: true })
  builder.addLocalBox(ox, oz, -12, 0, 6, 24, 1, 1, 0xf8fafc, { landmarkId: id })

  // Terracotta neoclassical palace body (1-voxel hollow shell)
  builder.addLocalBox(ox, oz, -20, 2, -6, 40, 15, 9, 0xc2593a, { landmarkId: id, hollow: true })
  // Sandstone belt course & classical marble cornice
  builder.addLocalBox(ox, oz, -21, 9, -6, 42, 1, 1, 0xe6d5b8, { landmarkId: id })
  builder.addLocalBox(ox, oz, -21, 9, 3, 42, 1, 1, 0xe6d5b8, { landmarkId: id })
  builder.addLocalBox(ox, oz, -21, 17, -7, 42, 1, 12, 0xf8fafc, { landmarkId: id, hollow: true })

  // Tall arched palace windows (front & rear)
  for (let lx = -17; lx <= 15; lx += 6) {
    if (lx >= -4 && lx <= 2) continue
    builder.addLocalBox(ox, oz, lx, 4, 2, 3, 4, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0xfef08a,
    })
    builder.addLocalBox(ox, oz, lx, 11, 2, 3, 4, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0xfef08a,
    })
    builder.addLocalBox(ox, oz, lx, 4, -6, 3, 4, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0xfef08a,
    })
    builder.addLocalBox(ox, oz, lx, 11, -6, 3, 4, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0xfef08a,
    })
  }

  // Grand central civic bronze & amber portal
  builder.addLocalBox(ox, oz, -4, 2, 2, 8, 6, 1, 0x78350f, { landmarkId: id })
  builder.addLocalBox(ox, oz, -2, 3, 2, 4, 4, 1, 0xf59e0b, {
    landmarkId: id,
    nightColor: 0xfde047,
  })

  // 6 Marble Corinthian portico columns along south front (lz = 4)
  for (const cx of [-18, -11, -5, 4, 10, 17]) {
    builder.addLocalBox(ox, oz, cx, 2, 4, 2, 14, 1, 0xf8fafc, { landmarkId: id })
    builder.addLocalBox(ox, oz, cx, 16, 4, 2, 1, 1, 0xfbbf24, { landmarkId: id })
  }

  // Classical triangular pediment above central portico
  for (let step = 0; step < 4; step++) {
    const w = 18 - step * 4
    builder.addLocalBox(ox, oz, -Math.floor(w / 2), 18 + step, 4, w, 1, 1, 0xf8fafc, {
      landmarkId: id,
    })
  }

  // Tiered copper-gold civic rotunda dome
  builder.addLocalCylinder(ox, oz, 0, 18, -2, 7.2, 3, 0xf1f5f9, { landmarkId: id, hollow: true })
  builder.addLocalCylinder(ox, oz, 0, 21, -2, 6.2, 3, 0xd97706, { landmarkId: id, hollow: true })
  builder.addLocalCylinder(ox, oz, 0, 24, -2, 4.6, 3, 0xf59e0b, { landmarkId: id, hollow: true })
  builder.addLocalCylinder(ox, oz, 0, 27, -2, 2.8, 2, 0xfbbf24, { landmarkId: id, hollow: true })
  builder.addLocalCylinder(ox, oz, 0, 29, -2, 1.4, 2, 0xfde047, {
    landmarkId: id,
    nightColor: 0xfef08a,
  })
  builder.addLocalBox(ox, oz, 0, 31, -2, 1, 3, 1, 0xfef08a, {
    landmarkId: id,
    nightColor: 0xfde047,
  })
}

// =========================================================================
// MAIN ISLAND 3 WEST — ACADEMIC #1 DOCTORAL CITADEL & MORTARBOARD (-66, 0, 67)
// =========================================================================
function sculptAcademicCitadel(builder: MicroVoxelBuilder): void {
  const ox = -66
  const oz = 67
  const id = 'district-education'

  // Stepped white marble podium (stays south of z = 62.5)
  builder.addLocalBox(ox, oz, -18, 0, -12, 36, 2, 24, 0xe2e8f0, { landmarkId: id, hollow: true })
  builder.addLocalBox(ox, oz, -15, 2, -9, 30, 2, 18, 0xf8fafc, { landmarkId: id, hollow: true })
  // Royal purple & gold approach runner
  builder.addLocalBox(ox, oz, -4, 1, -12, 8, 1, 3, 0x7e22ce, { landmarkId: id })
  builder.addLocalBox(ox, oz, -3, 3, -9, 6, 1, 1, 0x9333ea, { landmarkId: id })

  // 8 Classical fluted marble columns supporting doctoral entablature
  const colCoords: Array<[number, number]> = [
    [-12, -7],
    [-4, -7],
    [3, -7],
    [11, -7],
    [-12, 6],
    [-4, 6],
    [3, 6],
    [11, 6],
  ]
  for (const [cx, cz] of colCoords) {
    builder.addLocalBox(ox, oz, cx, 4, cz, 2, 11, 2, 0xf8fafc, { landmarkId: id })
    builder.addLocalBox(ox, oz, cx, 15, cz, 2, 1, 2, 0xf59e0b, { landmarkId: id })
  }

  // Central velvet & gold doctoral honor core
  builder.addLocalBox(ox, oz, -7, 4, -4, 14, 11, 8, 0x3b0764, { landmarkId: id, hollow: true })
  // Glowing golden "#1" sculpted emblem on north facade
  builder.addLocalBox(ox, oz, -5, 7, -5, 1, 5, 1, 0xfbbf24, { landmarkId: id, nightColor: 0xfde047 })
  builder.addLocalBox(ox, oz, -2, 7, -5, 1, 5, 1, 0xfbbf24, { landmarkId: id, nightColor: 0xfde047 })
  builder.addLocalBox(ox, oz, -6, 8, -5, 6, 1, 1, 0xfbbf24, { landmarkId: id, nightColor: 0xfde047 })
  builder.addLocalBox(ox, oz, -6, 11, -5, 6, 1, 1, 0xfbbf24, { landmarkId: id, nightColor: 0xfde047 })
  builder.addLocalBox(ox, oz, 3, 7, -5, 2, 5, 1, 0xfde047, { landmarkId: id, nightColor: 0xfef08a })
  builder.addLocalBox(ox, oz, 2, 11, -5, 1, 1, 1, 0xfde047, { landmarkId: id, nightColor: 0xfef08a })
  builder.addLocalBox(ox, oz, 1, 7, -5, 6, 1, 1, 0xfde047, { landmarkId: id, nightColor: 0xfef08a })

  // Classical marble architrave cornice
  builder.addLocalBox(ox, oz, -14, 16, -8, 28, 1, 17, 0xf8fafc, { landmarkId: id, hollow: true })
  builder.addLocalBox(ox, oz, -13, 17, -7, 26, 1, 15, 0xf59e0b, { landmarkId: id, hollow: true })

  // Monumental black-and-gold voxel graduation mortarboard
  builder.addLocalCylinder(ox, oz, 0, 18, 0, 7.4, 5, 0x0f172a, { landmarkId: id, hollow: true })
  builder.addLocalCylinder(ox, oz, 0, 18, 0, 7.6, 1, 0xf59e0b, { landmarkId: id, hollow: true })

  // Diamond-rotated flat square mortarboard top
  for (let dx = -12; dx <= 12; dx++) {
    for (let dz = -12; dz <= 12; dz++) {
      const manhattan = Math.abs(dx) + Math.abs(dz)
      if (manhattan > 12) continue
      const isTrim = manhattan >= 11
      builder.addLocal(ox, oz, dx, 23, dz, isTrim ? 0xf59e0b : 0x111827, {
        landmarkId: id,
        nightColor: isTrim ? 0xfde047 : undefined,
      })
    }
  }

  // Golden crown button at mortarboard apex + hanging golden tassel
  builder.addLocalBox(ox, oz, -1, 24, -1, 3, 2, 3, 0xfbbf24, {
    landmarkId: id,
    nightColor: 0xfde047,
  })
  for (let t = 0; t <= 8; t++) {
    builder.addLocal(ox, oz, t, 24, -Math.floor(t * 0.45), 0xfbbf24, {
      landmarkId: id,
      nightColor: 0xfde047,
    })
  }
  for (let ty = 15; ty <= 23; ty++) {
    builder.addLocal(ox, oz, 8, ty, -3, 0xfbbf24, { landmarkId: id, nightColor: 0xfde047 })
  }
  builder.addLocalBox(ox, oz, 7, 13, -4, 3, 3, 3, 0xf59e0b, {
    landmarkId: id,
    nightColor: 0xfde047,
  })
}

// =========================================================================
// MAIN ISLAND 3 WEST — COMPLETE NIRO SMALL VILLAGE (7 INSTITUTIONS + SQUARE)
// =========================================================================
function sculptNiroVillage(builder: MicroVoxelBuilder): void {
  const id = 'bldg-niro'

  // -----------------------------------------------------------------------
  // 1. NIRO VILLAGE PRIMARY SCHOOL & PLAYGROUND (-122, 0, 75) [k12.niro]
  // -----------------------------------------------------------------------
  {
    const ox = -124
    const oz = 75
    // 2-story warm red-brick & cream schoolhouse (hollow shell)
    builder.addLocalBox(ox, oz, -15, 0, -8, 30, 13, 16, 0xb94a3e, { landmarkId: id, hollow: true })
    // Cream base plinth, mid-belt & corner pilasters
    builder.addLocalBox(ox, oz, -15, 0, -8, 30, 1, 1, 0xf5f0e1, { landmarkId: id })
    builder.addLocalBox(ox, oz, -15, 0, 7, 30, 1, 1, 0xf5f0e1, { landmarkId: id })
    builder.addLocalBox(ox, oz, -15, 7, -8, 30, 1, 1, 0xf5f0e1, { landmarkId: id })
    builder.addLocalBox(ox, oz, -15, 7, 7, 30, 1, 1, 0xf5f0e1, { landmarkId: id })
    for (const px of [-15, 14]) {
      for (const pz of [-8, 7]) {
        builder.addLocalBox(ox, oz, px, 0, pz, 1, 13, 1, 0xf5f0e1, { landmarkId: id })
      }
    }

    // Classroom windows (both stories)
    for (let lx = -12; lx <= 10; lx += 6) {
      if (lx >= -3 && lx <= 2) continue
      builder.addLocalBox(ox, oz, lx, 2, -8, 3, 3, 1, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
      builder.addLocalBox(ox, oz, lx, 9, -8, 3, 3, 1, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
      builder.addLocalBox(ox, oz, lx, 2, 7, 3, 3, 1, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
      builder.addLocalBox(ox, oz, lx, 9, 7, 3, 3, 1, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
    }
    // Front cream entrance gable & blue school door
    builder.addLocalBox(ox, oz, -3, 1, -9, 6, 6, 1, 0xf5f0e1, { landmarkId: id })
    builder.addLocalBox(ox, oz, -2, 1, -9, 4, 4, 1, 0x1d4ed8, { landmarkId: id })
    builder.addLocalBox(ox, oz, -2, 9, -8, 4, 3, 1, 0x93c5fd, {
      landmarkId: id,
      nightColor: 0xfef08a,
    })

    // Pitched slate gable roof (perimeter strips only)
    for (let r = 0; r < 6; r++) {
      const zMin = -8 + r
      const zMax = 7 - r
      if (zMin > zMax) break
      const col = r % 2 === 0 ? 0x334155 : 0x475569
      builder.addLocalBox(ox, oz, -16, 13 + r, zMin, 32, 1, 1, col, { landmarkId: id })
      builder.addLocalBox(ox, oz, -16, 13 + r, zMax, 32, 1, 1, col, { landmarkId: id })
      if (zMax - zMin <= 2) {
        builder.addLocalBox(ox, oz, -16, 13 + r, zMin, 32, 1, zMax - zMin + 1, col, {
          landmarkId: id,
        })
      }
    }

    // Golden school-bell cupola atop the ridge
    builder.addLocalBox(ox, oz, -2, 19, -2, 5, 4, 5, 0xf8fafc, { landmarkId: id, hollow: true })
    builder.addLocalBox(ox, oz, -1, 20, -1, 2, 2, 2, 0xfbbf24, {
      landmarkId: id,
      nightColor: 0xfde047,
    })
    builder.addLocalBox(ox, oz, -3, 23, -3, 7, 1, 7, 0x1e293b, { landmarkId: id })
    builder.addLocalBox(ox, oz, -1, 24, -1, 3, 2, 3, 0x334155, { landmarkId: id })
    builder.addLocal(ox, oz, 0, 26, 0, 0xfde047, { landmarkId: id, nightColor: 0xfef08a })

    // Yellow school-bus drop-off curb along north front (z ≈ 70.2)
    builder.addLocalBox(ox, oz, -14, 0, -19, 28, 1, 2, 0xfacc15, { landmarkId: id })
    builder.addLocalBox(ox, oz, -15, 0, -18, 1, 7, 1, 0x475569, { landmarkId: id })
    builder.addLocalBox(ox, oz, -16, 6, -18, 3, 2, 1, 0xfacc15, {
      landmarkId: id,
      nightColor: 0xfde047,
    })

    // Colorful Front Playground on east side (x ∈ [-118.2, -114.4], z ∈ [71.0, 80.5])
    const px = -116.5
    const pz = 75.5
    builder.addLocalBox(px, pz, -6, 0, -13, 12, 1, 1, 0x22c55e, { landmarkId: id })
    builder.addLocalBox(px, pz, -6, 0, 12, 12, 1, 1, 0x22c55e, { landmarkId: id })
    builder.addLocalBox(px, pz, 5, 0, -13, 1, 1, 26, 0x22c55e, { landmarkId: id })
    // Red & yellow slide with ladder
    builder.addLocalBox(px, pz, -3, 0, -10, 3, 6, 3, 0x3b82f6, { landmarkId: id, hollow: true })
    builder.addLocalBox(px, pz, -3, 6, -10, 3, 1, 3, 0xfacc15, { landmarkId: id })
    for (let s = 0; s < 5; s++) {
      builder.addLocalBox(px, pz, s, 5 - s, -9, 2, 1, 2, 0xef4444, { landmarkId: id })
    }
    // Blue swing-set frame with 2 yellow swings
    builder.addLocalBox(px, pz, -3, 0, -1, 1, 8, 1, 0x2563eb, { landmarkId: id })
    builder.addLocalBox(px, pz, -3, 0, 6, 1, 8, 1, 0x2563eb, { landmarkId: id })
    builder.addLocalBox(px, pz, -3, 8, -1, 1, 1, 8, 0x1d4ed8, { landmarkId: id })
    for (const sz of [1, 4]) {
      builder.addLocalBox(px, pz, -3, 2, sz, 1, 6, 1, 0x94a3b8, { landmarkId: id })
      builder.addLocalBox(px, pz, -4, 1, sz, 3, 1, 1, 0xfacc15, { landmarkId: id })
    }
    // Basketball hoop & backboard
    builder.addLocalBox(px, pz, 2, 0, 10, 1, 9, 1, 0x475569, { landmarkId: id })
    builder.addLocalBox(px, pz, 0, 8, 9, 5, 3, 1, 0xf8fafc, { landmarkId: id })
    builder.addLocalBox(px, pz, 1, 8, 8, 3, 1, 1, 0xf97316, { landmarkId: id })

    // Silver bicycle rack with 3 colorful bikes
    builder.addLocalBox(ox, oz, -12, 0, 14, 12, 1, 2, 0x94a3b8, { landmarkId: id })
    const bikeColors = [0xef4444, 0x0ea5e9, 0x10b981]
    for (let b = 0; b < 3; b++) {
      const bx = -10 + b * 4
      builder.addLocalBox(ox, oz, bx, 1, 14, 1, 2, 3, bikeColors[b], { landmarkId: id })
      builder.addLocal(ox, oz, bx, 3, 14, 0x1e293b, { landmarkId: id })
    }
  }

  // -----------------------------------------------------------------------
  // 2. NIRO HIGH SCHOOL & STEM ACADEMY (-122, 0, 93) [lycee.niro]
  // -----------------------------------------------------------------------
  {
    const ox = -122
    const oz = 93
    // 3-story limestone & blue-glass STEM academy (1-voxel hollow shell)
    builder.addLocalBox(ox, oz, -18, 0, -11, 36, 20, 22, 0xe2dcc8, { landmarkId: id, hollow: true })

    // 3 Floors of blue-glass STEM & robotics bay windows
    for (let fl = 0; fl < 3; fl++) {
      const fy = 2 + fl * 6
      for (let lx = -14; lx <= 10; lx += 8) {
        builder.addLocalBox(ox, oz, lx, fy, -11, 5, 3, 1, 0x0284c7, {
          landmarkId: id,
          nightColor: 0xbae6fd,
        })
        builder.addLocalBox(ox, oz, lx, fy, 10, 5, 3, 1, 0x0284c7, {
          landmarkId: id,
          nightColor: 0xbae6fd,
        })
      }
      for (let lz = -7; lz <= 3; lz += 6) {
        builder.addLocalBox(ox, oz, 17, fy, lz, 1, 3, 4, 0x0ea5e9, {
          landmarkId: id,
          nightColor: 0x7dd3fc,
        })
        builder.addLocalBox(ox, oz, -18, fy, lz, 1, 3, 4, 0x0ea5e9, {
          landmarkId: id,
          nightColor: 0x7dd3fc,
        })
      }
    }

    // Modern blue-glass north entrance atrium
    builder.addLocalBox(ox, oz, -5, 0, -13, 10, 8, 2, 0x0369a1, {
      landmarkId: id,
      hollow: true,
      nightColor: 0x38bdf8,
    })
    builder.addLocalBox(ox, oz, -7, 8, -14, 14, 1, 3, 0xf8fafc, { landmarkId: id })

    // Rooftop white astronomical telescope observatory dome
    builder.addLocalCylinder(ox, oz, -6, 20, 0, 6.4, 3, 0xe2e8f0, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(ox, oz, -6, 23, 0, 5.6, 2, 0xf8fafc, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(ox, oz, -6, 25, 0, 4.2, 2, 0xf8fafc, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(ox, oz, -6, 27, 0, 2.4, 2, 0xf1f5f9, { landmarkId: id, hollow: true })
    builder.addLocalBox(ox, oz, -7, 24, -6, 2, 4, 3, 0x0f172a, { landmarkId: id })
    for (let t = 0; t < 4; t++) {
      builder.addLocalBox(ox, oz, -7, 25 + t, -7 - t, 2, 1, 2, 0xf59e0b, { landmarkId: id })
    }

    // Landscaped front STEM courtyard planters
    for (const cx of [-15, 9]) {
      builder.addLocalBox(ox, oz, cx, 0, -18, 6, 1, 3, 0xcbd5e1, { landmarkId: id, hollow: true })
      builder.addLocalBox(ox, oz, cx + 1, 1, -17, 4, 1, 1, 0x16a34a, { landmarkId: id })
    }
  }

  // -----------------------------------------------------------------------
  // 3. NIRO UNIVERSITY COLLEGE & 4-SIDED CLOCKTOWER HALL (-94, 0, 94) [univ.niro]
  // -----------------------------------------------------------------------
  {
    const ox = -94
    const oz = 95
    // Collegiate brick & sandstone quad hall (1-voxel hollow shell)
    builder.addLocalBox(ox, oz, -23, 0, -11, 46, 15, 22, 0x9a342a, { landmarkId: id, hollow: true })
    builder.addLocalBox(ox, oz, -23, 0, -11, 46, 1, 1, 0xe6d5b8, { landmarkId: id })
    builder.addLocalBox(ox, oz, -23, 14, -11, 46, 1, 1, 0xe6d5b8, { landmarkId: id })
    builder.addLocalBox(ox, oz, -23, 14, 10, 46, 1, 1, 0xe6d5b8, { landmarkId: id })

    // Collegiate arched windows along east & west wings
    for (let lx = -20; lx <= 17; lx += 7) {
      if (lx >= -6 && lx <= 4) continue
      builder.addLocalBox(ox, oz, lx, 2, -11, 4, 4, 1, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
      builder.addLocalBox(ox, oz, lx, 8, -11, 4, 4, 1, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
      builder.addLocalBox(ox, oz, lx, 2, 10, 4, 4, 1, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
      builder.addLocalBox(ox, oz, lx, 8, 10, 4, 4, 1, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
    }

    // North limestone colonnade & grand arched university doorway
    for (const cx of [-19, -12, -6, 5, 11, 18]) {
      builder.addLocalBox(ox, oz, cx, 0, -15, 2, 9, 1, 0xf1e7d5, { landmarkId: id })
    }
    builder.addLocalBox(ox, oz, -20, 9, -16, 40, 1, 5, 0xe6d5b8, { landmarkId: id, hollow: true })
    builder.addLocalBox(ox, oz, -4, 1, -12, 8, 8, 1, 0xe6d5b8, { landmarkId: id })
    builder.addLocalBox(ox, oz, -2, 1, -12, 4, 6, 1, 0xf59e0b, {
      landmarkId: id,
      nightColor: 0xfde047,
    })

    // Tall 4-Sided Glowing Golden Clocktower (ly = 15..42, copper spire to ly = 49)
    builder.addLocalBox(ox, oz, -5, 15, -5, 10, 27, 10, 0x9a342a, { landmarkId: id, hollow: true })
    for (const qx of [-5, 4]) {
      for (const qz of [-5, 4]) {
        builder.addLocalBox(ox, oz, qx, 15, qz, 1, 27, 1, 0xe6d5b8, { landmarkId: id })
      }
    }
    builder.addLocalBox(ox, oz, -6, 41, -6, 12, 1, 12, 0xe6d5b8, { landmarkId: id, hollow: true })

    // 4-Sided Glowing Golden Clock Faces (ly = 32..38) with dark clock hands
    for (const fz of [-6, 5]) {
      builder.addLocalBox(ox, oz, -3, 32, fz, 6, 6, 1, 0xfef08a, {
        landmarkId: id,
        nightColor: 0xfde047,
      })
      builder.addLocalBox(ox, oz, 0, 35, fz, 1, 2, 1, 0x0f172a, { landmarkId: id })
      builder.addLocalBox(ox, oz, 0, 35, fz, 2, 1, 1, 0x0f172a, { landmarkId: id })
    }
    for (const fx of [-6, 5]) {
      builder.addLocalBox(ox, oz, fx, 32, -3, 1, 6, 6, 0xfef08a, {
        landmarkId: id,
        nightColor: 0xfde047,
      })
      builder.addLocalBox(ox, oz, fx, 35, 0, 1, 2, 1, 0x0f172a, { landmarkId: id })
      builder.addLocalBox(ox, oz, fx, 35, 0, 1, 1, 2, 0x0f172a, { landmarkId: id })
    }

    // Patinated copper spire & golden finial (ly = 42..49)
    for (let s = 0; s < 5; s++) {
      const sw = 10 - s * 2
      if (sw < 2) break
      builder.addLocalBox(
        ox,
        oz,
        -Math.floor(sw / 2),
        42 + s,
        -Math.floor(sw / 2),
        sw,
        1,
        sw,
        0x0d9488,
        { landmarkId: id, hollow: true },
      )
    }
    builder.addLocalBox(ox, oz, 0, 47, 0, 1, 3, 1, 0xfde047, {
      landmarkId: id,
      nightColor: 0xfef08a,
    })
  }

  // -----------------------------------------------------------------------
  // 4. NIRO GRAND PUBLIC & ACADEMIC LIBRARY (-71, 0, 89) [library.niro]
  // Classical domed rotunda + 2-story glass-cutaway front revealing 4 rows
  // of multi-tier oak bookshelves packed with colorful voxel books + patio + ISBN kiosk
  // -----------------------------------------------------------------------
  {
    const ox = -71
    const oz = 90
    // 1-voxel-thick Rear, East & West classical limestone walls (North face OPEN glass cutaway!)
    builder.addLocalBox(ox, oz, -19, 0, 13, 38, 17, 1, 0xe8dfd1, { landmarkId: id })
    builder.addLocalBox(ox, oz, 18, 0, -14, 1, 17, 28, 0xe8dfd1, { landmarkId: id })
    builder.addLocalBox(ox, oz, -19, 0, -14, 1, 17, 28, 0xe8dfd1, { landmarkId: id })
    for (let lz = -9; lz <= 6; lz += 8) {
      builder.addLocalBox(ox, oz, 18, 3, lz, 1, 4, 4, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
      builder.addLocalBox(ox, oz, 18, 10, lz, 1, 4, 4, 0x38bdf8, {
        landmarkId: id,
        nightColor: 0xfef08a,
      })
    }

    // 2nd Floor mezzanine beams flanking central walk-in archway + archway header at ly = 12
    builder.addLocalBox(ox, oz, -19, 9, -14, 11, 1, 1, 0xf8fafc, { landmarkId: id })
    builder.addLocalBox(ox, oz, 9, 9, -14, 10, 1, 1, 0xf8fafc, { landmarkId: id })
    builder.addLocalBox(ox, oz, -9, 12, -14, 19, 1, 1, 0xf8fafc, { landmarkId: id })
    builder.addLocalBox(ox, oz, -20, 17, -15, 40, 1, 30, 0xf1e9dc, {
      landmarkId: id,
      hollow: true,
    })

    // Slender glass-cutaway front mullions along north face
    // Central mullion (mx = 0) removed for ly = 0..11 to open a grand 4.0m walk-in archway (x ∈ [-72.9, -69.1])
    for (const mx of [-19, -9, 9, 18]) {
      builder.addLocalBox(ox, oz, mx, 0, -14, 1, 17, 1, 0xf8fafc, { landmarkId: id })
    }
    builder.addLocalBox(ox, oz, 0, 12, -14, 1, 5, 1, 0xf8fafc, { landmarkId: id })

    // 4 ROWS OF MULTI-TIER OAK BOOKSHELVES PACKED WITH COLORFUL VOXEL BOOKS (2 floors!)
    // Ground floor keeps front reading atrium (sz = -10) and central walkway (lx = -4..4) open for walk-in exploration
    const bookPalette = [0xdc2626, 0x2563eb, 0x16a34a, 0xf59e0b, 0x9333ea, 0x0891b2, 0xe11d48, 0xfef08a]
    const shelfZs = [-10, -3, 4, 10]
    for (let r = 0; r < shelfZs.length; r++) {
      const sz = shelfZs[r]
      for (const baseY of [1, 10]) {
        if (baseY === 1 && sz === -10) continue
        const carveCenterAisle = baseY === 1 && (sz === -3 || sz === 4)
        for (const sx of [-16, -5, 5, 15]) {
          builder.addLocalBox(ox, oz, sx, baseY, sz, 1, 6, 1, 0x7c4a21, { landmarkId: id })
        }
        for (const shelfOff of [1, 4, 6]) {
          if (carveCenterAisle) {
            builder.addLocalBox(ox, oz, -16, baseY + shelfOff, sz, 12, 1, 1, 0x8b5a2b, {
              landmarkId: id,
            })
            builder.addLocalBox(ox, oz, 5, baseY + shelfOff, sz, 11, 1, 1, 0x8b5a2b, {
              landmarkId: id,
            })
          } else {
            builder.addLocalBox(ox, oz, -16, baseY + shelfOff, sz, 32, 1, 1, 0x8b5a2b, {
              landmarkId: id,
            })
          }
          if (shelfOff < 6) {
            for (let bx = -15; bx <= 14; bx++) {
              if (bx === -5 || bx === 5) continue
              if (carveCenterAisle && bx >= -4 && bx <= 4) continue
              const cIdx = Math.abs(bx * 7 + r * 13 + baseY * 3 + shelfOff * 5) % bookPalette.length
              builder.addLocal(ox, oz, bx, baseY + shelfOff + 1, sz, bookPalette[cIdx], {
                landmarkId: id,
              })
              builder.addLocal(
                ox,
                oz,
                bx,
                baseY + shelfOff + 2,
                sz,
                bookPalette[(cIdx + 2) % bookPalette.length],
                { landmarkId: id },
              )
            }
          }
        }
      }
    }

    // 2 Indoor Ground-Floor Oak Reading Tables (lx = -11..-7 & lx = 7..11, lz = -12..-6)
    // Leaves central walk-in walkway (lx = -5..+5) 100% clear!
    for (const tx0 of [-11, 7]) {
      // Corner oak legs
      for (const legX of [tx0, tx0 + 4]) {
        for (const legZ of [-11, -7]) {
          builder.addLocalBox(ox, oz, legX, 0, legZ, 1, 2, 1, 0x5c3a2e, { landmarkId: id })
        }
      }
      // Warm oak reading tabletop
      builder.addLocalBox(ox, oz, tx0, 2, -11, 5, 1, 5, 0x8b5a2b, { landmarkId: id })
      // Reading chairs tucked at north & south sides (strictly inside lz = -12..-6)
      builder.addLocalBox(ox, oz, tx0 + 1, 0, -12, 3, 1, 1, 0xa16207, { landmarkId: id })
      builder.addLocalBox(ox, oz, tx0 + 1, 1, -12, 3, 1, 1, 0x1e3a8a, { landmarkId: id })
      builder.addLocalBox(ox, oz, tx0 + 1, 0, -6, 3, 1, 1, 0xa16207, { landmarkId: id })
      builder.addLocalBox(ox, oz, tx0 + 1, 1, -6, 3, 1, 1, 0x1e3a8a, { landmarkId: id })
      // Open books on the reading table
      builder.addLocalBox(ox, oz, tx0 + 1, 3, -10, 2, 1, 1, 0xf8fafc, { landmarkId: id })
      builder.addLocal(ox, oz, tx0 + 3, 3, -10, 0xdc2626, { landmarkId: id })
      builder.addLocalBox(ox, oz, tx0 + 1, 3, -8, 2, 1, 1, 0xf8fafc, { landmarkId: id })
      builder.addLocal(ox, oz, tx0 + 3, 3, -8, 0x2563eb, { landmarkId: id })
      // Brass & emerald glowing warm banker's study lamp
      builder.addLocal(ox, oz, tx0 + 2, 3, -9, 0xd97706, { landmarkId: id })
      builder.addLocal(ox, oz, tx0 + 2, 4, -9, 0xfef08a, {
        landmarkId: id,
        nightColor: 0xfde047,
      })
      builder.addLocal(ox, oz, tx0 + 2, 5, -9, 0x10b981, {
        landmarkId: id,
        nightColor: 0x34d399,
      })
    }

    // Glowing warm reading lamps on 2nd-floor cutaway gallery + high side sconces
    for (const lampX of [-11, 0, 11]) {
      builder.addLocalBox(ox, oz, lampX, 13, -12, 2, 1, 1, 0xfef08a, {
        landmarkId: id,
        nightColor: 0xfde047,
      })
    }
    for (const lampX of [-11, 11]) {
      builder.addLocalBox(ox, oz, lampX, 8, -12, 2, 1, 1, 0xfef08a, {
        landmarkId: id,
        nightColor: 0xfde047,
      })
    }

    // Classical Domed Rotunda atop the Library (ly = 18..31)
    builder.addLocalCylinder(ox, oz, 0, 18, 0, 10.2, 3, 0xf1e9dc, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(ox, oz, 0, 21, 0, 8.8, 3, 0x0f766e, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(ox, oz, 0, 24, 0, 6.6, 2, 0x14b8a6, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(ox, oz, 0, 26, 0, 4.2, 2, 0x2dd4bf, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(ox, oz, 0, 28, 0, 2.2, 2, 0xfef08a, {
      landmarkId: id,
      hollow: true,
      nightColor: 0xfde047,
    })
    builder.addLocalBox(ox, oz, 0, 30, 0, 1, 2, 1, 0xfbbf24, { landmarkId: id })

    // Outdoor Sandstone Reading Patio on North Front (3 tables + benches + open books)
    builder.addLocalBox(ox, oz, -19, 0, -30, 38, 1, 1, 0xe2d5be, { landmarkId: id })
    builder.addLocalBox(ox, oz, 18, 0, -30, 1, 1, 16, 0xe2d5be, { landmarkId: id })
    for (const tx of [-7, 3, 12]) {
      builder.addLocalBox(ox, oz, tx, 0, -25, 4, 2, 3, 0x8b5a2b, { landmarkId: id })
      builder.addLocalBox(ox, oz, tx + 1, 2, -24, 2, 1, 1, 0xf8fafc, { landmarkId: id })
      builder.addLocalBox(ox, oz, tx + 1, 0, -28, 2, 1, 1, 0xa16207, { landmarkId: id })
      builder.addLocalBox(ox, oz, tx + 1, 0, -21, 2, 1, 1, 0xa16207, { landmarkId: id })
    }

    // Automated Cyan ISBN Book-Return Kiosk (northwest patio corner)
    builder.addLocalBox(ox, oz, -18, 0, -29, 5, 8, 4, 0x1e293b, { landmarkId: id, hollow: true })
    builder.addLocalBox(ox, oz, -17, 8, -29, 3, 1, 4, 0x06b6d4, {
      landmarkId: id,
      nightColor: 0x22d3ee,
    })
    builder.addLocalBox(ox, oz, -17, 4, -30, 3, 3, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0x67e8f9,
    })
    builder.addLocalBox(ox, oz, -17, 2, -30, 3, 1, 1, 0x10b981, {
      landmarkId: id,
      nightColor: 0x34d399,
    })
  }

  // -----------------------------------------------------------------------
  // 5. NIRO EVENT, CONFERENCE & FESTIVAL HALL (-94, 0, 72) [events.niro]
  // -----------------------------------------------------------------------
  {
    const ox = -94
    const oz = 72.5
    // Open-span arched indigo & cyan festival canopy ribs
    for (const rx of [-21, -10, 0, 10, 21]) {
      builder.addLocalBox(ox, oz, rx, 0, -12, 2, 12, 2, 0x312e81, { landmarkId: id })
      builder.addLocalBox(ox, oz, rx, 0, 10, 2, 12, 2, 0x312e81, { landmarkId: id })
    }
    // Parabolic arched canopy membrane
    for (let dz = -12; dz <= 11; dz++) {
      const norm = dz / 12
      const archY = Math.round(12 + (1 - norm * norm) * 7)
      const isStripe = Math.abs(dz) % 4 === 0
      builder.addLocalBox(ox, oz, -22, archY, dz, 45, 1, 1, isStripe ? 0x06b6d4 : 0x3730a3, {
        landmarkId: id,
        nightColor: isStripe ? 0x22d3ee : undefined,
      })
    }

    // Illuminated Keynote LED Stage at north end
    builder.addLocalBox(ox, oz, -12, 0, -10, 24, 2, 5, 0x1e1b4b, { landmarkId: id, hollow: true })
    builder.addLocalBox(ox, oz, -10, 2, -10, 20, 7, 1, 0x06b6d4, {
      landmarkId: id,
      nightColor: 0x38bdf8,
    })
    builder.addLocalBox(ox, oz, -8, 3, -9, 16, 5, 1, 0x1e3a8a, {
      landmarkId: id,
      nightColor: 0x60a5fa,
    })
    builder.addLocalBox(ox, oz, -1, 2, -7, 3, 3, 2, 0xf8fafc, { landmarkId: id })

    // Festival seating rows
    for (const rz of [-2, 3]) {
      for (let rx = -14; rx <= 12; rx += 5) {
        builder.addLocalBox(ox, oz, rx, 0, rz, 3, 2, 2, 0x6366f1, { landmarkId: id })
      }
    }

    // QR Badge Check-In Gates along south entrance
    for (const gx of [-14, -7, 0, 7, 14]) {
      builder.addLocalBox(ox, oz, gx, 0, 10, 2, 5, 2, 0x0f172a, { landmarkId: id })
      builder.addLocal(ox, oz, gx, 5, 10, 0x22d3ee, { landmarkId: id, nightColor: 0x67e8f9 })
      builder.addLocal(ox, oz, gx + 1, 3, 11, 0x10b981, { landmarkId: id, nightColor: 0x34d399 })
    }

    // Colorful festival pennant flags across front eaves
    const penCols = [0xf43f5e, 0xfacc15, 0x22d3ee, 0xa855f7, 0x10b981]
    for (let px = -19; px <= 19; px += 4) {
      const col = penCols[Math.abs(px / 4) % penCols.length]
      builder.addLocalBox(ox, oz, px, 10, 11, 2, 2, 1, col, { landmarkId: id })
      builder.addLocal(ox, oz, px, 9, 11, col, { landmarkId: id })
    }
  }

  // -----------------------------------------------------------------------
  // 6. NIRO COBBLESTONE VILLAGE TOWN SQUARE (-94, 0, 83)
  // -----------------------------------------------------------------------
  {
    const ox = -94
    const oz = 83
    // Central Village Stone Fountain
    builder.addLocalCylinder(ox, oz, 0, 0, 0, 5.6, 2, 0xcbd5e1, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(ox, oz, 0, 1, 0, 4.6, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0x7dd3fc,
    })
    builder.addLocalCylinder(ox, oz, 0, 2, 0, 2.2, 4, 0xe2e8f0, { landmarkId: id })
    builder.addLocalCylinder(ox, oz, 0, 6, 0, 3.2, 1, 0xf8fafc, { landmarkId: id })
    builder.addLocalCylinder(ox, oz, 0, 7, 0, 1.2, 3, 0xe2e8f0, { landmarkId: id })
    builder.addLocal(ox, oz, 0, 10, 0, 0x7dd3fc, { landmarkId: id, nightColor: 0xbae6fd })

    // Custom CNAME DNS Signpost Kiosk (*.niro) at (-104, 0, 83)
    const dx = -104
    const dz = 83
    builder.addLocalBox(dx, dz, -1, 0, -1, 3, 2, 3, 0x475569, { landmarkId: id })
    builder.addLocalBox(dx, dz, 0, 2, 0, 1, 11, 1, 0x1e293b, { landmarkId: id })
    builder.addLocalBox(dx, dz, -5, 11, 0, 5, 1, 1, 0xef4444, { landmarkId: id, nightColor: 0xf87171 })
    builder.addLocalBox(dx, dz, 1, 10, 0, 5, 1, 1, 0x3b82f6, { landmarkId: id, nightColor: 0x60a5fa })
    builder.addLocalBox(dx, dz, 0, 9, -5, 1, 1, 5, 0x06b6d4, { landmarkId: id, nightColor: 0x22d3ee })
    builder.addLocalBox(dx, dz, 0, 8, 1, 1, 1, 5, 0xf59e0b, { landmarkId: id, nightColor: 0xfde047 })
    builder.addLocal(dx, dz, 0, 13, 0, 0x38bdf8, { landmarkId: id, nightColor: 0x7dd3fc })

    // 4 Corner Village Flowerbeds framing the Town Square
    for (const [fx, fz] of [
      [-101, 79.5],
      [-87, 79.5],
      [-101, 86.5],
      [-87, 86.5],
    ]) {
      builder.addLocalBox(fx, fz, -2, 0, -2, 5, 1, 4, 0xcbd5e1, { landmarkId: id, hollow: true })
      builder.addLocalBox(fx, fz, -1, 1, -1, 3, 1, 2, 0x16a34a, { landmarkId: id })
      builder.addLocal(fx, fz, -1, 2, 0, 0xf43f5e, { landmarkId: id })
      builder.addLocal(fx, fz, 1, 2, -1, 0xfacc15, { landmarkId: id })
    }

    // Village Lamp Posts & Olive/Cypress Trees framing the lanes
    for (const [lx, lz] of [
      [-106, 78.5],
      [-84, 78.5],
      [-106, 87.5],
      [-84, 87.5],
    ]) {
      builder.addStreetLamp(lx, lz)
    }
    builder.addMicroTree(-110, 72, 'olive')
    builder.addMicroTree(-110, 96, 'cypress')
    builder.addMicroTree(-83, 71, 'cypress')
    builder.addMicroTree(-82, 96, 'olive')
    builder.addMicroTree(-61, 80, 'cypress')
    builder.addMicroTree(-61, 98, 'olive')
  }

  // -----------------------------------------------------------------------
  // 7. SUB-ISLAND 3B WATERFRONT SUMMIT & GRADUATION AMPHITHEATER (-120, 0, 116)
  // Hollow stepped seating arcs (top tread + front riser only — super crisp & lean!)
  // -----------------------------------------------------------------------
  {
    const ox = -120
    const oz = 117.5
    const tiers = [
      { rMin: 15, rMax: 18, y: 1, col: 0xe2e8f0 },
      { rMin: 18, rMax: 21, y: 3, col: 0xd6cfc2 },
      { rMin: 21, rMax: 24, y: 5, col: 0xcbd5e1 },
      { rMin: 24, rMax: 27, y: 7, col: 0x94a3b8 },
    ]
    for (const tier of tiers) {
      for (let lx = -tier.rMax; lx <= tier.rMax; lx++) {
        if (Math.abs(lx) <= 4) continue // center walkway aisle from footbridge
        for (let lz = -tier.rMax; lz <= -6; lz++) {
          const dist = Math.hypot(lx, lz)
          if (dist < tier.rMin || dist > tier.rMax) continue
          // Top tread voxel
          builder.addLocal(ox, oz, lx, tier.y, lz, 0xf8fafc, { landmarkId: id })
          // Front inner riser wall only (keeps underside hollow!)
          if (dist <= tier.rMin + 1.15) {
            for (let ry = Math.max(0, tier.y - 2); ry < tier.y; ry++) {
              builder.addLocal(ox, oz, lx, ry, lz, tier.col, { landmarkId: id })
            }
          }
          // Outer back rim wall on the highest tier
          if (tier.y === 7 && dist >= tier.rMax - 1.15) {
            for (let ry = 0; ry < tier.y; ry++) {
              builder.addLocal(ox, oz, lx, ry, lz, 0x64748b, { landmarkId: id })
            }
          }
        }
      }
    }

    // Illuminated Waterfront Graduation & Summit Stage (z ∈ [117.2, 121.6])
    const sx = -120
    const sz = 119.5
    builder.addLocalBox(sx, sz, -26, 0, -8, 52, 3, 16, 0x1e293b, { landmarkId: id, hollow: true })
    builder.addLocalBox(sx, sz, -26, 2, -8, 52, 1, 1, 0x3b82f6, {
      landmarkId: id,
      nightColor: 0x60a5fa,
    })
    // Graduation backdrop arch
    builder.addLocalBox(sx, sz, -18, 3, 6, 2, 13, 2, 0xe2e8f0, { landmarkId: id })
    builder.addLocalBox(sx, sz, 16, 3, 6, 2, 13, 2, 0xe2e8f0, { landmarkId: id })
    builder.addLocalBox(sx, sz, -18, 16, 6, 36, 2, 2, 0x3b82f6, {
      landmarkId: id,
      nightColor: 0x60a5fa,
    })
    // Center speaker podium
    builder.addLocalBox(sx, sz, -2, 3, -3, 4, 4, 2, 0x92400e, { landmarkId: id })
    builder.addLocalBox(sx, sz, -2, 7, -3, 4, 1, 2, 0xfbbf24, { landmarkId: id })

    // Twin Glowing Graduation & Summit Banners
    for (const [bx, col, night] of [
      [-24, 0x2563eb, 0x60a5fa],
      [20, 0xf59e0b, 0xfde047],
    ] as const) {
      builder.addLocalBox(sx, sz, bx, 3, 4, 1, 15, 1, 0x94a3b8, { landmarkId: id })
      builder.addLocalBox(sx, sz, bx + 4, 3, 4, 1, 15, 1, 0x94a3b8, { landmarkId: id })
      builder.addLocalBox(sx, sz, bx + 1, 6, 4, 3, 10, 1, col, {
        landmarkId: id,
        nightColor: night,
      })
    }
  }
}

// =========================================================================
// MAIN ISLAND 3 WEST — TALL RED-AND-WHITE COASTAL LIGHTHOUSE (-88, 0, 109)
// =========================================================================
function sculptCoastalLighthouse(builder: MicroVoxelBuilder): void {
  const ox = -88
  const oz = 109

  builder.addLocalCylinder(ox, oz, 0, 0, 0, 6.2, 4, 0x475569, { hollow: true })

  // Tapered alternating crimson-red & crisp-white hollow bands (ly = 4..45)
  for (let band = 0; band < 7; band++) {
    const y0 = 4 + band * 6
    const rad = 5.4 - band * 0.28
    const col = band % 2 === 0 ? 0xf8fafc : 0xdc2626
    builder.addLocalCylinder(ox, oz, 0, y0, 0, rad, 6, col, { hollow: true })
  }

  builder.addLocalBox(ox, oz, -1, 4, -6, 3, 5, 1, 0x1e293b)
  for (const wy of [16, 28, 38]) {
    builder.addLocalBox(ox, oz, -1, wy, -5, 2, 2, 1, 0xfef08a, { nightColor: 0xfde047 })
  }

  // Black iron gallery walkway & glass lantern room (ly = 46..54 → y ≈ 12.2 world units!)
  builder.addLocalCylinder(ox, oz, 0, 46, 0, 4.6, 1, 0x1e293b)
  builder.addLocalCylinder(ox, oz, 0, 47, 0, 4.6, 1, 0x0f172a, { hollow: true })
  builder.addLocalCylinder(ox, oz, 0, 48, 0, 3.2, 6, 0xe0f2fe, {
    hollow: true,
    nightColor: 0xfef08a,
  })
  builder.addLocalCylinder(ox, oz, 0, 49, 0, 1.5, 4, 0xfef08a, { nightColor: 0xfde047 })

  // Crimson cupola roof & brass lightning spire
  builder.addLocalCylinder(ox, oz, 0, 54, 0, 3.8, 2, 0xdc2626, { hollow: true })
  builder.addLocalCylinder(ox, oz, 0, 56, 0, 2.4, 2, 0xb91c1c, { hollow: true })
  builder.addLocalCylinder(ox, oz, 0, 58, 0, 1.4, 2, 0xdc2626)
  builder.addLocalBox(ox, oz, 0, 60, 0, 1, 3, 1, 0xfbbf24, { nightColor: 0xfde047 })
}

// =========================================================================
// MAIN ISLAND 3 EAST — FENTEC 5-ACTOR SMART MOBILITY & FENPAY (-22, 0, 77)
// =========================================================================
function sculptFenTecDistrict(builder: MicroVoxelBuilder): void {
  const id = 'bldg-fentec'

  // 1. Slanted Blue Solar-Panel Canopy over 10 Docked E-Scooters (x ∈ [-32, -17], z ∈ [70, 79])
  const hubX = -24.5
  const hubZ = 74.5

  // 6 Steel canopy support pillars
  for (const px of [-21, 0, 21]) {
    builder.addLocalBox(hubX, hubZ, px, 0, -12, 1, 13, 1, 0x475569, { landmarkId: id })
    builder.addLocalBox(hubX, hubZ, px, 0, 10, 1, 17, 1, 0x475569, { landmarkId: id })
  }

  // Slanted blue photovoltaic solar-panel canopy roof (rises toward +z)
  for (let lz = -13; lz <= 11; lz++) {
    const sy = 13 + Math.floor(((lz + 13) / 24) * 5)
    const isGridLine = lz % 6 === 0
    builder.addLocalBox(hubX, hubZ, -22, sy, lz, 45, 1, 1, isGridLine ? 0x94a3b8 : 0x0369a1, {
      landmarkId: id,
    })
    for (let lx = -18; lx <= 18; lx += 9) {
      builder.addLocal(hubX, hubZ, lx, sy, lz, 0x38bdf8, { landmarkId: id })
    }
  }
  builder.addLocalBox(hubX, hubZ, -22, 12, -13, 45, 1, 1, 0x0ea5e9, {
    landmarkId: id,
    nightColor: 0x38bdf8,
  })

  // 10 Colorful Docked E-Scooters (2 rows × 5) with Green LED Charging Docks
  const scooterColors = [0x0ea5e9, 0x22c55e, 0xf59e0b, 0xf43f5e, 0x8b5cf6]
  for (let row = 0; row < 2; row++) {
    const rz = row === 0 ? -8 : 4
    builder.addLocalBox(hubX, hubZ, -22, 0, rz - 2, 44, 2, 1, 0x334155, { landmarkId: id })
    for (let i = 0; i < 5; i++) {
      const sx = -18 + i * 9
      const col = scooterColors[(i + row * 2) % scooterColors.length]
      // Green LED dock indicator
      builder.addLocalBox(hubX, hubZ, sx - 1, 2, rz - 2, 3, 1, 1, 0x10b981, {
        landmarkId: id,
        nightColor: 0x34d399,
      })
      // Scooter chassis, wheels, stem & handlebars
      builder.addLocalBox(hubX, hubZ, sx, 0, rz, 1, 1, 5, col, { landmarkId: id })
      builder.addLocal(hubX, hubZ, sx, 0, rz, 0x0f172a, { landmarkId: id })
      builder.addLocal(hubX, hubZ, sx, 0, rz + 4, 0x0f172a, { landmarkId: id })
      builder.addLocalBox(hubX, hubZ, sx, 1, rz, 1, 4, 1, col, { landmarkId: id })
      builder.addLocalBox(hubX, hubZ, sx - 1, 4, rz, 3, 1, 1, 0xf8fafc, { landmarkId: id })
    }
  }

  // 2. Street-Corner FENPAY SELLER Top-Up Kiosk Booth (x = -13, z = 70)
  const kx = -13
  const kz = 70
  builder.addLocalBox(kx, kz, -7, 0, -5, 14, 10, 10, 0x0f172a, { landmarkId: id, hollow: true })
  builder.addLocalBox(kx, kz, -8, 10, -6, 16, 1, 12, 0x0ea5e9, {
    landmarkId: id,
    hollow: true,
    nightColor: 0x38bdf8,
  })
  builder.addLocalBox(kx, kz, -4, 4, -5, 8, 4, 1, 0x38bdf8, {
    landmarkId: id,
    nightColor: 0x7dd3fc,
  })
  builder.addLocalBox(kx, kz, -5, 3, -6, 10, 1, 1, 0xfacc15, { landmarkId: id })
  builder.addLocalBox(kx, kz, -1, 4, -3, 2, 3, 1, 0xf97316, { landmarkId: id })
  builder.addLocalBox(kx, kz, -1, 7, -3, 2, 1, 1, 0xfde68a, { landmarkId: id })

  // 3. 12-Slot Field-Ops Smart Battery-Swap Cabinet + MQTT Telemetry Tower (x = -12, z = 83)
  const bx = -12
  const bz = 83
  builder.addLocalBox(bx, bz, -7, 0, -8, 7, 12, 14, 0x1e293b, { landmarkId: id, hollow: true })
  builder.addLocalBox(bx, bz, -7, 12, -8, 7, 1, 14, 0x0ea5e9, {
    landmarkId: id,
    hollow: true,
    nightColor: 0x38bdf8,
  })
  // 12 Glowing Battery-Swap Slots (3 rows × 4 columns)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const sy = 2 + row * 3
      const sz = -6 + col * 3
      const charged = (row + col) % 4 !== 0
      builder.addLocalBox(bx, bz, -7, sy, sz, 1, 2, 2, charged ? 0x10b981 : 0xf59e0b, {
        landmarkId: id,
        nightColor: charged ? 0x34d399 : 0xfde047,
      })
    }
  }

  // Tall Lattice MQTT Telemetry Tower (rising to ly = 34 → dish mount at ~8.35 world units)
  builder.addLocalBox(bx, bz, 1, 0, -2, 3, 5, 3, 0x334155, { landmarkId: id, hollow: true })
  builder.addLocalBox(bx, bz, 2, 5, -1, 2, 29, 2, 0x64748b, { landmarkId: id })
  for (const gy of [12, 20, 28]) {
    builder.addLocalBox(bx, bz, 1, gy, -2, 4, 1, 4, 0x0ea5e9, {
      landmarkId: id,
      hollow: true,
      nightColor: 0x38bdf8,
    })
  }

  // 4. Parked Field-Ops Battery-Swap Service Van (x = -25, z = 84)
  const vx = -25
  const vz = 84
  builder.addLocalBox(vx, vz, -10, 2, -5, 20, 6, 10, 0xf8fafc, { landmarkId: id, hollow: true })
  builder.addLocalBox(vx, vz, -10, 2, -5, 20, 2, 10, 0x0284c7, { landmarkId: id, hollow: true })
  builder.addLocalBox(vx, vz, 9, 4, -4, 1, 3, 8, 0x38bdf8, {
    landmarkId: id,
    nightColor: 0xbae6fd,
  })
  builder.addLocal(vx, vz, 9, 2, -3, 0xfef08a, { landmarkId: id, nightColor: 0xfde047 })
  builder.addLocal(vx, vz, 9, 2, 2, 0xfef08a, { landmarkId: id, nightColor: 0xfde047 })
  builder.addLocalBox(vx, vz, 3, 8, -3, 2, 1, 6, 0xf59e0b, {
    landmarkId: id,
    nightColor: 0xfde047,
  })
  for (const tx of [-8, 5]) {
    for (const tz of [-5, 3]) {
      builder.addLocalBox(vx, vz, tx, 0, tz, 3, 2, 2, 0x0f172a, { landmarkId: id })
    }
  }
  builder.addLocalBox(vx, vz, -10, 3, -3, 1, 3, 6, 0x10b981, {
    landmarkId: id,
    nightColor: 0x34d399,
  })
}

// =========================================================================
// MAIN ISLAND 3 EAST — GCM 7-STORY HOSPITAL (+10, 0, 78) & RADASSIST MRI (+19, 0, 78)
// =========================================================================
function sculptGcmAndRadAssist(builder: MicroVoxelBuilder): void {
  // -----------------------------------------------------------------------
  // 1. GCM CLINIC 7-STORY HOSPITAL (landmarkId: 'bldg-gcm')
  // -----------------------------------------------------------------------
  {
    const ox = 9.8
    const oz = 79.5
    const id = 'bldg-gcm'

    // Crisp white 7-story hospital tower (w = 24, h = 40, d = 34, 1-voxel hollow!)
    builder.addLocalBox(ox, oz, -12, 0, -17, 24, 40, 34, 0xf8fafc, {
      landmarkId: id,
      hollow: true,
    })
    // Clinical teal rooftop parapet band
    builder.addLocalBox(ox, oz, -12, 40, -17, 24, 1, 34, 0x14b8a6, {
      landmarkId: id,
      hollow: true,
      nightColor: 0x2dd4bf,
    })

    // 7 Floors of teal clinical ribbon windows
    for (let fl = 1; fl <= 6; fl++) {
      const fy = fl * 5 + 3
      for (let lz = -13; lz <= 10; lz += 6) {
        const lit = (fl + lz) % 3 !== 0 ? 0x99f6e4 : 0xfef08a
        builder.addLocalBox(ox, oz, -12, fy, lz, 1, 3, 4, 0x0ea5e9, {
          landmarkId: id,
          nightColor: lit,
        })
        if (fl >= 3) {
          builder.addLocalBox(ox, oz, 11, fy, lz, 1, 3, 4, 0x0ea5e9, {
            landmarkId: id,
            nightColor: lit,
          })
        }
      }
      for (let lx = -9; lx <= 5; lx += 6) {
        if (fl >= 4 && lx >= -4 && lx <= 3) continue
        builder.addLocalBox(ox, oz, lx, fy, -17, 4, 3, 1, 0x0ea5e9, {
          landmarkId: id,
          nightColor: 0x99f6e4,
        })
        builder.addLocalBox(ox, oz, lx, fy, 16, 4, 3, 1, 0x0ea5e9, {
          landmarkId: id,
          nightColor: 0x99f6e4,
        })
      }
    }

    // Glowing Teal Medical Cross Emblem on North & West Upper Facade
    builder.addLocalBox(ox, oz, -2, 25, -18, 4, 11, 1, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })
    builder.addLocalBox(ox, oz, -5, 29, -18, 10, 3, 1, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })
    builder.addLocalBox(ox, oz, -13, 25, -2, 1, 11, 4, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })
    builder.addLocalBox(ox, oz, -13, 29, -5, 1, 3, 10, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })

    // Rooftop Helipad "H" & corner beacons
    builder.addLocalBox(ox, oz, -6, 40, -6, 12, 1, 12, 0x334155, { landmarkId: id })
    builder.addLocalBox(ox, oz, -3, 41, -4, 1, 1, 8, 0xfacc15, { landmarkId: id })
    builder.addLocalBox(ox, oz, 2, 41, -4, 1, 1, 8, 0xfacc15, { landmarkId: id })
    builder.addLocalBox(ox, oz, -2, 41, 0, 4, 1, 1, 0xfacc15, { landmarkId: id })
    for (const [hx, hz] of [
      [-6, -6],
      [5, -6],
      [-6, 5],
      [5, 5],
    ]) {
      builder.addLocal(ox, oz, hx, 41, hz, 0x10b981, { landmarkId: id, nightColor: 0x34d399 })
    }

    // Automatic Glass ER Vestibule frame on North Front (open walk-in doorway lx = -4..+3, ly = 0..11)
    builder.addLocalBox(ox, oz, -5, 0, -18, 1, 12, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0xbae6fd,
    })
    builder.addLocalBox(ox, oz, 4, 0, -18, 1, 12, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0xbae6fd,
    })
    builder.addLocalBox(ox, oz, -5, 12, -18, 10, 1, 1, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })

    // Red-and-White Emergency Ambulance Intake Portico Canopy (z ∈ [69.2, 75.4])
    builder.addLocalBox(ox, oz, -11, 9, -38, 22, 2, 20, 0xdc2626, {
      landmarkId: id,
      hollow: true,
    })
    builder.addLocalBox(ox, oz, -11, 11, -38, 22, 1, 1, 0xf8fafc, { landmarkId: id })
    for (const cx of [-10, 8]) {
      builder.addLocalBox(ox, oz, cx, 0, -37, 2, 9, 2, 0xf8fafc, { landmarkId: id })
      builder.addLocalBox(ox, oz, cx, 1, -37, 2, 2, 2, 0xdc2626, { landmarkId: id })
    }

    // Carve open the North ER Glass Vestibule doorway (lx = -4..+3, ly = 0..11 on BOTH lz = -17 and lz = -18)
    const gcmGx = builder.toGrid(ox)
    const gcmGz = builder.toGrid(oz)
    for (let lx = -4; lx <= 3; lx++) {
      for (let ly = 0; ly <= 11; ly++) {
        builder.removeCell(gcmGx + lx, ly, gcmGz - 17)
        builder.removeCell(gcmGx + lx, ly, gcmGz - 18)
      }
    }

    // Walk-In Ground-Floor ER Reception & Triage Lobby Interior (ly = 0..12)
    // 1. Crisp checkered clinical tiled floor + teal triage entry runner
    for (let lx = -11; lx <= 10; lx++) {
      for (let lz = -16; lz <= 4; lz++) {
        const isRunner = lx >= -2 && lx <= 1 && lz >= -16 && lz <= -7
        const isAltTile = ((Math.floor((lx + 20) / 2) + Math.floor((lz + 20) / 2)) & 1) === 0
        const floorCol = isRunner ? 0x14b8a6 : isAltTile ? 0xf1f5f9 : 0xe0f2fe
        builder.addLocal(ox, oz, lx, 0, lz, floorCol, { landmarkId: id })
      }
    }

    // 2. Rear ER Reception Partition Wall (lz = +4) + Glowing Teal/Red Interior Hospital Cross
    builder.addLocalBox(ox, oz, -11, 1, 4, 22, 12, 1, 0xf8fafc, { landmarkId: id })
    builder.addLocalBox(ox, oz, -11, 11, 4, 22, 1, 1, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })
    // Glowing red medical cross framed by teal clinical bars on rear reception wall (lz = +3)
    builder.addLocalBox(ox, oz, -1, 5, 3, 2, 6, 1, 0xef4444, {
      landmarkId: id,
      nightColor: 0xf87171,
    })
    builder.addLocalBox(ox, oz, -3, 7, 3, 6, 2, 1, 0xef4444, {
      landmarkId: id,
      nightColor: 0xf87171,
    })
    builder.addLocalBox(ox, oz, -4, 4, 3, 8, 1, 1, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })
    builder.addLocalBox(ox, oz, -4, 11, 3, 8, 1, 1, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })

    // 3. White & Teal Triage Reception Counter (lz = -5) + Glowing Emerald Vitals Screen
    builder.addLocalBox(ox, oz, -6, 1, -5, 12, 3, 2, 0xf8fafc, { landmarkId: id })
    builder.addLocalBox(ox, oz, -6, 2, -5, 12, 1, 1, 0x14b8a6, {
      landmarkId: id,
      nightColor: 0x2dd4bf,
    })
    builder.addLocalBox(ox, oz, -6, 4, -5, 12, 1, 2, 0xe2e8f0, { landmarkId: id })
    // Glowing emerald patient vitals monitor + secondary EHR intake terminal
    builder.addLocalBox(ox, oz, -3, 5, -4, 5, 3, 1, 0x0f172a, { landmarkId: id })
    builder.addLocalBox(ox, oz, -2, 5, -5, 3, 2, 1, 0x10b981, {
      landmarkId: id,
      nightColor: 0x34d399,
    })
    builder.addLocalBox(ox, oz, 3, 5, -4, 2, 2, 1, 0x0ea5e9, {
      landmarkId: id,
      nightColor: 0x7dd3fc,
    })

    // 4. Waiting Room Chairs along West (lx = -10) & East (lx = +8) Interior Walls
    for (const wz of [-13, -10, -7]) {
      // West wall waiting chair
      builder.addLocalBox(ox, oz, -10, 1, wz, 2, 1, 2, 0x475569, { landmarkId: id })
      builder.addLocalBox(ox, oz, -10, 2, wz, 2, 1, 2, 0x0d9488, { landmarkId: id })
      builder.addLocalBox(ox, oz, -11, 2, wz, 1, 3, 2, 0x14b8a6, { landmarkId: id })
      // East wall waiting chair
      builder.addLocalBox(ox, oz, 8, 1, wz, 2, 1, 2, 0x475569, { landmarkId: id })
      builder.addLocalBox(ox, oz, 8, 2, wz, 2, 1, 2, 0x0d9488, { landmarkId: id })
      builder.addLocalBox(ox, oz, 10, 2, wz, 1, 3, 2, 0x14b8a6, { landmarkId: id })
    }

    // 5. Overhead clinical LED light strips inside the ER lobby ceiling (ly = 12)
    for (const lightZ of [-12, -7, -1]) {
      builder.addLocalBox(ox, oz, -5, 12, lightZ, 10, 1, 1, 0xe0f2fe, {
        landmarkId: id,
        nightColor: 0xf8fafc,
      })
    }

    // Parked ER Ambulance right under the intake canopy (x ≈ 7.6, z ≈ 70.6)
    const ax = 7.6
    const az = 70.6
    builder.addLocalBox(ax, az, -3, 2, -7, 7, 5, 14, 0xf8fafc, { landmarkId: id, hollow: true })
    builder.addLocalBox(ax, az, -3, 4, -7, 7, 1, 14, 0xdc2626, { landmarkId: id, hollow: true })
    builder.addLocalBox(ax, az, -2, 4, -7, 5, 2, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0xbae6fd,
    })
    for (const wx of [-3, 2]) {
      for (const wz of [-5, 3]) {
        builder.addLocalBox(ax, az, wx, 0, wz, 2, 2, 3, 0x0f172a, { landmarkId: id })
      }
    }
  }

  // -----------------------------------------------------------------------
  // 2. RADASSIST MEDGEMMA-27B CUTAWAY MRI / DICOM RADIOLOGY WING (+19, 0, 78)
  // Dedicated clickable wing (`landmarkId: 'bldg-radassist'`)
  // -----------------------------------------------------------------------
  {
    const ox = 18.8
    const oz = 78.5
    const id = 'bldg-radassist'

    // Clinical connecting glass corridor linking GCM Hospital to RadAssist Wing
    builder.addLocalBox(14.8, 78.5, -6, 0, -3, 12, 10, 6, 0x0891b2, {
      landmarkId: id,
      hollow: true,
      nightColor: 0x22d3ee,
    })

    // Shielded MRI Pavilion (1-voxel West/South walls & hollow Roof; OPEN cutaway on North & East!)
    builder.addLocalBox(ox, oz, -10, 0, -17, 1, 16, 34, 0xf1f5f9, { landmarkId: id })
    builder.addLocalBox(ox, oz, -10, 0, 16, 20, 16, 1, 0xf1f5f9, { landmarkId: id })
    builder.addLocalBox(ox, oz, 8, 0, -17, 2, 16, 2, 0x0f172a, { landmarkId: id })
    builder.addLocalBox(ox, oz, 8, 0, 15, 2, 16, 2, 0x0f172a, { landmarkId: id })
    builder.addLocalBox(ox, oz, 8, 0, 1, 2, 16, 2, 0x0f172a, { landmarkId: id })
    // Roof slab with glowing cyan MedGemma perimeter band
    builder.addLocalBox(ox, oz, -11, 16, -18, 22, 1, 36, 0xf8fafc, {
      landmarkId: id,
      hollow: true,
    })
    builder.addLocalBox(ox, oz, -11, 15, -18, 22, 1, 1, 0x06b6d4, {
      landmarkId: id,
      nightColor: 0x22d3ee,
    })
    builder.addLocalBox(ox, oz, 10, 15, -18, 1, 1, 36, 0x06b6d4, {
      landmarkId: id,
      nightColor: 0x22d3ee,
    })

    // CUTAWAY CYLINDRICAL WHITE-AND-TEAL MRI MAGNET BORE (hollow shell along Z!)
    const mx = 19.0
    const mz = 76.5
    for (let lz = -4; lz <= 4; lz++) {
      const isEndCap = Math.abs(lz) === 4
      for (let lx = -5; lx <= 5; lx++) {
        for (let ly = 2; ly <= 13; ly++) {
          const dy = ly - 7.5
          const dist = Math.hypot(lx, dy)
          if (dist < 2.9 || dist > 5.4) continue
          const isSkin = dist <= 3.7 || dist >= 4.6 || isEndCap
          if (!isSkin) continue
          const isInnerGlow = dist <= 3.7 && Math.abs(lz) <= 2
          const isTealRing = isEndCap && dist <= 4.3
          const col = isInnerGlow ? 0x22d3ee : isTealRing ? 0x14b8a6 : 0xf8fafc
          builder.addLocal(mx, mz, lx, ly, lz, col, {
            landmarkId: id,
            nightColor: isInnerGlow ? 0x67e8f9 : isTealRing ? 0x2dd4bf : undefined,
          })
        }
      }
    }
    builder.addLocalBox(mx, mz, -3, 0, -3, 6, 2, 6, 0x94a3b8, { landmarkId: id })
    builder.addLocalBox(mx, mz, -2, 0, -13, 4, 3, 9, 0xcbd5e1, { landmarkId: id, hollow: true })
    builder.addLocalBox(mx, mz, -2, 3, -13, 4, 1, 17, 0x0ea5e9, { landmarkId: id })

    // PACS Reading Booth with Dual Glowing Diagnostic Monitors
    builder.addLocalBox(ox, oz, -8, 0, 7, 16, 4, 3, 0x334155, { landmarkId: id, hollow: true })
    builder.addLocalBox(ox, oz, -6, 4, 8, 5, 4, 1, 0x06b6d4, {
      landmarkId: id,
      nightColor: 0x67e8f9,
    })
    builder.addLocalBox(ox, oz, 1, 4, 8, 5, 4, 1, 0x0ea5e9, {
      landmarkId: id,
      nightColor: 0x7dd3fc,
    })
    builder.addLocalBox(ox, oz, -2, 0, 12, 4, 4, 2, 0x1e293b, { landmarkId: id })

    // Rooftop MedGemma-27B AI Beacon Pedestal (below floating DICOM Brain at 19, 5.2, 78)
    builder.addLocalCylinder(19.0, 78.0, 0, 17, 0, 4.2, 2, 0x0f172a, {
      landmarkId: id,
      hollow: true,
    })
    builder.addLocalCylinder(19.0, 78.0, 0, 19, 0, 3.4, 1, 0x06b6d4, {
      landmarkId: id,
      hollow: true,
      nightColor: 0x22d3ee,
    })
  }
}

// =========================================================================
// MAIN ISLAND 3 EAST — HARBOR GANTRY CARGO CRANE & SHIPPING CONTAINERS (+30, 0, 84)
// =========================================================================
function sculptHarborCraneAndContainers(builder: MicroVoxelBuilder): void {
  const ox = 30
  const oz = 84

  const addContainer = (lx: number, ly: number, lz: number, w: number, h: number, d: number, col: number) => {
    builder.addLocalBox(ox, oz, lx, ly, lz, w, h, d, col, { hollow: true })
    builder.addLocal(ox, oz, lx, ly + h - 1, lz, 0x1e293b)
    builder.addLocal(ox, oz, lx + w - 1, ly + h - 1, lz + d - 1, 0x1e293b)
  }

  // Stacked shipping containers (crimson, blue, emerald, amber — hollow)
  addContainer(-9, 0, -28, 7, 5, 14, 0xdc2626)
  addContainer(0, 0, -28, 7, 5, 14, 0x2563eb)
  addContainer(-9, 5, -28, 7, 5, 14, 0xf59e0b)

  addContainer(-9, 0, -8, 7, 5, 14, 0x10b981)
  addContainer(0, 0, -8, 7, 5, 14, 0xdc2626)
  addContainer(0, 5, -8, 7, 5, 14, 0x2563eb)

  addContainer(-9, 0, 12, 7, 5, 14, 0xf59e0b)
  addContainer(0, 0, 12, 7, 5, 14, 0x10b981)

  // Tall Orange Harbor Gantry Cargo Crane
  const craneColor = 0xf97316
  const hazardYellow = 0xfacc15
  for (const legX of [-13, 10]) {
    for (const legZ of [-14, 10]) {
      builder.addLocalBox(ox, oz, legX, 0, legZ, 2, 2, 2, hazardYellow)
      builder.addLocalBox(ox, oz, legX, 2, legZ, 2, 32, 2, craneColor)
    }
    builder.addLocalBox(ox, oz, legX, 16, -14, 2, 1, 26, craneColor)
    builder.addLocalBox(ox, oz, legX, 33, -14, 2, 2, 26, craneColor)
  }

  // Cantilevered lattice gantry boom overhanging eastern harbor water
  for (const bz of [-14, 10]) {
    builder.addLocalBox(ox, oz, -15, 35, bz, 38, 2, 2, craneColor)
  }
  builder.addLocalBox(ox, oz, -13, 37, -14, 2, 1, 26, hazardYellow)
  builder.addLocalBox(ox, oz, 10, 37, -14, 2, 1, 26, hazardYellow)

  // Overhead trolley cab & suspended teal container
  builder.addLocalBox(ox, oz, 1, 32, -4, 5, 3, 5, 0x1e293b, { hollow: true })
  builder.addLocalBox(ox, oz, 2, 33, -4, 3, 1, 1, 0x38bdf8, { nightColor: 0xfef08a })
  for (const cz of [-3, 2]) {
    builder.addLocalBox(ox, oz, 3, 23, cz, 1, 9, 1, 0x94a3b8)
  }
  builder.addLocalBox(ox, oz, 0, 22, -6, 7, 1, 12, hazardYellow)
  addContainer(0, 17, -6, 7, 5, 12, 0x0891b2)
}

// =========================================================================
// ISLANDS 4A & 4B — EASTERN 2-ISLAND HANGOUT GARDEN & VOICE SANCTUARY
// Uses gx = GARDEN_SHIFT_X (38) everywhere so all geometry matches GARDEN_SEATS
// and SOLID_COLLIDERS with 0.00 error!
// =========================================================================
function sculptHangoutGarden(builder: MicroVoxelBuilder): void {
  const gx = GARDEN_SHIFT_X

  // -----------------------------------------------------------------------
  // 1. MONUMENTAL CRIMSON TORII VOICE-SANCTUARY GATE at (34 + gx, 0, 6)
  // Wide open central archway z ∈ [2.2, 9.8] matching Dragon Bridge landing!
  // -----------------------------------------------------------------------
  {
    const ox = 34 + gx // 72
    const oz = 6
    const id = 'garden-cafeteria'

    for (const pz of [-19, 17]) {
      builder.addLocalBox(ox, oz, -2, 0, pz - 1, 4, 3, 4, 0x1e293b, { landmarkId: id })
      builder.addLocalBox(ox, oz, -1, 3, pz, 2, 23, 2, 0xb91c1c, { landmarkId: id })
    }
    // Lower tie-beam (nuki) at ly = 21..22 (5.04u walkable head clearance!)
    builder.addLocalBox(ox, oz, -1, 21, -22, 2, 2, 46, 0xb91c1c, { landmarkId: id })
    builder.addLocalBox(ox, oz, -1, 23, -2, 2, 3, 5, 0x0f172a, { landmarkId: id })
    builder.addLocalBox(ox, oz, -1, 24, -1, 2, 1, 3, 0xfbbf24, {
      landmarkId: id,
      nightColor: 0xfde047,
    })
    // Upper double-tier vermilion & obsidian kasagi lintel
    builder.addLocalBox(ox, oz, -2, 26, -24, 4, 2, 50, 0xdc2626, { landmarkId: id })
    builder.addLocalBox(ox, oz, -2, 28, -26, 4, 1, 54, 0x1e293b, { landmarkId: id })
    builder.addLocalBox(ox, oz, -2, 29, -27, 4, 1, 3, 0x0f172a, { landmarkId: id })
    builder.addLocalBox(ox, oz, -2, 29, 26, 4, 1, 3, 0x0f172a, { landmarkId: id })
  }

  // -----------------------------------------------------------------------
  // 2. CENTRAL 3-TIER MARBLE FOUNTAIN SQUARE at (48 + gx, 0, 8)
  // -----------------------------------------------------------------------
  {
    const ox = 48 + gx // 86
    const oz = 8
    builder.addLocalCylinder(ox, oz, 0, 0, 0, 8.4, 3, 0xf1f5f9, { hollow: true })
    builder.addLocalCylinder(ox, oz, 0, 2, 0, 7.4, 1, 0x38bdf8, { nightColor: 0x7dd3fc })
    builder.addLocalCylinder(ox, oz, 0, 3, 0, 2.2, 5, 0xe2e8f0)
    builder.addLocalCylinder(ox, oz, 0, 8, 0, 5.0, 2, 0xf8fafc, { hollow: true })
    builder.addLocalCylinder(ox, oz, 0, 9, 0, 4.0, 1, 0x38bdf8, { nightColor: 0x7dd3fc })
    builder.addLocalCylinder(ox, oz, 0, 10, 0, 1.4, 3, 0xe2e8f0)
    builder.addLocalCylinder(ox, oz, 0, 13, 0, 2.4, 1, 0xf8fafc)
    builder.addLocalBox(ox, oz, 0, 14, 0, 1, 2, 1, 0xfbbf24, { nightColor: 0xfde047 })
  }

  // -----------------------------------------------------------------------
  // 3. GRAND OPEN-AIR GARDEN CAFETERIA & ESPRESSO BAR (48 + gx, 0, -14)
  // -----------------------------------------------------------------------
  {
    const id = 'garden-cafeteria'
    const barX = 48 + gx
    const barZ = -22.6

    // Barista & Bakery Counter (x ∈ [41.6 + gx, 54.4 + gx], z ∈ [-23.3, -22.0])
    builder.addLocalBox(barX, barZ, -26, 0, -3, 52, 4, 5, 0x78350f, {
      landmarkId: id,
      hollow: true,
    })
    builder.addLocalBox(barX, barZ, -27, 4, -3, 54, 1, 6, 0xf8fafc, { landmarkId: id })
    // Chrome dual-group espresso machine
    builder.addLocalBox(barX, barZ, -4, 5, -2, 8, 3, 3, 0x94a3b8, { landmarkId: id })
    builder.addLocal(barX, barZ, -2, 7, 1, 0xef4444, { landmarkId: id, nightColor: 0xf87171 })
    builder.addLocal(barX, barZ, 2, 7, 1, 0x10b981, { landmarkId: id, nightColor: 0x34d399 })
    // Bakery pastry display case & coffee grinder
    builder.addLocalBox(barX, barZ, -22, 5, -2, 9, 3, 3, 0xe0f2fe, {
      landmarkId: id,
      hollow: true,
    })
    builder.addLocalBox(barX, barZ, -20, 5, -1, 2, 1, 1, 0xf59e0b, { landmarkId: id })
    builder.addLocalBox(barX, barZ, -16, 5, -1, 2, 1, 1, 0xf43f5e, { landmarkId: id })
    builder.addLocalBox(barX, barZ, 12, 5, -1, 3, 3, 2, 0x1e293b, { landmarkId: id })
    builder.addLocalBox(barX, barZ, 18, 5, -1, 3, 2, 2, 0xfef3c7, { landmarkId: id })

    // Timber Edison-Bulb Pergola spanning over the entire café terrace (clear of all seats!)
    const pergolaXs = [37.0 + gx, 56.4 + gx]
    const pergolaZs = [-22.6, -16.8, -10.8, -7.2]
    for (const px of pergolaXs) {
      for (const pz of pergolaZs) {
        builder.addLocalBox(px, pz, 0, 0, 0, 2, 16, 2, 0x5c3a2e, { landmarkId: id })
      }
      const gxP = builder.toGrid(px)
      const gzStart = builder.toGrid(-22.6)
      const gzEnd = builder.toGrid(-7.2)
      builder.addBox(gxP, 16, gzStart, 2, 1, gzEnd - gzStart + 2, 0x7c4a21, { landmarkId: id })
    }
    const gxLeft = builder.toGrid(37.0 + gx)
    const gxRight = builder.toGrid(56.4 + gx)
    for (const pz of pergolaZs) {
      const gzP = builder.toGrid(pz)
      builder.addBox(gxLeft, 17, gzP, gxRight - gxLeft + 2, 1, 1, 0x92400e, { landmarkId: id })
      for (let bx = gxLeft + 8; bx <= gxRight - 8; bx += 12) {
        builder.addCell(bx, 16, gzP, 0xfef08a, { landmarkId: id, nightColor: 0xfde047 })
      }
    }

    // 4 Espresso Barstools (z = -20.4, seatY = 0.72)
    for (let i = 0; i < 4; i++) {
      const sx = 43.2 + gx + i * 2.2
      builder.addLocalBox(sx, -20.4, 0, 0, 0, 1, 2, 1, 0x334155, { landmarkId: id })
      builder.addLocalBox(sx, -20.4, -1, 2, -1, 3, 1, 3, 0xb45309, { landmarkId: id })
    }

    // 4 Striped Umbrella Café Tables + 16 Bistro Chairs
    const cafeTables = [
      { cx: 43.0 + gx, cz: -16.8, stripe: 0xf59e0b },
      { cx: 53.0 + gx, cz: -16.8, stripe: 0x10b981 },
      { cx: 43.0 + gx, cz: -10.8, stripe: 0xef4444 },
      { cx: 53.0 + gx, cz: -10.8, stripe: 0x0ea5e9 },
    ]
    for (const tbl of cafeTables) {
      builder.addLocalBox(tbl.cx, tbl.cz, 0, 0, 0, 1, 12, 1, 0x475569, { landmarkId: id })
      builder.addLocalCylinder(tbl.cx, tbl.cz, 0, 3, 0, 2.3, 1, 0xf8fafc, { landmarkId: id })
      builder.addLocal(tbl.cx, tbl.cz, 1, 4, 0, 0xfef3c7, { landmarkId: id })
      for (let dx = -5; dx <= 5; dx++) {
        for (let dz = -5; dz <= 5; dz++) {
          const dist = Math.hypot(dx, dz)
          if (dist > 5.2) continue
          const uy = dist < 2.1 ? 13 : dist < 3.9 ? 12 : 11
          const angleIdx = Math.floor(((Math.atan2(dz, dx) + Math.PI) / (Math.PI * 2)) * 8)
          builder.addLocal(
            tbl.cx,
            tbl.cz,
            dx,
            uy,
            dz,
            angleIdx % 2 === 0 ? tbl.stripe : 0xfef3c7,
            { landmarkId: id },
          )
        }
      }
      const chairs: Array<[number, number, number, number]> = [
        [tbl.cx, tbl.cz - 1.35, 0, -1],
        [tbl.cx, tbl.cz + 1.35, 0, 1],
        [tbl.cx + 1.35, tbl.cz, 1, 0],
        [tbl.cx - 1.35, tbl.cz, -1, 0],
      ]
      for (const [chX, chZ, backDx, backDz] of chairs) {
        builder.addLocalBox(chX, chZ, -1, 0, -1, 2, 2, 2, 0x78350f, { landmarkId: id })
        builder.addLocalBox(chX, chZ, -1, 2, -1, 2, 1, 2, 0xfef3c7, { landmarkId: id })
        builder.addLocalBox(
          chX,
          chZ,
          backDx > 0 ? 1 : backDx < 0 ? -1 : -1,
          2,
          backDz > 0 ? 1 : backDz < 0 ? -1 : -1,
          backDx === 0 ? 2 : 1,
          3,
          backDz === 0 ? 2 : 1,
          0x5c3a2e,
          { landmarkId: id },
        )
      }
    }

    // 2 Emerald Garden Sofa Booths
    for (const szCenter of [-16.8, -10.8]) {
      const sofaX = 37.8 + gx
      builder.addLocalBox(sofaX, szCenter, -4, 0, -6, 2, 6, 13, 0x5c3a2e, { landmarkId: id })
      builder.addLocalBox(sofaX, szCenter, -2, 0, -5, 4, 2, 11, 0x059669, { landmarkId: id })
      builder.addLocalBox(sofaX, szCenter, -2, 2, -5, 1, 3, 11, 0x10b981, { landmarkId: id })
      builder.addLocalBox(sofaX, szCenter, -3, 0, -6, 5, 3, 1, 0x78350f, { landmarkId: id })
      builder.addLocalBox(sofaX, szCenter, -3, 0, 6, 5, 3, 1, 0x78350f, { landmarkId: id })
    }
  }

  // -----------------------------------------------------------------------
  // 4. BOTANICAL ROSE CONSERVATORY & CHESS TERRACE (48 + gx, 0, 28)
  // -----------------------------------------------------------------------
  {
    const ox = 48 + gx // 86
    const oz = 28
    const id = 'garden-conservatory'

    const beds: Array<[number, number]> = [
      [41.2 + gx, 24.9],
      [41.2 + gx, 31.1],
      [54.8 + gx, 24.9],
      [54.8 + gx, 31.1],
    ]
    for (const [bx, bz] of beds) {
      builder.addLocalBox(bx, bz, -3, 0, -5, 6, 2, 10, 0xe2e8f0, { landmarkId: id, hollow: true })
      builder.addLocalBox(bx, bz, -2, 2, -4, 4, 2, 8, 0x15803d, { landmarkId: id })
      for (let fz = -3; fz <= 3; fz += 2) {
        builder.addLocal(bx, bz, -1, 4, fz, 0xf43f5e, { landmarkId: id })
        builder.addLocal(bx, bz, 1, 4, fz + 1, 0xa855f7, { landmarkId: id })
      }
    }

    // White Wrought-Iron Botanical Arches
    for (const az of [24.9, 28.0, 31.1]) {
      for (const px of [41.2 + gx, 54.8 + gx]) {
        builder.addLocalBox(px, az, 0, 2, 0, 1, 13, 1, 0xf8fafc, { landmarkId: id })
      }
      for (let lx = -28; lx <= 28; lx++) {
        const norm = lx / 28
        const ay = Math.round(15 + (1 - norm * norm) * 8)
        builder.addLocal(ox, az, lx, ay, 0, 0xf8fafc, { landmarkId: id })
        if (Math.abs(lx) % 5 === 0) {
          builder.addLocal(ox, az, lx, ay - 1, 0, 0x16a34a, { landmarkId: id })
        }
        if (Math.abs(lx) % 9 === 0) {
          builder.addLocal(ox, az, lx, ay + 1, 0, 0xfb7185, { landmarkId: id })
        }
      }
    }
    const gzStart = builder.toGrid(24.9)
    const gzEnd = builder.toGrid(31.1)
    builder.addBox(builder.toGrid(ox), 23, gzStart, 1, 1, gzEnd - gzStart + 1, 0xe2e8f0, {
      landmarkId: id,
    })
    builder.addLocalBox(ox, oz, 0, 20, 0, 1, 3, 1, 0x94a3b8, { landmarkId: id })
    builder.addLocalBox(ox, oz, 0, 19, 0, 2, 2, 2, 0xfef08a, {
      landmarkId: id,
      nightColor: 0xfde047,
    })

    // 2 Stone Chess & Tea Tables + 4 Stone Seats
    for (const tx of [44.8 + gx, 51.2 + gx]) {
      builder.addLocalBox(tx, 28.0, -1, 0, -1, 2, 3, 2, 0xcbd5e1, { landmarkId: id })
      for (let cx = -2; cx <= 1; cx++) {
        for (let cz = -2; cz <= 1; cz++) {
          const dark = ((cx + cz) & 1) === 0
          builder.addLocal(tx, 28.0, cx, 3, cz, dark ? 0x1e293b : 0xf8fafc, { landmarkId: id })
        }
      }
      builder.addLocal(tx, 28.0, -1, 4, -1, 0xf8fafc, { landmarkId: id })
      builder.addLocal(tx, 28.0, 0, 4, 0, 0x0f172a, { landmarkId: id })
    }
    for (const sx of [43.45 + gx, 46.15 + gx, 49.85 + gx, 52.55 + gx]) {
      builder.addLocalBox(sx, 28.0, -1, 0, -1, 2, 2, 2, 0xe2e8f0, { landmarkId: id })
      builder.addLocalBox(sx, 28.0, -1, 2, -1, 2, 1, 2, 0x34d399, { landmarkId: id })
    }
  }

  // -----------------------------------------------------------------------
  // 5. SAKURA CLIFF, CASCADING WATERFALL & KOI OVERLOOK (Island 4B)
  // -----------------------------------------------------------------------
  {
    const id = 'garden-sakura'
    const cx = 80.0 + gx
    const cz = -32.0
    // 2-Tier Sculpted Mossy Granite Cliff (hollow)
    builder.addLocalBox(cx, cz, -22, 0, -10, 44, 11, 20, 0x57534e, {
      landmarkId: id,
      hollow: true,
    })
    builder.addLocalBox(cx, cz, -14, 11, -8, 28, 9, 14, 0x6b7280, {
      landmarkId: id,
      hollow: true,
    })
    builder.addLocalBox(cx, cz, -14, 19, -8, 28, 1, 14, 0x16a34a, { landmarkId: id })

    // Blue-Cyan Waterfall Face at (72.2 + gx, -31.5)
    const wx = 73.2 + gx
    const wz = -30.5
    builder.addLocalBox(wx, wz, -3, 1, 4, 9, 21, 1, 0x06b6d4, {
      landmarkId: id,
      nightColor: 0x22d3ee,
    })
    builder.addLocalBox(wx, wz, -1, 1, 5, 5, 20, 1, 0x38bdf8, {
      landmarkId: id,
      nightColor: 0x7dd3fc,
    })
    builder.addLocalBox(wx, wz, -5, 0, 5, 12, 2, 5, 0xe0f2fe, {
      landmarkId: id,
      hollow: true,
      nightColor: 0xbae6fd,
    })

    // 8 Blooming Sakura Cherry Trees across Island 4B
    const sakuraCoords: Array<[number, number]> = [
      [74.5 + gx, -24.5],
      [82.5 + gx, -24.0],
      [88.5 + gx, -21.5],
      [88.5 + gx, -11.0],
      [86.5 + gx, -4.0],
      [75.5 + gx, -4.5],
      [72.5 + gx, 1.5],
      [87.5 + gx, 5.5],
    ]
    for (const [tx, tz] of sakuraCoords) {
      builder.addMicroTree(tx, tz, 'sakura')
    }

    // 4 Stone Tōrō Lanterns along Koi Channel east bank (x = 69.4 + gx)
    for (const lz of [-20.5, -14.0, -5.0, 4.0]) {
      const lx = 69.4 + gx
      builder.addLocalBox(lx, lz, -1, 0, -1, 3, 2, 3, 0x64748b, { landmarkId: id })
      builder.addLocalBox(lx, lz, 0, 2, 0, 1, 4, 1, 0x94a3b8, { landmarkId: id })
      builder.addLocalBox(lx, lz, -1, 6, -1, 3, 2, 3, 0xfef08a, {
        landmarkId: id,
        nightColor: 0xfde047,
      })
      builder.addLocalBox(lx, lz, -2, 8, -2, 5, 1, 5, 0x475569, { landmarkId: id })
      builder.addLocalBox(lx, lz, -1, 9, -1, 3, 1, 3, 0x64748b, { landmarkId: id })
    }

    // 4 Waterside Cedar Benches matching GARDEN_SEATS Section B
    for (const bz of [-16.2, -7.8]) {
      const bx = 70.4 + gx
      builder.addLocalBox(bx, bz, -1, 0, -5, 2, 2, 2, 0x5c3a2e, { landmarkId: id })
      builder.addLocalBox(bx, bz, -1, 0, 3, 2, 2, 2, 0x5c3a2e, { landmarkId: id })
      builder.addLocalBox(bx, bz, -1, 2, -6, 3, 1, 12, 0x9a5b32, { landmarkId: id })
    }
    {
      const bx = 78.0 + gx
      const bz = -21.5
      builder.addLocalBox(bx, bz, -6, 0, -1, 12, 2, 3, 0x5c3a2e, { landmarkId: id, hollow: true })
      builder.addLocalBox(bx, bz, -6, 2, -1, 12, 1, 3, 0x9a5b32, { landmarkId: id })
      builder.addLocalBox(bx, bz, -6, 3, -2, 12, 2, 1, 0x78350f, { landmarkId: id })
    }
    {
      const bx = 84.5 + gx
      const bz = -14.0
      builder.addLocalBox(bx, bz, -1, 0, -6, 3, 2, 12, 0x5c3a2e, { landmarkId: id, hollow: true })
      builder.addLocalBox(bx, bz, -1, 2, -6, 3, 1, 12, 0x9a5b32, { landmarkId: id })
      builder.addLocalBox(bx, bz, 2, 3, -6, 1, 2, 12, 0x78350f, { landmarkId: id })
    }
  }

  // -----------------------------------------------------------------------
  // 6. SUNKEN FIRESIDE OPEN-MIC STAGE (78 + gx, 0, 20)
  // -----------------------------------------------------------------------
  {
    const fx = 78 + gx // 116
    const fz = 20
    const id = 'garden-fireside'

    // Stone Firepit Ring
    builder.addLocalCylinder(fx, fz, 0, 0, 0, 4.5, 3, 0x64748b, { landmarkId: id, hollow: true })
    builder.addLocalCylinder(fx, fz, 0, 0, 0, 3.4, 1, 0x7c2d12, {
      landmarkId: id,
      nightColor: 0xf97316,
    })
    builder.addLocalBox(fx, fz, -2, 1, 0, 5, 1, 1, 0x5c3a2e, { landmarkId: id })
    builder.addLocalBox(fx, fz, 0, 1, -2, 1, 1, 5, 0x451a03, { landmarkId: id })

    // 6 Curved Cedar Amphitheater Benches around radius 4.1
    const fireAngles = [-2.35, -1.75, -1.15, -0.55, 0.05, 0.65]
    for (const a of fireAngles) {
      const sx = fx + Math.cos(a) * 4.1
      const sz = fz + Math.sin(a) * 4.1
      builder.addLocalBox(sx, sz, -2, 0, -2, 4, 2, 4, 0x78350f, { landmarkId: id, hollow: true })
      builder.addLocalBox(sx, sz, -2, 2, -2, 4, 1, 4, 0xb45309, { landmarkId: id })
    }

    // Acoustic Timber Open-Mic Stage at (78 + gx, 0, 27)
    const stX = 78 + gx
    const stZ = 27.2
    builder.addLocalBox(stX, stZ, -16, 0, -7, 32, 3, 14, 0xb45309, {
      landmarkId: id,
      hollow: true,
    })
    builder.addLocalBox(stX, stZ, -6, 0, -9, 12, 1, 2, 0x92400e, { landmarkId: id })
    builder.addLocalBox(stX, stZ, -15, 3, 6, 30, 11, 1, 0x5c3a2e, { landmarkId: id })
    for (let lx = -12; lx <= 12; lx += 4) {
      builder.addLocal(stX, stZ, lx, 13, 5, 0xfef08a, { landmarkId: id, nightColor: 0xfde047 })
    }
    for (const spX of [-13, 10]) {
      builder.addLocalBox(stX, stZ, spX, 3, -3, 3, 6, 3, 0x0f172a, { landmarkId: id, hollow: true })
      builder.addLocal(stX, stZ, spX + 1, 7, -4, 0xf59e0b, { landmarkId: id })
      builder.addLocal(stX, stZ, spX + 1, 5, -4, 0xf59e0b, { landmarkId: id })
    }
    builder.addLocalBox(stX, stZ, 0, 3, -4, 1, 6, 1, 0xcbd5e1, { landmarkId: id })
    builder.addLocal(stX, stZ, 0, 9, -4, 0x0f172a, { landmarkId: id })
  }
}

// =========================================================================
// PUBLIC EXPORT 1: SCULPT ALL SOUTH-EAST DIORAMAS
// =========================================================================
export function sculptSouthEastDioramas(builder: MicroVoxelBuilder): void {
  sculptSgePalace(builder)
  sculptAcademicCitadel(builder)
  sculptNiroVillage(builder)
  sculptCoastalLighthouse(builder)
  sculptFenTecDistrict(builder)
  sculptGcmAndRadAssist(builder)
  sculptHarborCraneAndContainers(builder)
  sculptHangoutGarden(builder)
}

// =========================================================================
// HELPER: 3D CYAN VOXEL DICOM BRAIN HOLOGRAM FOR RADASSIST MRI WING
// =========================================================================
function createDicomBrainHologram(landmarkId: string): {
  root: THREE.Group
  scanRing: THREE.Mesh
  clickable: THREE.Object3D[]
} {
  const root = new THREE.Group()
  const clickable: THREE.Object3D[] = []

  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.72,
  })
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.88,
  })

  const voxGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24)
  const offsets: Array<[number, number, number, boolean]> = [
    [-0.3, 0.1, -0.35, false],
    [-0.3, 0.1, 0.0, true],
    [-0.3, 0.1, 0.35, false],
    [-0.55, 0.0, -0.15, false],
    [-0.55, 0.0, 0.2, false],
    [-0.25, 0.36, -0.15, true],
    [-0.25, 0.36, 0.18, false],
    [-0.28, -0.18, 0.1, false],
    [0.3, 0.1, -0.35, false],
    [0.3, 0.1, 0.0, true],
    [0.3, 0.1, 0.35, false],
    [0.55, 0.0, -0.15, false],
    [0.55, 0.0, 0.2, false],
    [0.25, 0.36, -0.15, false],
    [0.25, 0.36, 0.18, true],
    [0.28, -0.18, 0.1, false],
    [0.0, -0.38, -0.12, true],
  ]

  for (const [x, y, z, bright] of offsets) {
    const m = new THREE.Mesh(voxGeo, bright ? coreMat : holoMat)
    m.position.set(x, y, z)
    m.userData.landmarkId = landmarkId
    root.add(m)
    clickable.push(m)
  }

  const scanRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.04, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
    }),
  )
  scanRing.rotation.x = Math.PI / 2
  scanRing.userData.landmarkId = landmarkId
  root.add(scanRing)
  clickable.push(scanRing)

  return { root, scanRing, clickable }
}

// =========================================================================
// PUBLIC EXPORT 2: BUILD & ANIMATE ALL SOUTH-EAST ASSEMBLIES
// =========================================================================
export function buildSouthEastAnimatedAssemblies(scene: THREE.Scene): {
  clickableMeshes: THREE.Object3D[]
  disposableTextures: THREE.Texture[]
  fireLight: THREE.PointLight
  update: (t: number, dt: number, nightFactor: number) => void
} {
  const clickableMeshes: THREE.Object3D[] = []
  const disposableTextures: THREE.Texture[] = []
  const gx = GARDEN_SHIFT_X
  const niroWestGroup = new THREE.Group()
  niroWestGroup.position.set(WEST_SHIFT_X, 0, SOUTH_SHIFT_Z)
  const medicalEastGroup = new THREE.Group()
  medicalEastGroup.position.set(0, 0, SOUTH_SHIFT_Z)
  const gardenGroup = new THREE.Group()
  gardenGroup.position.set(GARDEN_EXTRA_X, 0, 0)
  scene.add(niroWestGroup, medicalEastGroup, gardenGroup)

  const marqueeCabinetMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.36,
    metalness: 0.52,
  })

  const makeLedBillboard = (
    title: string,
    subtitle: string,
    accent: string,
    bgHex: string,
    w: number,
    h: number,
    emissiveHex: number,
    emissiveIntensity: number,
    landmarkId: string,
    pos: [number, number, number],
    rotY = 0,
  ): THREE.Group => {
    const tex = createLedSignTexture(title, subtitle, accent, bgHex)
    disposableTextures.push(tex)

    const group = new THREE.Group()
    group.position.set(pos[0], pos[1], pos[2])
    group.rotation.y = rotY

    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.16),
      marqueeCabinetMat,
    )
    cabinet.userData.landmarkId = landmarkId

    const planeGeo = new THREE.PlaneGeometry(w, h)
    const signMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: emissiveHex,
      emissiveMap: tex,
      emissiveIntensity,
      side: THREE.FrontSide,
    })

    const frontPlane = new THREE.Mesh(planeGeo, signMat)
    frontPlane.position.z = 0.09
    frontPlane.userData.landmarkId = landmarkId

    const rearPlane = new THREE.Mesh(planeGeo, signMat)
    rearPlane.position.z = -0.09
    rearPlane.rotation.y = Math.PI
    rearPlane.userData.landmarkId = landmarkId

    group.add(cabinet, frontPlane, rearPlane)
    const [sx, sz] = getOrigClusterShift(pos[0], pos[2])
    const targetParent =
      sx > 5 ? gardenGroup : sx < -5 && sz > 5 ? niroWestGroup : medicalEastGroup
    targetParent.add(group)
    clickableMeshes.push(cabinet, frontPlane, rearPlane)
    return group
  }

  // -----------------------------------------------------------------------
  // 1. NIRO VILLAGE — Highway Portal + All 5 Individual Building Signs,
  //    Giant 3D Open Golden Book, Rotating Cyan Science Atom & Fountain
  // -----------------------------------------------------------------------
  makeLedBillboard(
    'NIRO VILLAGE · SCHOOLS · LIBRARY · EVENTS',
    'MULTI-TENANT CNAME OS · 96MS P50',
    '#3B82F6',
    '#07101D',
    8.2,
    1.7,
    0x3b82f6,
    0.55,
    'bldg-niro',
    [-94, 7.6, 68.4],
    0,
  )

  // Individual 360° Two-Faced Signs on ALL 5 Niro Village Buildings
  makeLedBillboard(
    'NIRO PRIMARY SCHOOL · K-12',
    'CLASSROOMS · PLAYGROUND · K12.NIRO',
    '#F59E0B',
    '#1A1007',
    5.2,
    1.05,
    0xf59e0b,
    0.52,
    'bldg-niro',
    [-122, 4.15, 71.0],
    0,
  )
  makeLedBillboard(
    'NIRO STEM HIGH SCHOOL · LABS',
    'ROBOTICS · OBSERVATORY · LYCEE.NIRO',
    '#0EA5E9',
    '#061826',
    5.2,
    1.05,
    0x0ea5e9,
    0.55,
    'bldg-niro',
    [-122, 5.25, 88.4],
    0,
  )
  makeLedBillboard(
    'NIRO UNIVERSITY · CLOCKTOWER HALL',
    'LECTURE HALLS · CAMPUS · UNIV.NIRO',
    '#FBBF24',
    '#1C0D0C',
    5.6,
    1.05,
    0xfbbf24,
    0.52,
    'bldg-niro',
    [-94, 4.9, 89.2],
    0,
  )
  makeLedBillboard(
    'NIRO PUBLIC LIBRARY · BOOKS & ISBN',
    '2-STORY READING HALL · LIBRARY.NIRO',
    '#14B8A6',
    '#061B1A',
    5.8,
    1.05,
    0x14b8a6,
    0.54,
    'bldg-niro',
    [-71, 4.75, 86.2],
    0,
  )
  makeLedBillboard(
    'NIRO EVENTS & TICKET ARENA',
    'KEYNOTE STAGE · QR CHECK-IN · EVENTS.NIRO',
    '#22D3EE',
    '#0D1029',
    5.6,
    1.05,
    0x22d3ee,
    0.56,
    'bldg-niro',
    [-94, 4.95, 75.3],
    0,
  )

  // Giant 3D Open Golden Book Monument rotating gently atop Niro Library north pediment
  const openBookRoot = new THREE.Group()
  openBookRoot.position.set(-71, 5.8, 86.5)
  const bookGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.72,
    roughness: 0.24,
  })
  const bookPageMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef08a,
    emissiveIntensity: 0.28,
    roughness: 0.45,
  })
  const bookRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xbe123c,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  })
  const bookSpine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 1.48), bookGoldMat)
  bookSpine.userData.landmarkId = 'bldg-niro'
  openBookRoot.add(bookSpine)
  clickableMeshes.push(bookSpine)

  for (const side of [-1, 1]) {
    const coverWing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 1.52), bookGoldMat)
    coverWing.position.set(side * 0.62, 0.18, 0)
    coverWing.rotation.z = side * 0.34
    coverWing.userData.landmarkId = 'bldg-niro'
    openBookRoot.add(coverWing)
    clickableMeshes.push(coverWing)

    const pageLower = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 1.38), bookPageMat)
    pageLower.position.set(side * 0.56, 0.28, 0)
    pageLower.rotation.z = side * 0.3
    pageLower.userData.landmarkId = 'bldg-niro'
    openBookRoot.add(pageLower)
    clickableMeshes.push(pageLower)

    const pageUpper = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 1.3), bookPageMat)
    pageUpper.position.set(side * 0.48, 0.42, 0)
    pageUpper.rotation.z = side * 0.44
    pageUpper.userData.landmarkId = 'bldg-niro'
    openBookRoot.add(pageUpper)
    clickableMeshes.push(pageUpper)
  }
  const bookRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 1.72), bookRibbonMat)
  bookRibbon.position.set(0, 0.22, 0.12)
  bookRibbon.userData.landmarkId = 'bldg-niro'
  openBookRoot.add(bookRibbon)
  clickableMeshes.push(bookRibbon)

  const bookHalo = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.045, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72 }),
  )
  bookHalo.rotation.x = Math.PI / 2
  bookHalo.position.y = -0.32
  bookHalo.userData.landmarkId = 'bldg-niro'
  openBookRoot.add(bookHalo)
  clickableMeshes.push(bookHalo)
  niroWestGroup.add(openBookRoot)

  // Rotating 3D Cyan Science Atom Rings (3 tilted TorusGeometry rings + glowing core) above STEM High School Observatory
  const stemAtomRoot = new THREE.Group()
  stemAtomRoot.position.set(-122, 7.1, 93.0)
  const atomCoreMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  })
  const atomCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), atomCoreMat)
  atomCore.userData.landmarkId = 'bldg-niro'
  stemAtomRoot.add(atomCore)
  clickableMeshes.push(atomCore)

  const atomRingPivots: THREE.Group[] = []
  const atomRingSpecs: Array<{ rx: number; ry: number; rz: number; color: number }> = [
    { rx: Math.PI * 0.36, ry: 0, rz: 0, color: 0x22d3ee },
    { rx: Math.PI * 0.36, ry: (Math.PI * 2) / 3, rz: 0.35, color: 0x38bdf8 },
    { rx: Math.PI * 0.36, ry: (Math.PI * 4) / 3, rz: -0.35, color: 0x67e8f9 },
  ]
  const atomElectronGeo = new THREE.SphereGeometry(0.11, 10, 10)
  const atomElectronMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  for (const spec of atomRingSpecs) {
    const tiltGroup = new THREE.Group()
    tiltGroup.rotation.set(spec.rx, spec.ry, spec.rz)
    const spinGroup = new THREE.Group()
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.055, 10, 32),
      new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.9 }),
    )
    ring.userData.landmarkId = 'bldg-niro'
    const electron = new THREE.Mesh(atomElectronGeo, atomElectronMat)
    electron.position.set(1.18, 0, 0)
    electron.userData.landmarkId = 'bldg-niro'
    spinGroup.add(ring, electron)
    tiltGroup.add(spinGroup)
    stemAtomRoot.add(tiltGroup)
    clickableMeshes.push(ring, electron)
    atomRingPivots.push(spinGroup)
  }
  niroWestGroup.add(stemAtomRoot)

  const niroFountainDrops: Array<{ mesh: THREE.Mesh; angle: number; speed: number; phase: number }> =
    []
  const niroDropGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13)
  const niroDropMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  for (let i = 0; i < 18; i++) {
    const dm = new THREE.Mesh(niroDropGeo, niroDropMat)
    niroWestGroup.add(dm)
    niroFountainDrops.push({
      mesh: dm,
      angle: (i / 18) * Math.PI * 2,
      speed: 0.72 + (i % 3) * 0.14,
      phase: (i * 0.21) % 1,
    })
  }

  // -----------------------------------------------------------------------
  // 2. SGE PALACE — Rotating Golden Scales of Justice (-120, 4.6, 52)
  // -----------------------------------------------------------------------
  const scalesRoot = new THREE.Group()
  scalesRoot.position.set(-120, 4.6, 52)
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    metalness: 0.78,
    roughness: 0.22,
  })
  const scalePole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 2.2, 10), goldMat)
  scalePole.position.set(0, -0.9, 0)
  scalePole.userData.landmarkId = 'bldg-sge'
  scalesRoot.add(scalePole)
  clickableMeshes.push(scalePole)

  const scalesBeam = new THREE.Group()
  const beamBar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.14), goldMat)
  beamBar.userData.landmarkId = 'bldg-sge'
  scalesBeam.add(beamBar)
  clickableMeshes.push(beamBar)

  for (const side of [-1.1, 1.1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), goldMat)
    rod.position.set(side, -0.45, 0)
    rod.userData.landmarkId = 'bldg-sge'
    scalesBeam.add(rod)

    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.18, 12), goldMat)
    pan.position.set(side, -0.88, 0)
    pan.userData.landmarkId = 'bldg-sge'
    scalesBeam.add(pan)
    clickableMeshes.push(pan)
  }
  scalesRoot.add(scalesBeam)
  niroWestGroup.add(scalesRoot)

  // -----------------------------------------------------------------------
  // 3. ACADEMIC #1 CITADEL — Clickable Golden LED Plaque (-66, 2.2, 62.7)
  // -----------------------------------------------------------------------
  makeLedBillboard(
    'ACADEMIC #1 · USTHB QUANTUM PHD',
    'RANKED #1 / 3,000+ · ESI-SBA',
    '#F59E0B',
    '#1B122A',
    5.4,
    1.15,
    0xf59e0b,
    0.48,
    'district-education',
    [-66, 2.2, 62.7],
    0,
  )

  // -----------------------------------------------------------------------
  // 4. COASTAL LIGHTHOUSE — Rotating Golden Spotlight Cone (-88, 12.2, 109)
  // -----------------------------------------------------------------------
  const lighthouseBeacon = new THREE.Group()
  lighthouseBeacon.position.set(-88, 12.2, 109)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.8, 16, 16, 1, true), beamMat)
    cone.rotation.z = dir * (Math.PI / 2)
    cone.position.x = dir * 8.2
    lighthouseBeacon.add(cone)
  }
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
  )
  lighthouseBeacon.add(lanternBulb)
  niroWestGroup.add(lighthouseBeacon)

  // -----------------------------------------------------------------------
  // 5. FENTEC IOT — Oscillating MQTT Telemetry Dish + Clickable LED Sign
  // -----------------------------------------------------------------------
  const mqttDish = new THREE.Group()
  mqttDish.position.set(-11.4, 8.35, 82.9)
  const dishCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 0.45, 14, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.55,
      roughness: 0.28,
      side: THREE.DoubleSide,
    }),
  )
  dishCone.rotation.x = Math.PI * 0.36
  dishCone.userData.landmarkId = 'bldg-fentec'
  const dishTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  )
  dishTip.position.set(0, 0.3, 0.48)
  mqttDish.add(dishCone, dishTip)
  medicalEastGroup.add(mqttDish)
  clickableMeshes.push(dishCone)

  // Giant Rotating 3D Glowing Cyan/Emerald Electric Scooter & Golden Lightning Bolt Monument
  // atop the FenTec blue solar canopy at [-24.5, 5.35, 74.5]
  const scooterMonument = new THREE.Group()
  scooterMonument.position.set(-24.5, 5.35, 74.5)
  const scooterCyanMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.62,
    metalness: 0.45,
    roughness: 0.25,
  })
  const scooterEmeraldMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.78,
    metalness: 0.35,
    roughness: 0.25,
  })
  const scooterDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.45,
  })
  const scooterBoltMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.88,
    metalness: 0.5,
    roughness: 0.2,
  })

  const scooterBaseRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.055, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.82 }),
  )
  scooterBaseRing.rotation.x = Math.PI / 2
  scooterBaseRing.position.y = -0.68
  scooterBaseRing.userData.landmarkId = 'bldg-fentec'
  scooterMonument.add(scooterBaseRing)
  clickableMeshes.push(scooterBaseRing)

  const scooterDeck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.46), scooterDarkMat)
  scooterDeck.position.set(0, -0.34, 0)
  scooterDeck.userData.landmarkId = 'bldg-fentec'
  const scooterDeckGlow = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 0.5), scooterEmeraldMat)
  scooterDeckGlow.position.set(0, -0.4, 0)
  scooterDeckGlow.userData.landmarkId = 'bldg-fentec'
  scooterMonument.add(scooterDeck, scooterDeckGlow)
  clickableMeshes.push(scooterDeck, scooterDeckGlow)

  const scooterWheelGeo = new THREE.TorusGeometry(0.3, 0.1, 10, 20)
  const scooterHubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12)
  for (const wx of [-0.96, 0.96]) {
    const wheel = new THREE.Mesh(scooterWheelGeo, scooterDarkMat)
    wheel.position.set(wx, -0.36, 0)
    wheel.userData.landmarkId = 'bldg-fentec'
    const hub = new THREE.Mesh(scooterHubGeo, scooterCyanMat)
    hub.rotation.x = Math.PI / 2
    hub.position.set(wx, -0.36, 0)
    hub.userData.landmarkId = 'bldg-fentec'
    scooterMonument.add(wheel, hub)
    clickableMeshes.push(wheel, hub)
  }

  const scooterStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.08, 1.52, 10),
    scooterCyanMat,
  )
  scooterStem.position.set(0.76, 0.36, 0)
  scooterStem.rotation.z = 0.22
  scooterStem.userData.landmarkId = 'bldg-fentec'
  const scooterBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.96, 8),
    scooterEmeraldMat,
  )
  scooterBar.rotation.x = Math.PI / 2
  scooterBar.position.set(0.58, 1.06, 0)
  scooterBar.userData.landmarkId = 'bldg-fentec'
  const scooterHeadlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.12, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  )
  scooterHeadlight.position.set(0.7, 1.02, 0)
  scooterHeadlight.userData.landmarkId = 'bldg-fentec'
  scooterMonument.add(scooterStem, scooterBar, scooterHeadlight)
  clickableMeshes.push(scooterStem, scooterBar, scooterHeadlight)

  // Sculpted 3D Golden Lightning Bolt rising above the electric scooter
  const boltShape = new THREE.Shape()
  boltShape.moveTo(0.12, 0.72)
  boltShape.lineTo(-0.34, 0.04)
  boltShape.lineTo(-0.02, 0.04)
  boltShape.lineTo(-0.22, -0.68)
  boltShape.lineTo(0.36, 0.12)
  boltShape.lineTo(0.04, 0.12)
  boltShape.closePath()
  const boltGeo = new THREE.ExtrudeGeometry(boltShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  })
  boltGeo.center()
  const lightningBolt = new THREE.Mesh(boltGeo, scooterBoltMat)
  lightningBolt.position.set(-0.22, 0.62, 0)
  lightningBolt.userData.landmarkId = 'bldg-fentec'
  scooterMonument.add(lightningBolt)
  clickableMeshes.push(lightningBolt)
  medicalEastGroup.add(scooterMonument)

  makeLedBillboard(
    'FENTEC · E-SCOOTER & FENPAY HUB',
    'SOLAR DOCKING · BATTERY SWAP · MQTT IOT',
    '#0EA5E9',
    '#061A26',
    5.6,
    1.25,
    0x0ea5e9,
    0.58,
    'bldg-fentec',
    [-13.0, 4.15, 68.5],
    0,
  )

  // -----------------------------------------------------------------------
  // 6. GCM HOSPITAL & RADASSIST MRI — Giant 3D Red-and-White Medical Cross (+),
  //    3D DICOM Brain Hologram + Dual 360° Two-Faced LED Signs
  // -----------------------------------------------------------------------
  const medicalCrossRoot = new THREE.Group()
  medicalCrossRoot.position.set(9.8, 11.4, 79.5)
  const crossWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.25,
  })
  const crossRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.78,
    roughness: 0.25,
    metalness: 0.2,
  })
  const crossWhiteV = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.52, 0.42), crossWhiteMat)
  const crossWhiteH = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.96, 0.42), crossWhiteMat)
  const crossRedV = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.22, 0.54), crossRedMat)
  const crossRedH = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.68, 0.54), crossRedMat)
  const crossHalo = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.055, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.78 }),
  )
  crossHalo.rotation.x = Math.PI / 2
  crossHalo.position.y = -1.28
  for (const part of [crossWhiteV, crossWhiteH, crossRedV, crossRedH, crossHalo]) {
    part.userData.landmarkId = 'bldg-gcm'
    medicalCrossRoot.add(part)
    clickableMeshes.push(part)
  }
  medicalEastGroup.add(medicalCrossRoot)

  const { root: dicomBrain, scanRing: dicomScanRing, clickable: brainClickables } =
    createDicomBrainHologram('bldg-radassist')
  dicomBrain.position.set(19, 5.2, 78)
  medicalEastGroup.add(dicomBrain)
  clickableMeshes.push(...brainClickables)

  const ambRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff2222,
    emissiveIntensity: 1.4,
  })
  const ambBlueMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.4,
  })
  const ambRedLight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.26), ambRedMat)
  ambRedLight.position.set(7.2, 1.86, 69.5)
  medicalEastGroup.add(ambRedLight)
  const ambBlueLight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.26), ambBlueMat)
  ambBlueLight.position.set(8.0, 1.86, 69.5)
  medicalEastGroup.add(ambBlueLight)

  makeLedBillboard(
    'GCM CLINIC · HOSPITAL & 24/7 ER',
    'LIVE AMBULANCE ER · PATIENT EHR · 174MS',
    '#14B8A6',
    '#051B1A',
    6.4,
    1.35,
    0x14b8a6,
    0.54,
    'bldg-gcm',
    [9.8, 4.65, 69.0],
    0,
  )

  makeLedBillboard(
    'RADASSIST · AI MRI & RADIOLOGY',
    'WALK-IN MRI BORE · MEDGEMMA-27B DICOM',
    '#06B6D4',
    '#041824',
    5.4,
    1.15,
    0x06b6d4,
    0.56,
    'bldg-radassist',
    [19.0, 4.45, 72.2],
    0,
  )

  // -----------------------------------------------------------------------
  // 7. HANGOUT GARDEN (x ∈ [72, 130]) — KOI CHANNEL, WATERFALL, PETALS,
  //    FOUNTAIN, STEAM, CAMPFIRE + FIRE LIGHT, TORII & CAFETERIA SIGNS
  // -----------------------------------------------------------------------
  const koiWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.34,
    transparent: true,
    opacity: 0.78,
    roughness: 0.16,
    metalness: 0.2,
  })
  const koiChannelMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 68), koiWaterMat)
  koiChannelMesh.rotation.x = -Math.PI / 2
  koiChannelMesh.position.set(65 + gx, 0.04, -1)
  gardenGroup.add(koiChannelMesh)

  // Floating Lily Pads & Lotus Blossoms
  const lilyPads: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = []
  const padGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.04, 10)
  const padMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 })
  const lotusGeo = new THREE.BoxGeometry(0.18, 0.14, 0.18)
  const lilyCoords: Array<[number, number, boolean]> = [
    [63.2 + gx, -26, true],
    [66.4 + gx, -22, false],
    [63.8 + gx, -18, true],
    [66.6 + gx, -6, true],
    [63.5 + gx, -2, false],
    [65.8 + gx, 3, true],
    [63.2 + gx, 8, false],
    [66.5 + gx, 13, true],
    [63.8 + gx, 25, true],
    [66.1 + gx, 29, false],
  ]
  for (let i = 0; i < lilyCoords.length; i++) {
    const [lx, lz, hasLotus] = lilyCoords[i]
    const g = new THREE.Group()
    g.position.set(lx, 0.07, lz)
    g.add(new THREE.Mesh(padGeo, padMat))
    if (hasLotus) {
      const lotus = new THREE.Mesh(
        lotusGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf472b6 : 0xfdf2f8 }),
      )
      lotus.position.y = 0.09
      g.add(lotus)
    }
    gardenGroup.add(g)
    lilyPads.push({ mesh: g, baseY: 0.07, phase: i * 0.9 })
  }

  // 8 Swimming Animated Koi Fish
  const koiFish: Array<{
    group: THREE.Group
    tail: THREE.Mesh
    cx: number
    cz: number
    rx: number
    rz: number
    speed: number
    phase: number
  }> = []
  const koiColors = [0xf97316, 0xfef08a, 0xef4444, 0xf8fafc, 0xfb923c, 0xfacc15, 0xf43f5e, 0xfde047]
  const koiBodyGeo = new THREE.BoxGeometry(0.24, 0.14, 0.54)
  const koiTailGeo = new THREE.BoxGeometry(0.12, 0.12, 0.24)
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group()
    const col = koiColors[i % koiColors.length]
    const body = new THREE.Mesh(
      koiBodyGeo,
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }),
    )
    const spot = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.05, 0.18),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffffff : 0xef4444 }),
    )
    spot.position.set(0, 0.06, 0.05)
    const tail = new THREE.Mesh(koiTailGeo, new THREE.MeshStandardMaterial({ color: col }))
    tail.position.set(0, 0, -0.36)
    g.add(body, spot, tail)
    gardenGroup.add(g)

    const cz = -24 + i * 7.2
    koiFish.push({
      group: g,
      tail,
      cx: 65 + gx + (i % 2 === 0 ? -0.4 : 0.4),
      cz,
      rx: 1.55 + (i % 3) * 0.25,
      rz: 4.2 + (i % 2) * 1.4,
      speed: (0.42 + (i % 4) * 0.09) * (i % 2 === 0 ? 1 : -1),
      phase: i * 1.15,
    })
  }

  // 20 Animated Waterfall Droplets at Sakura Cliff (72.2 + gx, -31.5)
  const waterfallDrops: Array<{
    mesh: THREE.Mesh
    offsetX: number
    speed: number
    phase: number
  }> = []
  const wfDropGeo = new THREE.BoxGeometry(0.2, 0.28, 0.2)
  const wfDropMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.82,
  })
  for (let i = 0; i < 20; i++) {
    const dm = new THREE.Mesh(wfDropGeo, wfDropMat)
    gardenGroup.add(dm)
    waterfallDrops.push({
      mesh: dm,
      offsetX: -0.9 + (i % 10) * 0.22,
      speed: 0.65 + (i % 4) * 0.14,
      phase: (i * 0.17) % 1,
    })
  }

  // 48 Drifting Pink Sakura Petals
  const sakuraPetals: Array<{
    mesh: THREE.Mesh
    baseX: number
    baseZ: number
    speed: number
    phase: number
  }> = []
  const petalGeo = new THREE.BoxGeometry(0.16, 0.03, 0.12)
  const petalMats = [0xf472b6, 0xf9a8d4, 0xfbcfe8, 0xfdf2f8].map(
    (c) => new THREE.MeshBasicMaterial({ color: c }),
  )
  for (let i = 0; i < 48; i++) {
    const pMesh = new THREE.Mesh(petalGeo, petalMats[i % petalMats.length])
    const angle = (i * 2.39996) % (Math.PI * 2)
    const dist = 2.0 + (i % 9) * 1.15
    gardenGroup.add(pMesh)
    sakuraPetals.push({
      mesh: pMesh,
      baseX: 80 + gx + Math.cos(angle) * dist,
      baseZ: -12 + Math.sin(angle) * dist,
      speed: 0.22 + (i % 5) * 0.05,
      phase: (i * 0.13) % 1,
    })
  }

  // 24 Marble Fountain Droplets at (48 + gx, 0, 8)
  const fountainDrops: Array<{ mesh: THREE.Mesh; angle: number; speed: number; phase: number }> = []
  const fDropGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14)
  const fDropMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  for (let i = 0; i < 24; i++) {
    const dm = new THREE.Mesh(fDropGeo, fDropMat)
    gardenGroup.add(dm)
    fountainDrops.push({
      mesh: dm,
      angle: (i / 24) * Math.PI * 2,
      speed: 0.75 + (i % 4) * 0.12,
      phase: (i * 0.19) % 1,
    })
  }

  // 9 Rising Espresso Steam Puffs
  const espressoSteam: Array<{ mesh: THREE.Mesh; offsetX: number; phase: number }> = []
  const steamGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22)
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.55,
  })
  for (let i = 0; i < 9; i++) {
    const sm = new THREE.Mesh(steamGeo, steamMat)
    gardenGroup.add(sm)
    espressoSteam.push({
      mesh: sm,
      offsetX: -0.65 + (i % 3) * 0.65,
      phase: (i * 0.31) % 1,
    })
  }

  // 4 Flickering Campfire Flames + 14 Rising Embers + Warm fireLight at (78 + gx, 2.2, 20)
  const campfireFlames: THREE.Mesh[] = []
  const flameColors = [0xf97316, 0xfbbf24, 0xef4444, 0xfde047]
  for (let i = 0; i < 4; i++) {
    const fm = new THREE.Mesh(
      new THREE.BoxGeometry(0.42 - i * 0.06, 0.78 - i * 0.08, 0.42 - i * 0.06),
      new THREE.MeshBasicMaterial({ color: flameColors[i] }),
    )
    fm.position.set(78 + gx + Math.cos(i * 1.5) * 0.22, 0.62, 20 + Math.sin(i * 1.5) * 0.22)
    gardenGroup.add(fm)
    campfireFlames.push(fm)
  }

  const fireEmbers: Array<{ mesh: THREE.Mesh; phase: number; angle: number }> = []
  const emberGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11)
  const emberMats = [
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
    new THREE.MeshBasicMaterial({ color: 0xf97316 }),
  ]
  for (let i = 0; i < 14; i++) {
    const em = new THREE.Mesh(emberGeo, emberMats[i % 2])
    gardenGroup.add(em)
    fireEmbers.push({ mesh: em, phase: (i * 0.17) % 1, angle: i * 1.3 })
  }

  const fireLight = new THREE.PointLight(0xff7b29, 2.2, 18, 1.5)
  fireLight.position.set(78 + gx, 2.2, 20)
  gardenGroup.add(fireLight)

  // Clickable Torii Voice Sanctuary Sign at (71.5, 5.4, 6)
  makeLedBillboard(
    'HANGOUT GARDEN · VOICE & CAFETERIA SANCTUARY',
    'CROSS GATE TO ACTIVATE MIC & LISTEN LIVE',
    '#34D399',
    '#051814',
    8.2,
    1.85,
    0x10b981,
    0.58,
    'garden-cafeteria',
    [71.5, 5.4, 6],
    -Math.PI / 2,
  )

  // Clickable Cafeteria Menu Sign at (48 + gx, 4.1, -23.4)
  makeLedBillboard(
    'GARDEN CAFETERIA & ESPRESSO BAR',
    '42 GARDEN SEATS · VOICE HANGOUT LIVE',
    '#F59E0B',
    '#1C1007',
    7.2,
    1.65,
    0xf59e0b,
    0.5,
    'garden-cafeteria',
    [48 + gx, 4.1, -23.4],
    0,
  )

  // -----------------------------------------------------------------------
  // PER-FRAME ANIMATION LOOP
  // -----------------------------------------------------------------------
  const update = (t: number, dt: number, nightFactor: number): void => {
    void dt

    for (let i = 0; i < niroFountainDrops.length; i++) {
      const d = niroFountainDrops[i]
      const u = (t * d.speed + d.phase) % 1
      const r = u * 1.15
      const y = 2.45 + 1.55 * Math.sin(u * Math.PI) - u * 1.85
      d.mesh.position.set(-94 + Math.cos(d.angle) * r, Math.max(0.42, y), 83 + Math.sin(d.angle) * r)
    }

    scalesRoot.rotation.y = t * 0.45
    scalesBeam.rotation.z = Math.sin(t * 1.7) * 0.16

    openBookRoot.rotation.y = t * 0.42
    openBookRoot.position.y = 5.8 + Math.sin(t * 1.6) * 0.14

    stemAtomRoot.rotation.y = t * 0.35
    stemAtomRoot.position.y = 7.1 + Math.sin(t * 1.9) * 0.14
    for (let i = 0; i < atomRingPivots.length; i++) {
      atomRingPivots[i].rotation.z = t * (1.25 + i * 0.22) * (i % 2 === 0 ? 1 : -1)
    }

    lighthouseBeacon.rotation.y = t * 0.85
    beamMat.opacity = 0.18 + nightFactor * 0.28

    mqttDish.rotation.y = Math.sin(t * 0.7) * 1.25

    scooterMonument.rotation.y = t * 0.55
    scooterMonument.position.y = 5.35 + Math.sin(t * 1.8) * 0.16
    scooterBoltMat.emissiveIntensity = 0.72 + nightFactor * 0.48 + Math.sin(t * 3.2) * 0.16

    medicalCrossRoot.rotation.y = t * 0.48
    medicalCrossRoot.position.y = 11.4 + Math.sin(t * 1.5) * 0.14
    crossRedMat.emissiveIntensity = 0.65 + nightFactor * 0.55 + Math.sin(t * 2.4) * 0.12

    dicomBrain.rotation.y = t * 0.9
    dicomBrain.position.y = 5.2 + Math.sin(t * 2.1) * 0.22
    dicomScanRing.position.y = Math.sin(t * 2.6) * 0.42

    const strobe = Math.sin(t * 14) > 0
    ambRedMat.emissiveIntensity = strobe ? 2.2 : 0.2
    ambBlueMat.emissiveIntensity = strobe ? 0.2 : 2.2

    koiWaterMat.emissiveIntensity = 0.28 + nightFactor * 0.32 + Math.sin(t * 2.2) * 0.05
    for (let i = 0; i < lilyPads.length; i++) {
      const lp = lilyPads[i]
      lp.mesh.position.y = lp.baseY + Math.sin(t * 1.6 + lp.phase) * 0.02
    }
    for (let i = 0; i < koiFish.length; i++) {
      const k = koiFish[i]
      const ang = t * k.speed + k.phase
      const x = k.cx + Math.cos(ang) * k.rx
      const z = k.cz + Math.sin(ang) * k.rz
      const vx = -Math.sin(ang) * k.rx * k.speed
      const vz = Math.cos(ang) * k.rz * k.speed
      k.group.position.set(x, 0.08, z)
      k.group.rotation.y = Math.atan2(vx, vz)
      k.tail.rotation.y = Math.sin(t * 10 + k.phase) * 0.42
    }

    for (let i = 0; i < waterfallDrops.length; i++) {
      const w = waterfallDrops[i]
      const u = (t * w.speed + w.phase) % 1
      const y = 5.4 - u * 5.2
      const zOut = -29.2 + u * 1.15 + Math.sin(u * Math.PI) * 0.28
      w.mesh.position.set(73.1 + gx + w.offsetX, y, zOut)
      const sc = 0.7 + u * 0.6
      w.mesh.scale.set(sc, 1.0 + u * 0.5, sc)
    }

    for (let i = 0; i < sakuraPetals.length; i++) {
      const p = sakuraPetals[i]
      const u = (t * p.speed + p.phase) % 1
      const y = 5.6 - u * 5.4
      const swayX = Math.sin(t * 1.4 + p.phase * 12) * 1.1
      const swayZ = Math.cos(t * 1.1 + p.phase * 9) * 0.9
      p.mesh.position.set(p.baseX + swayX, y, p.baseZ + swayZ)
      p.mesh.rotation.set(t * 1.8 + i, t * 2.1, t * 1.3)
    }

    for (let i = 0; i < fountainDrops.length; i++) {
      const f = fountainDrops[i]
      const u = (t * f.speed + f.phase) % 1
      const r = u * 1.7
      const y = 3.6 + 1.8 * Math.sin(u * Math.PI) - u * 2.85
      f.mesh.position.set(
        48 + gx + Math.cos(f.angle) * r,
        Math.max(0.55, y),
        8 + Math.sin(f.angle) * r,
      )
    }

    for (let i = 0; i < espressoSteam.length; i++) {
      const s = espressoSteam[i]
      const u = (t * 0.36 + s.phase) % 1
      s.mesh.position.set(
        48 + gx + s.offsetX + Math.sin(t * 2.0 + i) * 0.14,
        1.75 + u * 1.85,
        -22.55 + Math.cos(t * 1.7 + i) * 0.1,
      )
      const sc = 0.45 + Math.sin(u * Math.PI) * 0.85
      s.mesh.scale.set(sc, sc, sc)
    }

    for (let i = 0; i < campfireFlames.length; i++) {
      const fm = campfireFlames[i]
      const flicker = 0.72 + Math.sin(t * 11 + i * 2.1) * 0.25 + Math.cos(t * 17 + i) * 0.12
      fm.scale.set(0.9 + Math.sin(t * 9 + i) * 0.14, flicker, 0.9 + Math.cos(t * 8 + i) * 0.14)
      fm.position.y = 0.48 + flicker * 0.24
    }
    for (let i = 0; i < fireEmbers.length; i++) {
      const e = fireEmbers[i]
      const u = (t * 0.48 + e.phase) % 1
      const r = 0.2 + u * 0.65
      e.mesh.position.set(
        78 + gx + Math.cos(e.angle + t * 1.4) * r,
        0.75 + u * 3.1,
        20 + Math.sin(e.angle + t * 1.4) * r,
      )
      const sc = Math.max(0.15, 1 - u * 0.85)
      e.mesh.scale.set(sc, sc, sc)
    }
    fireLight.intensity =
      (1.8 + nightFactor * 2.6) * (0.88 + Math.sin(t * 13.5) * 0.08 + Math.cos(t * 21) * 0.06)
  }

  return {
    clickableMeshes,
    disposableTextures,
    fireLight,
    update,
  }
}
