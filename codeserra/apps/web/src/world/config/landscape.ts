import type { Point3 } from './types'

type TreePlacement = readonly [x: number, z: number, height: number, kind?: 'sakura']

// Hand-placed groves frame arrivals and the outer reserve edges.
export const trees: readonly TreePlacement[] = [
  [-13, 46, 4.9, 'sakura'], [-12, 38, 4.0, 'sakura'], [14, 47, 4.6, 'sakura'], [15, 41, 3.5, 'sakura'],
  [-15, 3.7, 4.9, 'sakura'], [-13, 5, 3.4, 'sakura'], [14.5, 4, 4.5, 'sakura'],
  [-40, 12, 4.7, 'sakura'], [-43, 14, 3.4], [-36, 11, 3.0],
  [-51, 48, 6.5], [-48, 45, 5.8], [-54, 39, 5.9], [-50, 35, 6.5],
  [47, 48, 5.5], [52, 45, 6.2], [54, 37, 5.2], [52, 29, 6.9],
  [-54, 18, 5.3], [-54, 11, 6.3], [-53, -9, 5.6], [-49, -6, 4.5],
  [54, 19, 5.2], [55, 4, 6.0], [52, -6, 4.9], [53, -11, 4.0],
  [-51, -35, 6.4], [-46, -38, 5.5], [-47, -43, 6.8], [-39, -46, 4.7],
  [50, -34, 5.2], [51, -41, 6.8], [43, -45, 5.8], [39, -47, 4.8],
  [-19, -43, 5.8], [-12, -47, 6.5], [-5, -41, 4.1], [3, -47, 6.4], [11, -44, 5.0], [20, -46, 6.3],
  [-11, -27, 3.5], [-6, -28, 4.0], [8, -28, 3.6], [13, -26, 3.9],
]

export const arrivalLanterns: readonly Point3[] = [
  [-4.8, 0, 49], [4.8, 0, 49], [-4.8, 0, 39], [6.9, 0, 42],
  [-3.3, 0, 29], [3.4, 0, 27], [-3.5, 0, 19], [3.8, 0, 18],
]

export const plazaSignposts = [
  { at: [-6.7, 0, -5.6], accent: '#d9ac59', rotationY: -0.5 },
  { at: [6.6, 0, -5.8], accent: '#67d9d4', rotationY: 0.6 },
  { at: [-6.7, 0, 5.3], accent: '#bba1de', rotationY: 0.75 },
  { at: [5.0, 0, 6.6], accent: '#f2ae62', rotationY: -0.7 },
] as const

export const plazaBenches = [
  { at: [-10.7, 0, 4.4], rotationY: -0.8 },
  { at: [10.6, 0, 3.5], rotationY: 0.65 },
] as const
