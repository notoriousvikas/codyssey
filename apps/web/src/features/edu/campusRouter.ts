import type { DistrictId } from '../../world/config/types'
import type { SceneId, StationId } from '../../world/interactions/districtScenes'
import type { LabView, LabZoneId } from './components/LabsJourneyTypes'

export interface CampusRoute {
  scene: SceneId
  activity: StationId | undefined
  fromUrl: boolean
  labView?: LabView
  labZone?: LabZoneId
  labKind?: 'exercise' | 'project' | 'database' | 'dsa' | 'python-lab'
  labTechId?: string
  labItemId?: string
  labSlug?: string
  rcSessionId?: string
  arenaTab?: 'debugging' | 'dsa'
  arenaItemId?: string
  classroomTab?: 'sensei' | 'progress'
}

const VALID_ZONES = new Set<LabZoneId>(['backend', 'frontend', 'database', 'fullstack', 'dsa'])
const VALID_DISTRICTS = new Set<DistrictId>(['learn', 'practice', 'teach', 'compete'])
const DASHBOARD_PATHS = new Set(['/dashboard', '/analytics', '/reports'])

export type DashboardTab = 'all' | 'analytics' | 'reports'

export function isLandingRoute(pathname = window.location.pathname): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/'
  return clean === '/'
}

export function isDashboardRoute(pathname = window.location.pathname): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/'
  return DASHBOARD_PATHS.has(clean)
}

export function parseDashboardTab(pathname = window.location.pathname): DashboardTab {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (clean === '/analytics') return 'analytics'
  if (clean === '/reports') return 'reports'
  return 'all'
}

export function mapBackendRouteToCampus(route: string): string {
  const clean = route.replace(/\/+$/, '') || '/labs'
  if (clean === '/labs/backend') return '/labs/map/backend'
  if (clean === '/labs/frontend') return '/labs/map/frontend'
  if (clean === '/labs/database') return '/labs/database'
  if (clean === '/labs/projects' || clean.startsWith('/studio')) return '/labs/map/fullstack'
  if (clean === '/labs/debugging') return '/arena/debugging'
  if (clean.startsWith('/labs/debugging/')) {
    return `/arena/debugging/${clean.slice('/labs/debugging/'.length)}`
  }
  if (clean === '/arena') return '/arena/dsa'
  if (clean.startsWith('/arena/') && !clean.startsWith('/arena/dsa') && !clean.startsWith('/arena/debugging')) {
    return `/arena/dsa/${clean.slice('/arena/'.length)}`
  }
  if (clean === '/labs/cs' || clean === '/labs/aiml') return '/classroom/progress'
  if (clean.startsWith('/labs/tech/')) return '/labs/map/backend'
  if (clean.startsWith('/labs/workspace/')) return clean
  if (clean.startsWith('/reverse-classroom') || clean.startsWith('/classroom') || clean.startsWith('/labs')) {
    return clean
  }
  return '/labs'
}

export function parseCampusRoute(pathname = window.location.pathname): CampusRoute {
  const clean = pathname.replace(/\/+$/, '') || '/'
  const parts = clean.split('/').filter(Boolean).map(decodeURIComponent)

  if (parts.length === 0 || parts[0] === 'campus') {
    return { scene: 'campus', activity: undefined, fromUrl: false }
  }

  const [root, second, third, fourth] = parts

  if (root === 'profile' || root === 'guide') {
    return { scene: 'campus', activity: 'guide', fromUrl: true }
  }

  if (root === 'district' && second && VALID_DISTRICTS.has(second as DistrictId)) {
    return { scene: second as DistrictId, activity: undefined, fromUrl: true }
  }

  if (root === 'classroom') {
    return {
      scene: 'learn',
      activity: 'teacher',
      fromUrl: true,
      classroomTab: second === 'progress' ? 'progress' : 'sensei',
    }
  }

  if (root === 'reverse-classroom') {
    return {
      scene: 'teach',
      activity: 'student',
      fromUrl: true,
      ...(second ? { rcSessionId: second } : {}),
    }
  }

  if (root === 'arena') {
    if (second === 'dsa') {
      return {
        scene: 'compete',
        activity: 'host',
        fromUrl: true,
        arenaTab: 'dsa',
        ...(third ? { arenaItemId: third } : {}),
      }
    }
    return {
      scene: 'compete',
      activity: 'host',
      fromUrl: true,
      arenaTab: 'debugging',
      ...(second === 'debugging' && third ? { arenaItemId: third } : {}),
    }
  }

  if (root === 'labs') {
    if (second === 'map') {
      const zone = third && VALID_ZONES.has(third as LabZoneId) ? (third as LabZoneId) : 'backend'
      return { scene: 'practice', activity: 'lab', fromUrl: true, labView: 'map', labZone: zone }
    }
    if (second === 'progress') {
      return { scene: 'practice', activity: 'lab', fromUrl: true, labView: 'progress' }
    }
    if (second === 'database') {
      return {
        scene: 'practice',
        activity: 'lab',
        fromUrl: true,
        labView: 'workspace',
        labKind: 'database',
        ...(third ? { labItemId: third } : {}),
      }
    }
    if (second === 'dsa') {
      return {
        scene: 'practice',
        activity: 'lab',
        fromUrl: true,
        labView: 'workspace',
        labKind: 'dsa',
        ...(third ? { labSlug: third } : {}),
      }
    }
    if (second === 'python') {
      return {
        scene: 'practice',
        activity: 'lab',
        fromUrl: true,
        labView: 'workspace',
        labKind: 'python-lab',
      }
    }
    if (second === 'workspace' && (third === 'exercise' || third === 'project') && fourth) {
      const itemId = parts[4]
      if (itemId) {
        return {
          scene: 'practice',
          activity: 'lab',
          fromUrl: true,
          labView: 'workspace',
          labKind: third,
          labTechId: fourth,
          labItemId: itemId,
        }
      }
    }
    return { scene: 'practice', activity: 'lab', fromUrl: true, labView: 'entrance' }
  }

  return { scene: 'campus', activity: undefined, fromUrl: false }
}

export function stationBasePath(station: StationId): string {
  switch (station) {
    case 'guide': return '/profile'
    case 'mentor': return '/campus'
    case 'teacher': return '/classroom'
    case 'lab': return '/labs'
    case 'student': return '/reverse-classroom'
    case 'host': return '/arena'
  }
}

export function navigateCampusUrl(path: string, replace = false): void {
  if (window.location.pathname === path) return
  if (replace) window.history.replaceState(null, '', path)
  else window.history.pushState(null, '', path)
  window.dispatchEvent(new Event('codyssey:route'))
}
