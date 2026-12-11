import { OrthographicCamera } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { OrthographicCamera as ThreeCamera } from 'three'
import type { CameraTarget } from '../interactions/cameraTargets'
import { inspectionProjection } from './inspectionViews'

export function CampusCamera({ target }: { target: CameraTarget }) {
  const camera = useRef<ThreeCamera>(null)
  const { width, height } = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const { focus: [x, y, z], position: [eyeX, eyeY, eyeZ], verticalSpan } =
    inspectionProjection(target, width / Math.max(height, 1))

  useLayoutEffect(() => {
    const viewCamera = camera.current
    if (!viewCamera) return
    viewCamera.position.set(eyeX, eyeY, eyeZ)
    viewCamera.lookAt(x, y, z)
    viewCamera.updateMatrixWorld()
    invalidate()
  }, [x, y, z, eyeX, eyeY, eyeZ, invalidate])

  return (
    <OrthographicCamera makeDefault ref={camera}
      zoom={Math.max(height, 1) / verticalSpan} near={0.1} far={500} />
  )
}
