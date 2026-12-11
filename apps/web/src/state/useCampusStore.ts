import { create } from 'zustand'
import { env } from '../config/env'
import type { GraphicsPreset } from '../world/config/graphics'
import type { CameraTarget } from '../world/interactions/cameraTargets'
import type { DistrictId, Point3 } from '../world/config/types'
import type { ObjectiveId, SceneId } from '../world/interactions/districtScenes'

interface CampusState {
  cameraTarget: CameraTarget
  graphicsPreset: GraphicsPreset
  mapPlayer: { position: Point3; scene: SceneId } | null
  objective: ObjectiveId | undefined
  mentorSpeaking: boolean
  soraSpeech: { text: string; speaking: boolean }
  boardText: Partial<Record<DistrictId, string>>
  boardEditorOpen: boolean
  setCameraTarget: (target: CameraTarget) => void
  setGraphicsPreset: (preset: GraphicsPreset) => void
  setSoraSpeech: (text: string, speaking?: boolean) => void
  setBoardText: (room: DistrictId, text: string) => void
  setBoardEditorOpen: (open: boolean) => void
}

export const useCampusStore = create<CampusState>((set) => ({
  cameraTarget: 'spawn',
  mapPlayer: null,
  objective: undefined,
  graphicsPreset: env.defaultGraphics,
  mentorSpeaking: false,
  soraSpeech: {
    text: 'Wait... if a list has 4 items, why does items[4] crash?',
    speaking: false,
  },
  boardText: {},
  boardEditorOpen: false,
  setCameraTarget: (cameraTarget) => set({ cameraTarget }),
  setGraphicsPreset: (graphicsPreset) => set({ graphicsPreset }),
  setSoraSpeech: (text, speaking = false) => set({ soraSpeech: { text, speaking } }),
  setBoardText: (room, text) =>
    set((state) => ({ boardText: { ...state.boardText, [room]: text } })),
  setBoardEditorOpen: (boardEditorOpen) => set({ boardEditorOpen }),
}))
