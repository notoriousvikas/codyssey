import { districts, getDistrict } from '../districts/districts'
import { river, riverCenterAt } from './river'
import type { Bridge, BridgeId, CampusConfig, PathConnection, Point3 } from './types'

const spawn: Point3 = [0, 0, 52]
const gate: Point3 = [0, 0, 43]
const plaza: Point3 = [0, 0, 0]

function makeBridge(id: BridgeId, name: string, x: number): Bridge {
  return { id, name, center: [x, 0, riverCenterAt(x)], width: 4.4, length: 18.4, deckLength: 9.2, rise: 0.36 }
}

const west = makeBridge('west-bridge', 'West bridge', -20)
const east = makeBridge('east-bridge', 'East bridge', 21)

function bridgeEnd({ center: [x, y, z], length }: Bridge, side: -1 | 1, runout = 0): Point3 {
  return [x, y, z + side * (length / 2 + runout)]
}

// X east, Y up, negative Z north. Stage 2 dimensions describe greybox envelopes.
export const campus: CampusConfig = {
  dimensions: { width: 120, depth: 120 },
  groundY: 0,
  spawn: { position: spawn, rotationY: Math.PI, assetId: 'humanoid_rig', guide: [5.5, 0, 39], mentor: [-3.6, 0.12, 7.2] },
  gate: {
    position: gate, opening: 6.2, height: 7, assetId: 'spawn_gate',
    courtyard: { id: 'arrival-court', position: [0, 0, 44], width: 17, depth: 19 },
  },
  plaza: { position: plaza, radius: 10, coreRadius: 3.24, rise: 0.12, coreAssetId: 'knowledge_core' },
  river,
  bridges: { 'west-bridge': west, 'east-bridge': east },
  gardens: [
    { id: 'plaza-west', position: [-13, 0, 4], width: 8, depth: 7 },
    { id: 'plaza-east', position: [13, 0, 5], width: 9, depth: 7 },
    { id: 'dojo-garden', position: [-39, 0, 13], width: 15, depth: 9 },
    { id: 'arrival-west', position: [-12, 0, 41], width: 7, depth: 12 },
    { id: 'arrival-east', position: [13, 0, 45], width: 8, depth: 9 },
  ],
  expansion: [
    { id: 'west-reserve', position: [-47, 0, 2], width: 13, depth: 11 },
    { id: 'east-reserve', position: [47, 0, 8], width: 13, depth: 13 },
  ],
  ridge: [
    { position: [-47, 2.2, -51], dimensions: [14, 15, 8], rotationY: 0.40 },
    { position: [-31, 3.6, -55], dimensions: [15, 19, 6], rotationY: 0.65 },
    { position: [-12, 4, -55], dimensions: [17, 23, 7], rotationY: -0.4 },
    { position: [8, 4.4, -54], dimensions: [16, 17, 7], rotationY: 0.30 },
    { position: [28, 3.4, -53], dimensions: [14, 20, 8], rotationY: -0.55 },
    { position: [46, 2.8, -49], dimensions: [12, 13, 8], rotationY: 0.10 },
  ],
  districts,
  pathNodes: {
    spawn, gate, plaza,
    'west-south': bridgeEnd(west, 1), 'west-north': bridgeEnd(west, -1),
    'east-south': bridgeEnd(east, 1), 'east-north': bridgeEnd(east, -1),
    learn: getDistrict('learn').interaction.center,
    practice: getDistrict('practice').interaction.center,
    teach: getDistrict('teach').interaction.center,
    compete: getDistrict('compete').interaction.center,
    'west-garden': [-13, 0, 13],
    'east-garden': [14, 0, 13],
  },
  connections: [
    { from: 'spawn', to: 'gate', width: 4.6 },
    { from: 'gate', to: 'plaza', width: 4.8, via: [[0, 0, 28], [0, 0, 15]] },
    { from: 'plaza', to: 'west-south', width: 4.2,
      via: [[-9, 0, -5], [-16, 0, -5.8], bridgeEnd(west, 1, 2)] },
    { from: 'west-south', to: 'west-north', width: west.width, bridge: west.id },
    { from: 'west-north', to: 'learn', width: 4.2,
      via: [bridgeEnd(west, -1, 2), [-25, 0, -30], [-28, 0, -27.5]] },
    { from: 'plaza', to: 'east-south', width: 4.2,
      via: [[9, 0, -4], [17, 0, -5], bridgeEnd(east, 1, 2)] },
    { from: 'east-south', to: 'east-north', width: east.width, bridge: east.id },
    { from: 'east-north', to: 'practice', width: 4.2,
      via: [bridgeEnd(east, -1, 2), [26, 0, -28.3], [29, 0, -27.5]] },
    { from: 'plaza', to: 'teach', width: 4, via: [[-10, 0, 9], [-17, 0, 17]] },
    { from: 'plaza', to: 'compete', width: 4.4, via: [[11, 0, 9], [16, 0, 18], [20, 0, 22]] },
    { from: 'gate', to: 'west-garden', width: 3, via: [[-4, 0, 35], [-8, 0, 27], [-12, 0, 20]] },
    { from: 'gate', to: 'east-garden', width: 3, via: [[5, 0, 34], [9, 0, 27], [13, 0, 20]] },
    { from: 'west-garden', to: 'plaza', width: 3, via: [[-10, 0, 12]] },
    { from: 'east-garden', to: 'plaza', width: 3, via: [[11, 0, 12]] },
  ],
}

export function pathPoints(path: PathConnection): readonly Point3[] {
  return [campus.pathNodes[path.from], ...(path.via ?? []), campus.pathNodes[path.to]]
}
