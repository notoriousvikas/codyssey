export type AssetCategory = 'buildings' | 'characters' | 'vegetation' | 'environment' | 'textures' | 'animations'
export type AssetId =
  | 'spawn_gate'
  | 'knowledge_temple'
  | 'innovation_workshop'
  | 'mentor_dojo'
  | 'battle_arena'
  | 'knowledge_core'
  | 'river_bridge'
  | 'humanoid_rig'
  | 'humanoid_locomotion'

type LocalModelPath = `assets/${AssetCategory}/${string}.${'glb' | 'gltf'}`

export type ModelSources = {
  standard: LocalModelPath
  low?: LocalModelPath
  high?: LocalModelPath
}

interface AssetIdentity {
  name: string
  category: AssetCategory
}

export type AssetEntry = AssetIdentity & (
  | { status: 'pending' }
  | {
      status: 'ready'
      sourceUrl: string
      author: string
      license: string
      licenseEvidence: string
      redistributionAllowed: true
      attribution: string
      files: ModelSources
      scale: number
      rotationY: number
      bounds: readonly [width: number, height: number, depth: number]
      clips: readonly string[]
    }
)
