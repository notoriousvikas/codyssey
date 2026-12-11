export function StudentAvatar({
  mood = 'curious',
  size = 'md',
}: {
  mood?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  return (
    <div
      className={`edu-avatar edu-avatar-${size} edu-mood-${mood}`}
      title={`AI Student (${mood})`}
    >
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="32" fill="#172724" />
        <path d="M12 60c2-11 10-16 20-16s18 5 20 16" fill="#358a89" />
        <rect x="27" y="38" width="10" height="8" rx="4" fill="#e2b494" />
        <circle cx="32" cy="28" r="13" fill="#edc4a6" />
        <path
          d="M19 26c0-9 6-14 14-14 7 0 12 4 12 12-3-3-7-4-12-4-6 0-10 2-14 6z"
          fill="#1b2625"
        />
        <rect x="21" y="24" width="9" height="7" rx="2" fill="none" stroke="#e4bf84" strokeWidth="1.5" />
        <rect x="34" y="24" width="9" height="7" rx="2" fill="none" stroke="#e4bf84" strokeWidth="1.5" />
        <line x1="30" y1="27" x2="34" y2="27" stroke="#e4bf84" strokeWidth="1.5" />
        <circle cx="25.5" cy="27.5" r="1.4" fill="#0f172a" />
        <circle cx="38.5" cy="27.5" r="1.4" fill="#0f172a" />
        {mood === 'confused' && (
          <>
            <path d="M22 22l6-1" stroke="#1b2625" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M35 20l6 2" stroke="#1b2625" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M28 35c2-1 6-1 8 0" stroke="#7c2d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </>
        )}
        {mood === 'aha' && (
          <path d="M27 34c2 3 8 3 10 0" stroke="#7c2d12" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        )}
        {mood === 'silly' && (
          <path d="M27 34c3 2 7 2 9-1" stroke="#7c2d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        )}
        {(mood === 'curious' || mood === 'challenging' || !['confused', 'aha', 'silly'].includes(mood)) && (
          <path d="M28 34.5c2.5 1.8 5.5 1.8 8 0" stroke="#7c2d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        )}
      </svg>
    </div>
  )
}
