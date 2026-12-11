import { useLayoutEffect, useRef } from 'react'
import type { DirectionalLight } from 'three'
import type { GraphicsSettings } from '../../config/graphics'

export function ClassroomLighting({ settings }: { settings: GraphicsSettings }) {
  const sunRef = useRef<DirectionalLight>(null)

  useLayoutEffect(() => {
    const shadow = sunRef.current?.shadow
    if (shadow) {
      shadow.autoUpdate = false
      shadow.needsUpdate = true
    }
  }, [settings.shadowResolution])

  return (
    <group name="classroom-lighting">
      {/* Global illumination bounce between sky daylight and warm oak floor */}
      <hemisphereLight color="#dcebf2" groundColor="#8f7559" intensity={0.78} />

      {/* Soft ambient base */}
      <ambientLight color="#f5efe6" intensity={0.38} />

      {/* Natural daylight streaming through the West glass curtain wall */}
      <directionalLight
        ref={sunRef}
        color="#fff3e0"
        intensity={1.55}
        position={[-16, 10.5, 2]}
        castShadow={settings.shadowResolution > 0}
        shadow-mapSize-width={settings.shadowResolution || 512}
        shadow-mapSize-height={settings.shadowResolution || 512}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-bias={-0.00025}
        shadow-normalBias={0.04}
      />

      {/* Warm interior architectural ceiling downlights (subtle golden fill) */}
      <pointLight color="#ffdfa8" intensity={6.5} distance={15} decay={2} position={[0, 4.5, -7.2]} />
      <pointLight color="#ffdfa8" intensity={5.5} distance={15} decay={2} position={[0, 4.5, 0]} />
      <pointLight color="#ffdfa8" intensity={5.0} distance={15} decay={2} position={[0, 4.5, 7.2]} />
    </group>
  )
}
