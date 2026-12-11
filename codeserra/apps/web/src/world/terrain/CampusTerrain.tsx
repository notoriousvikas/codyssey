import { useEffect, useMemo } from 'react'
import { Color } from 'three'
import { campus } from '../config/campus'
import { riverCenterAt, riverHalfWidthAt } from '../config/river'
import { makeSurface } from './surfaceGeometry'
import { terrainHeightAt } from './terrainProfile'

function makeTerrain() {
  const { width, depth } = campus.dimensions
  const columns = Math.ceil(width / 1.2)
  const rows = Math.ceil(depth / 1.2)
  const positions: number[] = []
  const indices: number[] = []
  const colors: number[] = []
  const grass = new Color('#627c60')
  const darkGrass = new Color('#3d655b')
  const bank = new Color('#aaa17d')
  const color = new Color()

  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const x = width * (column / columns - 0.5)
      const z = depth * (row / rows - 0.5)
      const y = terrainHeightAt(x, z)
      const grain = (Math.sin(x * 0.17 + z * 0.32) + Math.cos(z * 0.47 - x * 0.22)) * 0.08
      color.copy(grass).lerp(darkGrass, Math.min(1, Math.max(0, 0.28 + grain + Math.abs(x) / 300 + y / 11)))
      const riverDistance = Math.abs(z - riverCenterAt(x)) - riverHalfWidthAt(x)
      color.lerp(bank, Math.min(0.9, Math.max(0, (2.3 - riverDistance) / 3.2)))
      positions.push(x, y, z)
      colors.push(color.r, color.g, color.b)
      if (row === rows || column === columns) continue
      const start = row * (columns + 1) + column
      const below = start + columns + 1
      indices.push(start, below, start + 1, start + 1, below, below + 1)
    }
  }
  return makeSurface(positions, indices, colors)
}

function makeWater() {
  const positions: number[] = []
  const indices: number[] = []
  const colors: number[] = []
  const shallow = new Color('#73b6ab')
  const deep = new Color('#357b86')
  const columns = 100
  const rows = 8
  for (let column = 0; column <= columns; column++) {
    const x = campus.dimensions.width * (column / columns - 0.5)
    const center = riverCenterAt(x)
    const halfWidth = riverHalfWidthAt(x) + 1.65
    for (let row = 0; row <= rows; row++) {
      const cross = 2 * row / rows - 1
      const edge = Math.abs(cross)
      const color = deep.clone().lerp(shallow, Math.min(1, edge ** 2 + (1 + Math.sin(x * 0.5 + cross)) * 0.10))
      positions.push(x, campus.river.waterY, center + cross * halfWidth)
      colors.push(color.r, color.g, color.b)
      if (column === columns || row === rows) continue
      const start = column * (rows + 1) + row
      const next = start + rows + 1
      indices.push(start, start + 1, next, start + 1, next + 1, next)
    }
  }
  return makeSurface(positions, indices, colors)
}

export function CampusTerrain() {
  const terrain = useMemo(() => makeTerrain(), [])
  const water = useMemo(() => makeWater(), [])
  useEffect(() => () => { terrain.dispose(); water.dispose() }, [terrain, water])

  return (
    <>
      <mesh name="Campus terrain" geometry={terrain} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh name="Northern river" geometry={water} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.58} />
      </mesh>
    </>
  )
}
