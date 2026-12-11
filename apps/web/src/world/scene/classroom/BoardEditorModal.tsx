import { useEffect, useState } from 'react'
import type { DistrictId } from '../../config/types'
import { useCampusStore } from '../../../state/useCampusStore'
import { unlockView } from '../../player/lookInput'

const DEFAULT_PROMPTS: Record<DistrictId, string> = {
  learn: 'scores = [84, 91, 76, 95, 88]\nfor idx in range(len(scores)):\n    print(idx, scores[idx])',
  practice: 'def last_item(items):\n    return items[len(items) - 1]',
  teach: 'Counting starts at 0, not 1.\nFor a 4-item list, valid indices are 0, 1, 2, 3.',
  compete: 'Task: Deterministic Sliding Window\nConstraints: O(n) time, O(1) space',
}

export function BoardEditorModal({ room, onClose }: { room: DistrictId; onClose: () => void }) {
  const savedText = useCampusStore((s) => s.boardText[room])
  const setBoardText = useCampusStore((s) => s.setBoardText)
  const [draft, setDraft] = useState(savedText ?? DEFAULT_PROMPTS[room])

  useEffect(() => {
    unlockView()
  }, [])

  return (
    <div className="viewport-message gameplay-panel" role="dialog" aria-label="Edit classroom board" style={{ maxWidth: '520px' }}>
      <h2 style={{ margin: '0 0 0.4rem' }}>Edit Classroom Board</h2>
      <p style={{ margin: '0 0 0.65rem', fontSize: '0.85rem', opacity: 0.85 }}>
        Write notes, code, or diagrams to display live on the 3D board.
      </p>
      <textarea
        aria-label="Board text"
        rows={6}
        value={draft}
        onChange={(e) => setDraft(e.currentTarget.value)}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: '0.6rem',
          borderRadius: '8px',
          border: '1px solid rgba(255,255,255,0.22)',
          background: 'rgba(12, 18, 20, 0.9)',
          color: '#f2efe9',
          fontFamily: 'Consolas, monospace',
          fontSize: '0.88rem',
          marginBottom: '0.75rem',
        }}
      />
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={() => {
            setBoardText(room, '')
            onClose()
          }}
        >
          Reset Default
        </button>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="action-button"
          onClick={() => {
            setBoardText(room, draft)
            onClose()
          }}
        >
          Apply to Board
        </button>
      </div>
    </div>
  )
}
