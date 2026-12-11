import { parseCampusRoute } from '../campusRouter'
import DebuggingDuelsPanel from './DebuggingDuelsPanel'
import WrestleManiaContestPanel from './WrestleManiaContestPanel'

export default function ArenaBattlePanel() {
  const route = parseCampusRoute()
  if (window.location.pathname.startsWith('/arena/debugging') || (route.arenaTab === 'debugging' && route.arenaItemId)) {
    return <DebuggingDuelsPanel />
  }
  return <WrestleManiaContestPanel />
}
