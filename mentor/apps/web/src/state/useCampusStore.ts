import { create } from 'zustand'
import { env } from '../config/env'
import type { GraphicsPreset } from '../world/config/graphics'
import type { CameraTarget } from '../world/interactions/cameraTargets'
import type { Point3 } from '../world/config/types'
import type { ObjectiveId, SceneId } from '../world/interactions/districtScenes'

interface CampusState {
  cameraTarget: CameraTarget
  graphicsPreset: GraphicsPreset
  mapPlayer: { position: Point3; scene: SceneId } | null
  objective: ObjectiveId | undefined
  mentorSpeaking: boolean
  setCameraTarget: (target: CameraTarget) => void
  setGraphicsPreset: (preset: GraphicsPreset) => void
}

export const useCampusStore = create<CampusState>((set) => ({
  cameraTarget: 'spawn',
  mapPlayer: null,
  objective: undefined,
  graphicsPreset: env.defaultGraphics,
  mentorSpeaking: false,
  setCameraTarget: (cameraTarget) => set({ cameraTarget }),
  setGraphicsPreset: (graphicsPreset) => set({ graphicsPreset }),
}))
