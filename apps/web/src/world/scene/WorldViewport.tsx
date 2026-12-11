import { Canvas, useThree } from '@react-three/fiber'
import { lazy, Suspense, useCallback, useEffect, useRef } from 'react'
import { CampusCamera } from '../camera/CampusCamera'
import type { GraphicsSettings } from '../config/graphics'
import { Environment } from '../effects/Environment'
import type { CameraTarget } from '../interactions/cameraTargets'
import { CampusGreybox } from './CampusGreybox'
import type { Point3 } from '../config/types'
import { validWalkStart, WalkingPlayer } from '../player/WalkingPlayer'
import type { GameplayView } from '../player/WalkingPlayer'
import { roomHeight, type SceneId } from '../interactions/districtScenes'
import { Avatar } from '../player/Avatar'
import { MentorNpc } from '../player/MentorNpc'
import { campus } from '../config/campus'
import { useCampusStore } from '../../state/useCampusStore'

const DistrictRoom = lazy(() => import('./DistrictRoom'))

interface LifecycleProps {
  onReady: () => void
  onContextLost: () => void
}

function RendererLifecycle({ onReady, onContextLost }: LifecycleProps) {
  const gl = useThree((state) => state.gl)

  useEffect(() => {
    const canvas = gl.domElement
    function handleContextLost(event: Event) {
      event.preventDefault()
      onContextLost()
    }

    canvas.addEventListener('webglcontextlost', handleContextLost)
    canvas.addEventListener('webglcontextrestored', onReady)
    onReady()

    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost)
      canvas.removeEventListener('webglcontextrestored', onReady)
    }
  }, [gl, onReady, onContextLost])

  return null
}

interface WorldViewportProps extends LifecycleProps {
  target: CameraTarget
  settings: GraphicsSettings
  walk: { start: Point3; attempt: number; arrival: boolean } | null
  scene: SceneId
  paused: boolean
  reducedMotion: boolean
  onPosition: (position: Point3, targeted?: boolean) => void
  view: GameplayView
  seated?: Point3 | null
}

export default function WorldViewport({ target, settings, onReady, onContextLost, walk, scene, paused, reducedMotion, onPosition, view, seated = null }: WorldViewportProps) {
  const mentorSpeaking = useCampusStore((s) => s.mentorSpeaking)
  const playerPosRef = useRef<Point3>(walk?.start ?? campus.spawn.position)
  const handlePosition = useCallback((pos: Point3, targeted?: boolean) => {
    playerPosRef.current = pos
    onPosition(pos, targeted)
  }, [onPosition])

  return (
    <Canvas
      aria-hidden="true"
      dpr={[...settings.dpr]}
      shadows={settings.shadowResolution > 0}
      gl={{ antialias: settings.antialias }}
      frameloop={walk && (!paused || mentorSpeaking) ? 'always' : 'demand'}
      fallback={<p role="alert" className="viewport-message">This browser cannot display the 3D view.</p>}
    >
      {walk
        ? <WalkingPlayer key={walk.attempt} start={scene === 'campus' ? validWalkStart(walk.start) : walk.start}
          heightAt={scene === 'campus' ? undefined : roomHeight} arrival={walk.arrival} paused={paused}
          reducedMotion={reducedMotion} onPosition={handlePosition} scene={scene} view={view} seated={seated} />
        : <CampusCamera target={target} />}
      <Environment settings={settings} outdoor={scene === 'campus' && !!walk} sceneKey={scene} />
      {scene === 'campus' ? <>
        <CampusGreybox textureQuality={settings.textureQuality} />
        <Avatar at={campus.spawn.guide} yaw={-0.55} color="#ca985e" />
        <MentorNpc at={campus.spawn.mentor} playerPosRef={playerPosRef} reduced={reducedMotion} />
      </> : <Suspense><DistrictRoom id={scene} settings={settings} /></Suspense>}
      <RendererLifecycle onReady={onReady} onContextLost={onContextLost} />
    </Canvas>
  )
}
