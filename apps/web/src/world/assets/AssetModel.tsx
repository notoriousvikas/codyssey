import { useGLTF } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import type { ReactNode } from 'react'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { RenderBoundary } from '../../app/RenderBoundary'
import type { TextureQuality } from '../config/graphics'
import { assetManifest } from './manifest'
import { getModelPath } from './modelSource'
import type { AssetId } from './types'

function LoadedModel({ url, scale, rotationY }: { url: string; scale: number; rotationY: number }) {
  const { scene } = useGLTF(url, false, false)
  const instance = useMemo(() => clone(scene), [scene])

  // Instances own transforms and skeletons. The loader cache owns shared geometry and materials.
  return (
    <group dispose={null} scale={scale} rotation-y={rotationY}>
      <primitive object={instance} />
    </group>
  )
}

interface AssetModelProps {
  assetId: AssetId
  textureQuality: TextureQuality
  loading?: ReactNode
  missing?: ReactNode
}

export function AssetModel({ assetId, textureQuality, loading = null, missing = null }: AssetModelProps) {
  const asset = assetManifest[assetId]
  if (asset.status === 'pending') return <>{missing}</>

  const url = import.meta.env.BASE_URL + getModelPath(asset.files, textureQuality)
  return (
    <RenderBoundary key={url} fallback={missing}>
      <Suspense fallback={loading}>
        <LoadedModel url={url} scale={asset.scale} rotationY={asset.rotationY} />
      </Suspense>
    </RenderBoundary>
  )
}
