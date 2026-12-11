import { campus } from '../config/campus'
import type { GraphicsSettings } from '../config/graphics'
import { BackSide } from 'three'
import type { DirectionalLight } from 'three'
import { useLayoutEffect, useRef } from 'react'

const background = '#192a28'

export function Environment({ settings, outdoor = true, sceneKey }: {
  settings: GraphicsSettings; outdoor?: boolean; sceneKey: string
}) {
  const extent = Math.max(campus.dimensions.width, campus.dimensions.depth)
  const shadowRadius = extent * 0.65
  const light = useRef<DirectionalLight>(null)
  useLayoutEffect(() => {
    const shadow = light.current?.shadow
    if (shadow) {
      shadow.autoUpdate = false
      shadow.needsUpdate = true
    }
  }, [sceneKey, settings.shadowResolution])
  return (
    <>
      <color attach="background" args={[background]} />
      {outdoor && <mesh frustumCulled={false} renderOrder={-100}>
        <sphereGeometry args={[155, 24, 16]} />
        <shaderMaterial side={BackSide} depthWrite={false}
          vertexShader={`
            varying vec3 direction;
            void main() {
              direction = normalize(position);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`}
          fragmentShader={`
            varying vec3 direction;
            void main() {
              float height = clamp(direction.y, 0.0, 1.0);
              vec3 horizon = vec3(0.88, 0.78, 0.65);
              vec3 zenith = vec3(0.36, 0.58, 0.71);
              vec3 sky = mix(horizon, zenith, smoothstep(0.0, 0.83, height));
              gl_FragColor = vec4(sky, 1.0);
            }`} />
      </mesh>}
      {settings.environmentalEffects && <fog attach="fog" args={[background, extent * 1.8, extent * 2.7]} />}
      {sceneKey === 'campus' && <>
        <ambientLight intensity={outdoor ? 0.82 : 1.1} />
        <directionalLight
          ref={light}
          color="#fff1dc"
          intensity={1.65}
          position={[-45, 80, 35]}
          castShadow={settings.shadowResolution > 0}
          shadow-mapSize-width={settings.shadowResolution || 512}
          shadow-mapSize-height={settings.shadowResolution || 512}
          shadow-camera-left={-shadowRadius}
          shadow-camera-right={shadowRadius}
          shadow-camera-top={shadowRadius}
          shadow-camera-bottom={-shadowRadius}
          shadow-camera-far={240}
          shadow-bias={-0.00012}
          shadow-normalBias={0.12}
        />
      </>}
    </>
  )
}
