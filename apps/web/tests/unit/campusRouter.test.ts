import { describe, expect, it } from 'vitest'
import {
  isDashboardRoute,
  isLandingRoute,
  mapBackendRouteToCampus,
  parseCampusRoute,
  parseDashboardTab,
} from '../../src/features/edu/campusRouter'

describe('campusRouter', () => {
  it('identifies landing, dashboard, and virtual campus routes', () => {
    expect(isLandingRoute('/')).toBe(true)
    expect(isDashboardRoute('/')).toBe(false)
    expect(isDashboardRoute('/dashboard')).toBe(true)
    expect(isDashboardRoute('/analytics')).toBe(true)
    expect(isDashboardRoute('/reports')).toBe(true)
    expect(isDashboardRoute('/campus')).toBe(false)
    expect(isDashboardRoute('/labs')).toBe(false)
    expect(parseDashboardTab('/analytics')).toBe('analytics')
    expect(parseDashboardTab('/reports')).toBe('reports')
    expect(parseDashboardTab('/dashboard')).toBe('all')
  })

  it('maps backend continue-learning routes to campus routes', () => {
    expect(mapBackendRouteToCampus('/labs/backend')).toBe('/labs/map/backend')
    expect(mapBackendRouteToCampus('/labs/projects')).toBe('/labs/map/fullstack')
    expect(mapBackendRouteToCampus('/arena/two-sum')).toBe('/arena/dsa/two-sum')
    expect(mapBackendRouteToCampus('/reverse-classroom')).toBe('/reverse-classroom')
  })

  it('parses root campus and district routes', () => {
    expect(parseCampusRoute('/')).toEqual({ scene: 'campus', activity: undefined, fromUrl: false })
    expect(parseCampusRoute('/campus')).toEqual({ scene: 'campus', activity: undefined, fromUrl: false })
    expect(parseCampusRoute('/district/practice')).toEqual({
      scene: 'practice',
      activity: undefined,
      fromUrl: true,
    })
  })

  it('parses Labs entrance, map, progress, and workspace routes', () => {
    expect(parseCampusRoute('/labs')).toMatchObject({
      scene: 'practice',
      activity: 'lab',
      labView: 'entrance',
    })
    expect(parseCampusRoute('/labs/map/database')).toMatchObject({
      scene: 'practice',
      activity: 'lab',
      labView: 'map',
      labZone: 'database',
    })
    expect(parseCampusRoute('/labs/workspace/exercise/python-fastapi/catalog-routing')).toMatchObject({
      scene: 'practice',
      activity: 'lab',
      labView: 'workspace',
      labKind: 'exercise',
      labTechId: 'python-fastapi',
      labItemId: 'catalog-routing',
    })
  })

  it('parses Reverse Classroom, Classroom, Arena, and Profile routes', () => {
    expect(parseCampusRoute('/reverse-classroom/rc_123')).toMatchObject({
      scene: 'teach',
      activity: 'student',
      rcSessionId: 'rc_123',
    })
    expect(parseCampusRoute('/classroom/progress')).toMatchObject({
      scene: 'learn',
      activity: 'teacher',
      classroomTab: 'progress',
    })
    expect(parseCampusRoute('/arena/dsa/two-sum')).toMatchObject({
      scene: 'compete',
      activity: 'host',
      arenaTab: 'dsa',
      arenaItemId: 'two-sum',
    })
    expect(parseCampusRoute('/profile')).toMatchObject({
      scene: 'campus',
      activity: 'guide',
    })
  })
})
