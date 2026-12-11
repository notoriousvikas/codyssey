import { useLayoutEffect, useRef } from 'react'
import { Object3D } from 'three'
import type { InstancedMesh } from 'three'
import { campus } from '../config/campus'
import { trees } from '../config/landscape'
import type { Point3 } from '../config/types'
import { blockout } from '../greybox/forms'
import { terrainHeightAt } from './terrainProfile'

interface Instance { position: Point3; scale: Point3; yaw: number }

function setInstances(mesh: InstancedMesh, instances: readonly Instance[]) {
  const node = new Object3D()
  instances.forEach(({ position, scale, yaw }, index) => {
    node.position.set(...position)
    node.scale.set(...scale)
    node.rotation.y = yaw
    node.updateMatrix()
    mesh.setMatrixAt(index, node.matrix)
  })
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
}

const trunks: Instance[] = []
const firTops: Instance[] = []
const firBases: Instance[] = []
const blossoms: Instance[] = []

for (const [x, z, height, kind] of trees) {
  const y = terrainHeightAt(x, z)
  const yaw = (x + z) * 0.12
  trunks.push({ position: [x, y + height * 0.24, z], scale: [height * 0.085, height * 0.48, height * 0.085], yaw })
  if (kind === 'sakura') {
    blossoms.push(
      { position: [x, y + height * 0.77, z], scale: [height * 0.38, height * 0.24, height * 0.34], yaw },
      { position: [x + height * 0.25, y + height * 0.65, z + height * 0.13],
        scale: [height * 0.24, height * 0.16, height * 0.25], yaw: yaw + 0.95 },
    )
  } else {
    firBases.push({ position: [x, y + height * 0.54, z], scale: [height * 0.29, height * 0.62, height * 0.29], yaw })
    firTops.push({ position: [x, y + height * 0.77, z], scale: [height * 0.22, height * 0.53, height * 0.22], yaw })
  }
}

function Grove() {
  const trunkMesh = useRef<InstancedMesh>(null)
  const baseMesh = useRef<InstancedMesh>(null)
  const topMesh = useRef<InstancedMesh>(null)
  const blossomMesh = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (trunkMesh.current) setInstances(trunkMesh.current, trunks)
    if (baseMesh.current) setInstances(baseMesh.current, firBases)
    if (topMesh.current) setInstances(topMesh.current, firTops)
    if (blossomMesh.current) setInstances(blossomMesh.current, blossoms)
  }, [])

  return (
    <group name="Vegetation markers">
      <instancedMesh ref={trunkMesh} args={[undefined, undefined, trunks.length]} castShadow>
        <cylinderGeometry args={[0.48, 0.7, 1, 5]} />
        <meshStandardMaterial color={blockout.timber} flatShading />
      </instancedMesh>
      <instancedMesh ref={baseMesh} args={[undefined, undefined, firBases.length]} castShadow>
        <coneGeometry args={[1, 1, 6]} />
        <meshStandardMaterial color="#315e50" flatShading />
      </instancedMesh>
      <instancedMesh ref={topMesh} args={[undefined, undefined, firTops.length]} castShadow>
        <coneGeometry args={[1, 1, 6]} />
        <meshStandardMaterial color="#507963" flatShading />
      </instancedMesh>
      <instancedMesh ref={blossomMesh} args={[undefined, undefined, blossoms.length]} castShadow>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#ce91a2" flatShading />
      </instancedMesh>
    </group>
  )
}

export function CampusLandscape() {
  return (
    <group name="Gardens and northern skyline">
      {campus.ridge.map(({ position, dimensions, rotationY }, index) => (
        <mesh key={position[0]} position={[position[0], position[1] + dimensions[1] / 2 - 0.9, position[2]]}
          scale={[dimensions[0], dimensions[1], dimensions[2]]} rotation={[0.07, rotationY, index % 2 ? -0.10 : 0.1]}>
          <coneGeometry args={[1, 1, 5]} />
          <meshStandardMaterial color={index % 2 ? '#527576' : '#62868a'} roughness={1} flatShading />
        </mesh>
      ))}
      {campus.gardens.map(({ id, position, width, depth }) => {
        const gravel = id === 'dojo-garden'
        return (
          <mesh key={id} name={id} position={[position[0], 0.043, position[2]]}
            rotation={[-Math.PI / 2, 0, gravel ? 0.1 : 0.36]} scale={[width / 2, depth / 2, 1]} receiveShadow>
            <circleGeometry args={[1, gravel ? 10 : 12]} />
            <meshStandardMaterial color={gravel ? '#b6ab8c' : '#426756'} roughness={1} />
          </mesh>
        )
      })}
      {campus.expansion.map(({ id, position, width, depth }) => (
        <mesh key={id} name={id} position={[position[0], 0.032, position[2]]}
          rotation-x={-Math.PI / 2} scale={[width / 2, depth / 2, 1]} receiveShadow>
          <circleGeometry args={[1, 12]} />
          <meshStandardMaterial color="#56755e" roughness={1} />
        </mesh>
      ))}
      <Grove />
    </group>
  )
}
