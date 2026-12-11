import { useEffect, useMemo } from 'react'
import { campus, pathPoints } from '../config/campus'
import type { Bridge, Point3 } from '../config/types'
import { Beam, Block, blockout } from '../greybox/forms'
import { bridgeDeckHeight, bridgeProfile, ribbonIndices, ribbonVertices } from './routeProfile'
import { makeSurface } from './surfaceGeometry'

export function RouteSurface({ points, width, color, lift }: {
  points: readonly Point3[]; width: number; color: string; lift: number
}) {
  const mesh = useMemo(() => makeSurface(ribbonVertices(points, width, lift), ribbonIndices(points.length)), [points, width, lift])
  useEffect(() => () => mesh.dispose(), [mesh])
  return (
    <mesh geometry={mesh} receiveShadow>
      <meshStandardMaterial color={color} roughness={0.94} />
    </mesh>
  )
}

function Footbridge({ bridge }: { bridge: Bridge }) {
  const profile = bridgeProfile(bridge)
  const railX = bridge.width / 2 - 0.2
  const railLength = bridge.deckLength / 2
  const deckY = bridge.rise + 0.06
  return (
    <group name={bridge.name} position={[...bridge.center]}>
      <RouteSurface points={profile} width={bridge.width} color="#ad8b65" lift={0.085} />
      <Block size={[bridge.width, 0.42, bridge.deckLength]} at={[0, bridge.rise - 0.13, 0]} color={blockout.timber} />
      {[-1, 1].map((side) => (
        <group key={side} position-x={side * railX}>
          <Beam start={[0, deckY + 0.78, -railLength]} end={[0, deckY + 0.78, railLength]}
            width={0.2} depth={0.22} color={blockout.vermilion} />
          {[-railLength, 0, railLength].map((z) => (
            <Block key={z} size={[0.27, 1.05, 0.27]} at={[0, bridgeDeckHeight(bridge, z) + 0.55, z]}
              color={blockout.darkTimber} />
          ))}
        </group>
      ))}
      {[-1, 1].map((side) => (
        <Block key={side} size={[bridge.width + 0.26, 0.36, 0.78]}
          at={[0, -0.08, side * (bridge.length / 2 - 0.2)]} color={blockout.stoneEdge} />
      ))}
    </group>
  )
}

export function CampusRoutes() {
  return (
    <group name="Pedestrian route geometry">
      {campus.connections.filter(({ bridge }) => !bridge).map((path) => {
        const points = pathPoints(path)
        const secondary = path.width === 3
        return (
          <group key={`${path.from}-${path.to}`}>
            <RouteSurface points={points} width={path.width + 0.16} color={blockout.stoneEdge} lift={secondary ? 0.018 : 0.038} />
            <RouteSurface points={points} width={path.width} color={secondary ? '#b5ad88' : blockout.stone}
              lift={secondary ? 0.031 : 0.055} />
          </group>
        )
      })}
      {Object.values(campus.bridges).map((bridge) => <Footbridge key={bridge.id} bridge={bridge} />)}
    </group>
  )
}
