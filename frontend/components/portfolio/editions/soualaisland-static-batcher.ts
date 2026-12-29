import * as THREE from 'three'

export interface BatchStaticOptions {
  sectorSize?: number
  walkableSet?: Set<THREE.Object3D>
  preserveSet?: Set<THREE.Object3D>
}

export interface BatchStaticResult {
  mergedWalkables: THREE.Object3D[]
  mergedMeshCount: number
  sourceMeshCount: number
}

function hasDynamicOrInteractiveFlag(obj: THREE.Object3D): boolean {
  const ud = obj.userData
  if (!ud) return false
  return Boolean(
    ud.dynamic ||
      ud.bridgePortalId ||
      ud.landmarkId ||
      ud.enterableBuildingId ||
      ud.seatId ||
      ud.communityBlock ||
      ud.isBuildPad,
  )
}

function hasDynamicAncestor(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj
  while (cur && cur !== stopAt) {
    if (cur.userData?.dynamic) return true
    cur = cur.parent
  }
  return false
}

/**
 * Collapses thousands of static single-use THREE.Mesh draw calls inside `root` into
 * frustum-culled spatial sector meshes grouped by material, shadow flags & walkability.
 * Disposes source geometries immediately so mobile GPUs never hit VBO/VAO exhaustion.
 */
export function batchStaticMeshesInGroup(
  root: THREE.Group,
  opts: BatchStaticOptions = {},
): BatchStaticResult {
  const sectorSize = opts.sectorSize ?? 88
  const walkableSet = opts.walkableSet
  const preserveSet = opts.preserveSet

  root.updateMatrixWorld(true)
  const rootInverse = root.matrixWorld.clone().invert()

  interface Bucket {
    material: THREE.Material
    isWalkable: boolean
    castShadow: boolean
    receiveShadow: boolean
    hasNormal: boolean
    hasUv: boolean
    hasColor: boolean
    meshes: THREE.Mesh[]
  }

  const buckets = new Map<string, Bucket>()
  const candidates: THREE.Mesh[] = []

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    if (obj instanceof THREE.InstancedMesh) return
    if (preserveSet?.has(obj)) return
    if (hasDynamicOrInteractiveFlag(obj) || hasDynamicAncestor(obj, root)) return
    if (Array.isArray(obj.material)) return
    const geom = obj.geometry
    if (!geom || !geom.getAttribute('position')) return
    // Skip meshes with non-default renderOrder or morph targets
    if (obj.renderOrder !== 0) return
    if (geom.morphAttributes && Object.keys(geom.morphAttributes).length > 0) return
    candidates.push(obj)
  })

  const tmpPos = new THREE.Vector3()

  for (let i = 0; i < candidates.length; i++) {
    const mesh = candidates[i]
    const geom = mesh.geometry
    const mat = mesh.material as THREE.Material
    const isWalkable = walkableSet ? walkableSet.has(mesh) : false

    // Compute world-space center for spatial sector bucketing
    if (!geom.boundingSphere) geom.computeBoundingSphere()
    tmpPos.copy(geom.boundingSphere ? geom.boundingSphere.center : new THREE.Vector3())
    tmpPos.applyMatrix4(mesh.matrixWorld)

    const sx = Math.floor(tmpPos.x / sectorSize)
    const sz = Math.floor(tmpPos.z / sectorSize)
    const hasNormal = Boolean(geom.getAttribute('normal'))
    const hasUv = Boolean(geom.getAttribute('uv'))
    const hasColor = Boolean(geom.getAttribute('color'))

    const key = `${mat.uuid}|${sx},${sz}|${isWalkable ? 1 : 0}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${hasNormal ? 1 : 0}${hasUv ? 1 : 0}${hasColor ? 1 : 0}`
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = {
        material: mat,
        isWalkable,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        hasNormal,
        hasUv,
        hasColor,
        meshes: [],
      }
      buckets.set(key, bucket)
    }
    bucket.meshes.push(mesh)
  }

  const mergedWalkables: THREE.Object3D[] = []
  let mergedMeshCount = 0
  let sourceMeshCount = 0

  const relMatrix = new THREE.Matrix4()
  const normalMatrix = new THREE.Matrix3()
  const v = new THREE.Vector3()
  const n = new THREE.Vector3()
  const disposedGeos = new Set<THREE.BufferGeometry>()
  // Track geometry refcounts across the whole root so shared pool geometries are NOT disposed
  const geoRefCounts = new Map<THREE.BufferGeometry, number>()
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      geoRefCounts.set(obj.geometry, (geoRefCounts.get(obj.geometry) ?? 0) + 1)
    }
  })

  const mergedContainer = new THREE.Group()
  mergedContainer.name = `${root.name || 'static'}-batched`

  for (const bucket of buckets.values()) {
    // Only merge buckets with 2+ meshes (single meshes stay as-is, already minimal)
    if (bucket.meshes.length < 2) {
      if (bucket.isWalkable) {
        mergedWalkables.push(bucket.meshes[0])
      }
      continue
    }

    let totalVerts = 0
    let totalIndices = 0
    for (let i = 0; i < bucket.meshes.length; i++) {
      const g = bucket.meshes[i].geometry
      const posAttr = g.getAttribute('position')
      const idx = g.getIndex()
      totalVerts += posAttr.count
      totalIndices += idx ? idx.count : posAttr.count
    }

    const positions = new Float32Array(totalVerts * 3)
    const normals = bucket.hasNormal ? new Float32Array(totalVerts * 3) : null
    const uvs = bucket.hasUv ? new Float32Array(totalVerts * 2) : null
    const colors = bucket.hasColor ? new Float32Array(totalVerts * 3) : null
    const indices =
      totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices)

    let vertOffset = 0
    let idxOffset = 0

    for (let m = 0; m < bucket.meshes.length; m++) {
      const mesh = bucket.meshes[m]
      const g = mesh.geometry
      const posAttr = g.getAttribute('position')
      const normAttr = normals ? g.getAttribute('normal') : null
      const uvAttr = uvs ? g.getAttribute('uv') : null
      const colAttr = colors ? g.getAttribute('color') : null
      const idxAttr = g.getIndex()

      relMatrix.multiplyMatrices(rootInverse, mesh.matrixWorld)
      if (normals) normalMatrix.getNormalMatrix(relMatrix)

      // Check determinant sign for inverted/mirrored scales (flip triangle winding if negative)
      const flipWinding = relMatrix.determinant() < 0
      const count = posAttr.count

      for (let vi = 0; vi < count; vi++) {
        v.fromBufferAttribute(posAttr, vi).applyMatrix4(relMatrix)
        const p3 = (vertOffset + vi) * 3
        positions[p3] = v.x
        positions[p3 + 1] = v.y
        positions[p3 + 2] = v.z

        if (normals && normAttr) {
          n.fromBufferAttribute(normAttr, vi).applyMatrix3(normalMatrix).normalize()
          normals[p3] = n.x
          normals[p3 + 1] = n.y
          normals[p3 + 2] = n.z
        }
        if (uvs && uvAttr) {
          const p2 = (vertOffset + vi) * 2
          uvs[p2] = uvAttr.getX(vi)
          uvs[p2 + 1] = uvAttr.getY(vi)
        }
        if (colors && colAttr) {
          colors[p3] = colAttr.getX(vi)
          colors[p3 + 1] = colAttr.getY(vi)
          colors[p3 + 2] = colAttr.getZ(vi)
        }
      }

      if (idxAttr) {
        const ic = idxAttr.count
        for (let ii = 0; ii < ic; ii += 3) {
          const a = vertOffset + idxAttr.getX(ii)
          const b = vertOffset + idxAttr.getX(ii + 1)
          const c = vertOffset + idxAttr.getX(ii + 2)
          if (flipWinding) {
            indices[idxOffset++] = a
            indices[idxOffset++] = c
            indices[idxOffset++] = b
          } else {
            indices[idxOffset++] = a
            indices[idxOffset++] = b
            indices[idxOffset++] = c
          }
        }
      } else {
        for (let ii = 0; ii < count; ii += 3) {
          const a = vertOffset + ii
          const b = vertOffset + ii + 1
          const c = vertOffset + ii + 2
          if (flipWinding) {
            indices[idxOffset++] = a
            indices[idxOffset++] = c
            indices[idxOffset++] = b
          } else {
            indices[idxOffset++] = a
            indices[idxOffset++] = b
            indices[idxOffset++] = c
          }
        }
      }

      vertOffset += count
      sourceMeshCount++

      if (mesh.parent) mesh.parent.remove(mesh)
      if (walkableSet) walkableSet.delete(mesh)

      const remaining = (geoRefCounts.get(g) ?? 1) - 1
      geoRefCounts.set(g, remaining)
      if (remaining <= 0 && !disposedGeos.has(g)) {
        disposedGeos.add(g)
        g.dispose()
      }
    }

    const mergedGeo = new THREE.BufferGeometry()
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    if (normals) mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    if (uvs) mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
    if (colors) mergedGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    mergedGeo.setIndex(new THREE.BufferAttribute(indices, 1))
    mergedGeo.computeBoundingSphere()

    const mergedMesh = new THREE.Mesh(mergedGeo, bucket.material)
    mergedMesh.castShadow = bucket.castShadow
    mergedMesh.receiveShadow = bucket.receiveShadow
    mergedMesh.frustumCulled = true
    mergedContainer.add(mergedMesh)
    mergedMeshCount++

    if (bucket.isWalkable) {
      mergedWalkables.push(mergedMesh)
    }
  }

  if (mergedContainer.children.length > 0) {
    root.add(mergedContainer)
  }

  return { mergedWalkables, mergedMeshCount, sourceMeshCount }
}
