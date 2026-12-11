export type LabZoneId = 'backend' | 'frontend' | 'database' | 'fullstack' | 'dsa'

export type LabView = 'entrance' | 'map' | 'progress' | 'workspace'

export interface LabNode {
  key: string
  zone: LabZoneId
  kind: 'exercise' | 'project' | 'database' | 'dsa' | 'python-lab'
  title: string
  subtitle: string
  description: string
  difficulty: string
  xp: number
  status: 'completed' | 'in_progress' | 'available'
  progressLabel: string
  skills: string[]
  tasks: string[]
  // Backing identifiers for existing backend APIs
  techId?: string
  itemId?: string
  slug?: string
}

export const LAB_ZONES: ReadonlyArray<{
  id: LabZoneId
  name: string
  tagline: string
  accent: string
}> = [
  {
    id: 'backend',
    name: 'Backend Development',
    tagline: 'Node.js, Express, Python & FastAPI services',
    accent: '#67d9d4',
  },
  {
    id: 'frontend',
    name: 'Frontend Development',
    tagline: 'Interactive UI state, reducers & validation',
    accent: '#e4bf84',
  },
  {
    id: 'database',
    name: 'Database',
    tagline: 'MongoDB queries, aggregations & indexing',
    accent: '#7cd49c',
  },
  {
    id: 'fullstack',
    name: 'Full-Stack Development',
    tagline: 'Multi-milestone production APIs & architectures',
    accent: '#bba1de',
  },
  {
    id: 'dsa',
    name: 'DSA & Python',
    tagline: 'Algorithms, problem solving & Kaito’s Python Lab',
    accent: '#f2ae62',
  },
]
