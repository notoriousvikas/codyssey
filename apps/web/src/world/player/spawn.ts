import { campus } from '../config/campus'

export function getSpawnTransform() {
  return {
    position: campus.spawn.position,
    rotationY: campus.spawn.rotationY,
    assetId: campus.spawn.assetId,
  }
}
