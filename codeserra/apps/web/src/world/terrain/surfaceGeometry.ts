import { BufferGeometry, Float32BufferAttribute } from 'three'

export function makeSurface(positions: number[], indices: number[], colors?: number[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  if (colors) geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}
