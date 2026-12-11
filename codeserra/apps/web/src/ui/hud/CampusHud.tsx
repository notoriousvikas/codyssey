import { Compass } from 'lucide-react'
import { useCampusStore } from '../../state/useCampusStore'
import { getGraphicsPreset } from '../../world/config/graphics'

export function CampusHud() {
  const graphics = useCampusStore((state) => state.graphicsPreset)
  const setGraphics = useCampusStore((state) => state.setGraphicsPreset)

  return (
    <header className="campus-header">
      <div className="campus-brand">
        <Compass aria-hidden="true" size={24} strokeWidth={1.5} />
        <div>
          <p className="wordmark">CODYSSEY</p>
          <h1>Knowledge Campus</h1>
        </div>
      </div>
      <label className="field graphics-field">
        <span>Graphics</span>
        <select value={graphics} onChange={(event) => setGraphics(getGraphicsPreset(event.currentTarget.value))}>
          <option value="low">Low</option>
          <option value="balanced">Balanced</option>
          <option value="high">High</option>
        </select>
      </label>
    </header>
  )
}
