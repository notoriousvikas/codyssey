import type { AssetEntry, AssetId } from './types'

// Pending IDs match the asset register. Add runtime paths after file-level approval.
export const assetManifest: Readonly<Record<AssetId, AssetEntry>> = {
  spawn_gate: { name: 'Torii', category: 'buildings', status: 'pending' },
  knowledge_temple: { name: 'Knowledge Temple', category: 'buildings', status: 'pending' },
  innovation_workshop: { name: 'Innovation Workshop', category: 'buildings', status: 'pending' },
  mentor_dojo: { name: 'Mentor Dojo', category: 'buildings', status: 'pending' },
  battle_arena: { name: 'Battle Arena', category: 'buildings', status: 'pending' },
  knowledge_core: { name: 'Knowledge Core', category: 'environment', status: 'pending' },
  river_bridge: { name: 'River Bridge', category: 'environment', status: 'pending' },
  humanoid_rig: { name: 'Shared humanoid', category: 'characters', status: 'pending' },
  humanoid_locomotion: { name: 'Humanoid locomotion', category: 'animations', status: 'pending' },
}
