import { campus, pathPoints } from '../../world/config/campus'
import { riverCenterAt } from '../../world/config/river'
import type { Point3 } from '../../world/config/types'
import { cameraOptions } from '../../world/interactions/cameraTargets'
import { useCampusStore } from '../../state/useCampusStore'
import { objectives, roomNpc, roomExit, rooms } from '../../world/interactions/districtScenes'

function mapPosition([x, , z]: Point3) {
  return [50 + 100 * x / campus.dimensions.width, 50 + 100 * z / campus.dimensions.depth] as const
}

function lineStyle(a: Point3, b: Point3) {
  const [x, y] = mapPosition(a)
  const [endX, endY] = mapPosition(b)
  return {
    left: `${x}%`, top: `${y}%`, width: `${Math.hypot(endX - x, endY - y) + 0.4}%`,
    transform: `rotate(${Math.atan2(endY - y, endX - x)}rad)`,
  }
}

const routeLines = campus.connections.flatMap((connection) => {
  const points = pathPoints(connection)
  return points.slice(1).map((point, index) => ({
    key: `${connection.from}-${connection.to}-${index}`,
    className: connection.bridge ? 'map-line map-crossing' : 'map-line',
    style: lineStyle(points[index]!, point),
  }))
})

const riverLines = Array.from({ length: 12 }, (_, index) => {
  const startX = (index / 12 - 0.5) * campus.dimensions.width
  const endX = startX + campus.dimensions.width / 12
  return { key: startX, style: lineStyle([startX, 0, riverCenterAt(startX)], [endX, 0, riverCenterAt(endX)]) }
})

export function CampusMinimap() {
  const target = useCampusStore((state) => state.cameraTarget)
  const setTarget = useCampusStore((state) => state.setCameraTarget)
  const player = useCampusStore((state) => state.mapPlayer)
  const objective = useCampusStore((state) => state.objective)
  const goal = objectives.find(({ id }) => id === objective)
  const scene = player?.scene ?? 'campus'
  const goalPoint = goal && (goal.id === 'guide' ? campus.spawn.guide
    : goal.id === 'plaza' ? campus.plaza.position
    : campus.districts.find(({ id }) => id === goal.target)?.interaction.center)
  const marker = (point: Point3, className: string) => {
    const [left, top] = scene === 'campus' ? mapPosition(point) : [50 + point[0] * 5, 50 + point[2] * 4]
    return <i className={`map-point ${className}`} style={{ left: `${left}%`, top: `${top}%` }} />
  }

  return (
    <aside className="campus-minimap" aria-label="Campus map">
      <div className="minimap-plan" aria-hidden="true">
        {scene === 'campus' ? <>
        {riverLines.map(({ key, style }) => <i key={key} className="map-line map-river" style={style} />)}
        {routeLines.map(({ key, className, style }) => <i key={key} className={className} style={style} />)}
        <span className="minimap-north">N</span>
        {cameraOptions.filter(({ id }) => id !== 'overview').map(({ id }) => {
          const district = campus.districts.find((entry) => entry.id === id)
          const bridge = id === 'west-bridge' || id === 'east-bridge'
          const point = district?.position ?? (bridge ? campus.bridges[id].center
            : id === 'spawn' ? campus.spawn.position : campus.plaza.position)
          const [x, y] = mapPosition(point)
          return (
            <i key={id} className={`map-point${id === 'spawn' ? ' map-spawn' : bridge ? ' map-bridge' : ''}`}
              data-selected={target === id || (target === 'overview' && id === 'plaza')}
              style={{ left: `${x}%`, top: `${y}%`, backgroundColor: district?.accent }} />
          )
        })}
        {goalPoint && marker(goalPoint, 'map-objective')}
        </> : <>{marker(roomNpc, 'map-objective')}{marker(roomExit, 'map-spawn')}</>}
        {player && marker(player.position, 'map-player')}
      </div>
      {player ? <span>{scene === 'campus' ? 'Campus map' : rooms[scene].name}</span> : <label className="field camera-field">
        <span>Camera target</span>
        <select value={target} onChange={(event) => {
          const option = cameraOptions.find(({ id }) => id === event.currentTarget.value)
          if (option) setTarget(option.id)
        }}>
          {cameraOptions.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>}
    </aside>
  )
}
