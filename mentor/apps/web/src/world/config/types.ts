import type { AssetId } from '../assets/types'

export type Point3 = readonly [x: number, y: number, z: number]
export type DistrictId = 'learn' | 'practice' | 'teach' | 'compete'
export type BridgeId = 'west-bridge' | 'east-bridge'
export type CampusNodeId = DistrictId | 'spawn' | 'gate' | 'plaza' | 'west-south' | 'west-north'
  | 'east-south' | 'east-north' | 'west-garden' | 'east-garden'

export interface District {
  id: DistrictId
  name: string
  position: Point3
  rotationY: number
  dimensions: Point3
  entrance: Point3
  interaction: { center: Point3; radius: number }
  courtyard: { position: Point3; width: number; depth: number }
  assetId: AssetId
  route: string
  accent: string
}

export interface Bridge {
  id: BridgeId
  name: string
  center: Point3
  width: number
  length: number
  deckLength: number
  rise: number
}

export interface PathConnection {
  from: CampusNodeId
  to: CampusNodeId
  width: number
  via?: readonly Point3[]
  bridge?: BridgeId
}

export interface LandscapeZone {
  id: string
  position: Point3
  width: number
  depth: number
}

export interface CampusConfig {
  dimensions: { width: number; depth: number }
  groundY: number
  spawn: { position: Point3; rotationY: number; assetId: AssetId; guide: Point3; mentor: Point3 }
  gate: { position: Point3; opening: number; height: number; courtyard: LandscapeZone; assetId: AssetId }
  plaza: { position: Point3; radius: number; coreRadius: number; rise: number; coreAssetId: AssetId }
  river: { centerZ: number; waterY: number; floorY: number; halfWidth: number; bankRun: number }
  bridges: Readonly<Record<BridgeId, Bridge>>
  gardens: readonly LandscapeZone[]
  expansion: readonly LandscapeZone[]
  ridge: readonly { position: Point3; dimensions: Point3; rotationY: number }[]
  districts: readonly District[]
  pathNodes: Readonly<Record<CampusNodeId, Point3>>
  connections: readonly PathConnection[]
}
