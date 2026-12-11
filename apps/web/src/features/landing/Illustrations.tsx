export function MascotLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <div
      className={`relative inline-flex items-center justify-center transition-transform duration-300 ease-out hover:[transform:perspective(260px)_rotateX(10deg)_rotateY(-12deg)_scale(1.06)] ${className}`}
      style={{ transformStyle: 'preserve-3d' }}
    >
      <svg
        viewBox="0 0 68 68"
        className="h-full w-full drop-shadow-[0_4px_4px_rgba(17,17,17,0.22)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="cubeTop3D" x1="16" y1="8" x2="50" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE08C" />
            <stop offset="55%" stopColor="#FDB94E" />
            <stop offset="100%" stopColor="#E69828" />
          </linearGradient>
          <linearGradient id="cubeMint3D" x1="10" y1="22" x2="31" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#BDF5D2" />
            <stop offset="60%" stopColor="#9EE5B8" />
            <stop offset="100%" stopColor="#72C994" />
          </linearGradient>
          <linearGradient id="cubeLav3D" x1="14" y1="36" x2="32" y2="57" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E2D0FD" />
            <stop offset="60%" stopColor="#CBB2FA" />
            <stop offset="100%" stopColor="#A383E3" />
          </linearGradient>
          <linearGradient id="cubeCoral3D" x1="34" y1="26" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF9B91" />
            <stop offset="55%" stopColor="#FF786C" />
            <stop offset="100%" stopColor="#E05246" />
          </linearGradient>
        </defs>

        {/* 3D Extruded Back Depth Layer */}
        <path
          d="M55 23.2L36.3 12.4C35.2 11.8 33.8 11.8 32.7 12.4L14 23.2C12.9 23.8 12.3 25 12.3 26.3V46.2C12.3 47.5 12.9 48.7 14 49.3L32.7 60.1C33.8 60.7 35.2 60.7 36.3 60.1L55 49.3C56.1 48.7 56.7 47.5 56.7 46.2V30.6C56.7 29.2 55.3 28.2 54 28.9L37 38.5C36.1 39 35.5 40 35.5 41V59.5"
          fill="#111111"
          stroke="#111111"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.92"
        />

        {/* Inner 'C' Recess Shadow */}
        <path
          d="M32 32.5L51.5 22L53.5 26.5L35 37L32 32.5Z"
          fill="#E5D6C8"
          stroke="#111111"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Top Amber 3D Facet */}
        <path
          d="M32 7.5L51.5 18.7C52.8 19.4 52.8 21.2 51.5 22L34.5 31.6C33 32.4 31 32.4 29.5 31.6L12.5 22C11.2 21.2 11.2 19.4 12.5 18.7L32 7.5Z"
          fill="url(#cubeTop3D)"
        />
        {/* Top Facet Specular Highlight */}
        <path
          d="M15.5 19.5L31.5 10.3C32 10 32.6 10 33.1 10.3L48.5 19.2"
          stroke="#FFF5D6"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.8"
        />

        {/* Left Mint 3D Facet */}
        <path d="M11 22.8L29.5 33.2L11 43.8V22.8Z" fill="url(#cubeMint3D)" />
        <path d="M13 25.5V40.5" stroke="#E4FCEB" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />

        {/* Bottom-Left Lavender 3D Facet */}
        <path d="M12.5 45.2L31 34.8V56.2L12.5 45.2Z" fill="url(#cubeLav3D)" />

        {/* Right-Bottom Coral 3D Facet */}
        <path
          d="M35.5 34.5L52 25.2C53.2 24.5 54 25.4 54 26.8V44.2C54 45.6 53.2 46.8 52 47.5L35.5 56.8C34.2 57.5 33.5 56.6 33.5 55.2V37.2C33.5 35.8 34.2 35.2 35.5 34.5Z"
          fill="url(#cubeCoral3D)"
        />
        {/* Coral Inner Rim Highlight */}
        <path
          d="M36 36.8L51.5 28.1"
          stroke="#FFD2CE"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.75"
        />

        {/* Thick Isometric Outer Hexagon & Open 'C' Inner Strokes */}
        <path
          d="M52.5 20.2L33.8 9.4C32.7 8.8 31.3 8.8 30.2 9.4L11.5 20.2C10.4 20.8 9.8 22 9.8 23.3V43.2C9.8 44.5 10.4 45.7 11.5 46.3L30.2 57.1C31.3 57.7 32.7 57.7 33.8 57.1L52.5 46.3C53.6 45.7 54.2 44.5 54.2 43.2V27.6C54.2 26.2 52.8 25.2 51.5 25.9L34.5 35.5C33.6 36 33 37 33 38V56.5"
          stroke="#111111"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 21.5L30.5 32.5C31.5 33 32.8 33 33.8 32.5L52.2 21.8"
          stroke="#111111"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 45L31 33.5"
          stroke="#111111"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

export function VoxelBuddy({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Voxel head */}
      <rect x="12" y="4" width="20" height="16" rx="4" fill="#FFD166" stroke="#30251D" strokeWidth="2" />
      <rect x="14" y="4" width="16" height="5" rx="2" fill="#30251D" />
      <rect x="16" y="12" width="3" height="3" rx="1" fill="#30251D" />
      <rect x="25" y="12" width="3" height="3" rx="1" fill="#30251D" />
      {/* Body */}
      <rect x="10" y="20" width="24" height="14" rx="4" fill="#FF675F" stroke="#30251D" strokeWidth="2" />
      {/* Arms */}
      <rect x="4" y="21" width="6" height="10" rx="2.5" fill="#7CE0B8" stroke="#30251D" strokeWidth="1.8" />
      <rect x="34" y="21" width="6" height="10" rx="2.5" fill="#7CE0B8" stroke="#30251D" strokeWidth="1.8" />
      {/* Legs */}
      <rect x="13" y="34" width="6" height="7" rx="2" fill="#3B82F6" stroke="#30251D" strokeWidth="1.8" />
      <rect x="25" y="34" width="6" height="7" rx="2" fill="#3B82F6" stroke="#30251D" strokeWidth="1.8" />
    </svg>
  )
}

export function Classroom3DIllustration() {
  return (
    <svg viewBox="0 0 560 400" className="w-full h-full object-cover" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="skyWall" x1="0" y1="0" x2="560" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF5E9" />
          <stop offset="100%" stopColor="#F8DFCD" />
        </linearGradient>
        <linearGradient id="floorGrad" x1="120" y1="220" x2="460" y2="390" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3D1B8" />
          <stop offset="100%" stopColor="#E6B89A" />
        </linearGradient>
      </defs>

      {/* Room backdrop */}
      <rect width="560" height="400" fill="url(#skyWall)" />
      {/* Isometric floor */}
      <polygon points="0,255 560,210 560,400 0,400" fill="url(#floorGrad)" />
      <line x1="0" y1="255" x2="560" y2="210" stroke="#30251D" strokeWidth="2.5" />

      {/* Floor perspective grid */}
      <g stroke="#30251D" strokeOpacity="0.09" strokeWidth="1.5">
        <line x1="80" y1="248" x2="20" y2="400" />
        <line x1="180" y1="240" x2="150" y2="400" />
        <line x1="280" y1="232" x2="290" y2="400" />
        <line x1="380" y1="224" x2="430" y2="400" />
        <line x1="480" y1="216" x2="560" y2="380" />
        <line x1="0" y1="305" x2="560" y2="265" />
        <line x1="0" y1="360" x2="560" y2="325" />
      </g>

      {/* Window on left wall */}
      <rect x="34" y="56" width="84" height="114" rx="10" fill="#DDF3FF" stroke="#30251D" strokeWidth="2.5" />
      <line x1="76" y1="56" x2="76" y2="170" stroke="#30251D" strokeWidth="2" />
      <line x1="34" y1="113" x2="118" y2="113" stroke="#30251D" strokeWidth="2" />
      <circle cx="55" cy="84" r="10" fill="#FFE082" />

      {/* Main Live Code Board */}
      <rect x="148" y="44" width="294" height="162" rx="14" fill="#191923" stroke="#30251D" strokeWidth="3" />
      <rect x="160" y="56" width="270" height="138" rx="8" fill="#232334" />
      {/* Window controls */}
      <circle cx="176" cy="70" r="4" fill="#FF675F" />
      <circle cx="190" cy="70" r="4" fill="#FFC96D" />
      <circle cx="204" cy="70" r="4" fill="#4ADE80" />
      <rect x="340" y="64" width="76" height="14" rx="7" fill="#32324A" />
      <text x="352" y="74" fill="#A7F3D0" fontSize="8" fontFamily="monospace" fontWeight="bold">SDE LIVE</text>

      {/* Code lines on board */}
      <rect x="176" y="90" width="90" height="8" rx="4" fill="#FF7A70" />
      <rect x="274" y="90" width="60" height="8" rx="4" fill="#FFC96D" />
      <rect x="192" y="108" width="130" height="7" rx="3.5" fill="#93C5FD" />
      <rect x="192" y="124" width="175" height="7" rx="3.5" fill="#A7F3D0" />
      <rect x="192" y="140" width="110" height="7" rx="3.5" fill="#DDD6FE" />
      <rect x="176" y="156" width="68" height="7" rx="3.5" fill="#FF7A70" />
      <rect x="358" y="112" width="56" height="48" rx="8" fill="#2E2E46" stroke="#7CE0B8" strokeWidth="1.5" />
      <path d="M372 138L382 128L392 136L402 122" stroke="#7CE0B8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Prof. Molt AI Tutor (Voxel Character at podium) */}
      <g transform="translate(442, 138)">
        {/* Podium */}
        <rect x="6" y="66" width="64" height="54" rx="8" fill="#FFC96D" stroke="#30251D" strokeWidth="2.5" />
        <rect x="14" y="76" width="48" height="10" rx="4" fill="#FFF8E8" stroke="#30251D" strokeWidth="1.5" />
        {/* Character */}
        <rect x="18" y="10" width="40" height="30" rx="8" fill="#FFF8F0" stroke="#30251D" strokeWidth="2.5" />
        <rect x="22" y="18" width="12" height="10" rx="3" fill="#191923" />
        <rect x="42" y="18" width="12" height="10" rx="3" fill="#191923" />
        <circle cx="28" cy="23" r="2" fill="#7CE0B8" />
        <circle cx="48" cy="23" r="2" fill="#7CE0B8" />
        <rect x="16" y="42" width="44" height="24" rx="6" fill="#FF675F" stroke="#30251D" strokeWidth="2.5" />
        {/* Speech bubble */}
        <rect x="-26" y="-20" width="66" height="24" rx="12" fill="#FFFFFF" stroke="#30251D" strokeWidth="2" />
        <text x="-14" y="-4" fill="#111111" fontSize="9" fontWeight="bold" fontFamily="sans-serif">Prof. Molt</text>
      </g>

      {/* Student Desks Row */}
      {[
        { x: 64, y: 274, shirt: '#7CE0B8', hair: '#30251D' },
        { x: 196, y: 264, shirt: '#A5B4FC', hair: '#4A2C2A' },
        { x: 328, y: 254, shirt: '#FDBA74', hair: '#1F2937' },
      ].map((s, idx) => (
        <g key={idx} transform={`translate(${s.x}, ${s.y})`}>
          {/* Student avatar */}
          <circle cx="42" cy="14" r="14" fill="#FDE6C4" stroke="#30251D" strokeWidth="2.2" />
          <path d="M28 13C28 4 56 4 56 13" fill={s.hair} />
          <rect x="24" y="28" width="36" height="26" rx="8" fill={s.shirt} stroke="#30251D" strokeWidth="2.2" />
          {/* Desk */}
          <rect x="0" y="46" width="88" height="38" rx="8" fill="#FFF8EE" stroke="#30251D" strokeWidth="2.5" />
          {/* Laptop */}
          <polygon points="22,46 66,46 72,26 28,26" fill="#2A2A3C" stroke="#30251D" strokeWidth="2" />
          <circle cx="47" cy="36" r="2.5" fill="#FFC96D" />
        </g>
      ))}
    </svg>
  )
}

export function CampusStripCard({
  title,
  accent,
  variant,
}: {
  title: string
  accent: string
  variant: 'courtyard' | 'lecture' | 'codelab' | 'hackathon' | 'lounge'
}) {
  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl border-2 border-[#111] bg-[#FFF8F0] shadow-[0_6px_0_#111]">
      <svg viewBox="0 0 260 180" className="w-full h-full object-cover" fill="none">
        <rect width="260" height="180" fill={accent} />
        {variant === 'courtyard' && (
          <>
            <polygon points="0,125 260,110 260,180 0,180" fill="#B8EBD0" />
            <rect x="46" y="44" width="168" height="82" rx="12" fill="#FFF8F0" stroke="#30251D" strokeWidth="2.5" />
            <rect x="95" y="72" width="70" height="54" rx="6" fill="#FFC96D" stroke="#30251D" strokeWidth="2" />
            <circle cx="52" cy="134" r="14" fill="#4ADE80" stroke="#30251D" strokeWidth="2" />
            <circle cx="208" cy="128" r="16" fill="#4ADE80" stroke="#30251D" strokeWidth="2" />
            <rect x="116" y="28" width="28" height="16" rx="4" fill="#FF675F" stroke="#30251D" strokeWidth="2" />
          </>
        )}
        {variant === 'lecture' && (
          <>
            <rect x="28" y="22" width="204" height="96" rx="10" fill="#1F2030" stroke="#30251D" strokeWidth="2.5" />
            <rect x="44" y="38" width="90" height="10" rx="5" fill="#FF7A70" />
            <rect x="44" y="56" width="140" height="8" rx="4" fill="#A7F3D0" />
            <rect x="44" y="72" width="110" height="8" rx="4" fill="#FFC96D" />
            <circle cx="66" cy="146" r="14" fill="#FDBA74" stroke="#30251D" strokeWidth="2" />
            <circle cx="130" cy="146" r="14" fill="#A5B4FC" stroke="#30251D" strokeWidth="2" />
            <circle cx="194" cy="146" r="14" fill="#7CE0B8" stroke="#30251D" strokeWidth="2" />
          </>
        )}
        {variant === 'codelab' && (
          <>
            <rect x="24" y="24" width="212" height="132" rx="12" fill="#191923" stroke="#30251D" strokeWidth="2.5" />
            <circle cx="42" cy="40" r="4" fill="#FF675F" />
            <circle cx="54" cy="40" r="4" fill="#FFC96D" />
            <circle cx="66" cy="40" r="4" fill="#4ADE80" />
            <rect x="42" y="58" width="76" height="8" rx="4" fill="#93C5FD" />
            <rect x="42" y="74" width="150" height="8" rx="4" fill="#E5E7EB" />
            <rect x="42" y="90" width="120" height="8" rx="4" fill="#7CE0B8" />
            <rect x="42" y="106" width="166" height="8" rx="4" fill="#DDD6FE" />
            <rect x="172" y="122" width="48" height="20" rx="6" fill="#FF675F" />
          </>
        )}
        {variant === 'hackathon' && (
          <>
            <polygon points="0,120 260,120 260,180 0,180" fill="#FDE6C4" />
            <rect x="34" y="88" width="192" height="46" rx="10" fill="#FFF8F0" stroke="#30251D" strokeWidth="2.5" />
            <rect x="52" y="54" width="46" height="34" rx="6" fill="#232334" stroke="#30251D" strokeWidth="2" />
            <rect x="108" y="54" width="46" height="34" rx="6" fill="#232334" stroke="#30251D" strokeWidth="2" />
            <rect x="164" y="54" width="46" height="34" rx="6" fill="#232334" stroke="#30251D" strokeWidth="2" />
            <rect x="92" y="18" width="76" height="22" rx="11" fill="#FFC96D" stroke="#30251D" strokeWidth="2" />
          </>
        )}
        {variant === 'lounge' && (
          <>
            <rect x="32" y="30" width="196" height="120" rx="14" fill="#FFF8F0" stroke="#30251D" strokeWidth="2.5" />
            <circle cx="88" cy="82" r="22" fill="#E9D8FD" stroke="#30251D" strokeWidth="2" />
            <circle cx="172" cy="82" r="22" fill="#C6F6D5" stroke="#30251D" strokeWidth="2" />
            <path d="M110 82H150" stroke="#30251D" strokeWidth="2.5" strokeDasharray="4 4" />
            <rect x="76" y="118" width="108" height="16" rx="8" fill="#FF675F" stroke="#30251D" strokeWidth="2" />
          </>
        )}
      </svg>
      <div className="absolute bottom-2.5 left-2.5 rounded-full border border-[#30251D] bg-[#FFF8F0]/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#30251D]">
        {title}
      </div>
    </div>
  )
}

export function JourneyIllustration({ step }: { step: 1 | 2 | 3 | 4 }) {
  if (step === 1) {
    return <Classroom3DIllustration />
  }
  if (step === 2) {
    return (
      <svg viewBox="0 0 500 330" className="w-full h-full object-cover" fill="none">
        <rect width="500" height="330" fill="#FFF3E2" />
        <rect x="32" y="28" width="436" height="220" rx="16" fill="#181824" stroke="#111" strokeWidth="3" />
        <circle cx="56" cy="50" r="5" fill="#FF675F" />
        <circle cx="72" cy="50" r="5" fill="#FFC96D" />
        <circle cx="88" cy="50" r="5" fill="#4ADE80" />
        <rect x="56" y="76" width="160" height="12" rx="6" fill="#FFC96D" />
        <rect x="56" y="102" width="240" height="10" rx="5" fill="#93C5FD" />
        <rect x="56" y="124" width="200" height="10" rx="5" fill="#A7F3D0" />
        <rect x="56" y="146" width="265" height="10" rx="5" fill="#DDD6FE" />
        <rect x="56" y="168" width="145" height="10" rx="5" fill="#FF7A70" />
        {/* Mentor webcam tile */}
        <rect x="344" y="72" width="102" height="114" rx="12" fill="#2A2A3D" stroke="#FFC96D" strokeWidth="2.5" />
        <circle cx="395" cy="116" r="22" fill="#FDE6C4" stroke="#111" strokeWidth="2" />
        <rect x="366" y="146" width="58" height="28" rx="8" fill="#7CE0B8" stroke="#111" strokeWidth="2" />
        <rect x="356" y="196" width="78" height="18" rx="9" fill="#FFC96D" />
        {/* Bottom bar */}
        <rect x="32" y="266" width="436" height="40" rx="12" fill="#FFFFFF" stroke="#111" strokeWidth="2.5" />
        <circle cx="58" cy="286" r="8" fill="#4ADE80" />
        <rect x="78" y="281" width="140" height="10" rx="5" fill="#E5E7EB" />
        <rect x="366" y="274" width="84" height="24" rx="12" fill="#FF675F" stroke="#111" strokeWidth="2" />
      </svg>
    )
  }
  if (step === 3) {
    return (
      <svg viewBox="0 0 500 330" className="w-full h-full object-cover" fill="none">
        <rect width="500" height="330" fill="#E9F9F0" />
        {/* Kanban columns */}
        {[
          { x: 26, title: 'SPRINT', color: '#FFC96D', cards: 2 },
          { x: 180, title: 'IN REVIEW', color: '#A5B4FC', cards: 2 },
          { x: 334, title: 'SHIPPED', color: '#7CE0B8', cards: 2 },
        ].map((col, i) => (
          <g key={i}>
            <rect x={col.x} y="28" width="140" height="274" rx="14" fill="#FFFFFF" stroke="#111" strokeWidth="2.5" />
            <rect x={col.x + 14} y="44" width="84" height="22" rx="11" fill={col.color} stroke="#111" strokeWidth="1.8" />
            <rect x={col.x + 14} y="82" width="112" height="78" rx="10" fill="#FFF8F0" stroke="#111" strokeWidth="2" />
            <rect x={col.x + 24} y="96" width="72" height="8" rx="4" fill="#111" />
            <rect x={col.x + 24} y="114" width="90" height="6" rx="3" fill="#9CA3AF" />
            <rect x={col.x + 24} y="128" width="60" height="6" rx="3" fill="#9CA3AF" />
            <rect x={col.x + 14} y="176" width="112" height="78" rx="10" fill="#FFF8F0" stroke="#111" strokeWidth="2" />
            <rect x={col.x + 24} y="190" width="82" height="8" rx="4" fill="#111" />
            <rect x={col.x + 24} y="208" width="66" height="6" rx="3" fill="#9CA3AF" />
          </g>
        ))}
      </svg>
    )
  }
  return <CertificateCardIllustration />
}

export function MacBookTerminalIllustration() {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#FDE8D7] via-[#FFF6EC] to-[#E6F4EE] p-4 sm:p-5">
      {/* MacBook Screen Frame */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-t-2xl rounded-b-md border-[2.5px] border-[#111] bg-[#14141B] shadow-[0_6px_0_#111]">
        {/* Camera Notch + Top Bezel */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#1D1D28] px-3.5 py-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
          </div>
          <span className="font-mono text-[10px] font-semibold text-white/65 truncate">
            codyssey-lab — zsh — 80×24
          </span>
          <span className="rounded bg-[#27C93F]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#4ADE80]">
            LIVE LAB
          </span>
        </div>

        {/* Terminal Body */}
        <div className="flex-1 space-y-2 p-3.5 sm:p-4 font-mono text-[11px] sm:text-xs leading-relaxed text-[#E5E7EB]">
          <div>
            <span className="text-[#4ADE80]">➜</span>{' '}
            <span className="text-[#93C5FD]">~/campus-lab</span>{' '}
            <span className="text-[#FFC96D]">git checkout -b</span> feat/rag-agent
          </div>
          <div className="text-white/60">Switched to a new branch &apos;feat/rag-agent&apos;</div>

          <div className="pt-1">
            <span className="text-[#4ADE80]">➜</span>{' '}
            <span className="text-[#93C5FD]">~/campus-lab</span>{' '}
            <span className="text-[#FF7A70]">cat</span> server/sprint.ts
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-[10.5px] leading-snug">
            <div>
              <span className="text-[#C084FC]">export async function</span>{' '}
              <span className="text-[#FFC96D]">runVirtualLab</span>(cohortId: string) {'{'}
            </div>
            <div className="pl-3 text-[#93C5FD]">
              const sandbox = await Sandbox.boot(cohortId);
            </div>
            <div className="pl-3 text-[#A7F3D0]">
              return sandbox.verify(&quot;tests/api.spec.ts&quot;);
            </div>
            <div>{'}'}</div>
          </div>

          <div className="pt-0.5">
            <span className="text-[#4ADE80]">➜</span>{' '}
            <span className="text-[#93C5FD]">~/campus-lab</span> npm test -- --watch
          </div>
          <div className="flex items-center gap-2 text-[#4ADE80] font-bold">
            <span>✓ 14/14 integration tests passed</span>
            <span className="inline-block h-3.5 w-1.5 animate-pulse bg-[#FFC96D]" />
          </div>
        </div>
      </div>

      {/* MacBook Aluminum Lip */}
      <div className="mx-auto h-3 w-[94%] rounded-b-xl border-2 border-t-0 border-[#111] bg-[#E5E7EB] flex items-center justify-center">
        <div className="h-1 w-12 rounded-full bg-[#9CA3AF]" />
      </div>
    </div>
  )
}

export function ReverseClassroomIllustration() {
  return (
    <svg viewBox="0 0 520 340" className="w-full h-full object-cover" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="revBg" x1="0" y1="0" x2="520" y2="340" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4EDFF" />
          <stop offset="100%" stopColor="#FFEFE2" />
        </linearGradient>
      </defs>
      <rect width="520" height="340" fill="url(#revBg)" />

      {/* Floor */}
      <polygon points="0,245 520,220 520,340 0,340" fill="#E8D8FA" />
      <line x1="0" y1="245" x2="520" y2="220" stroke="#111" strokeWidth="2.5" />

      {/* Student-led Architecture Whiteboard */}
      <rect x="44" y="34" width="290" height="176" rx="14" fill="#FFFFFF" stroke="#111" strokeWidth="3" />
      <rect x="58" y="48" width="262" height="148" rx="8" fill="#FFFDF9" stroke="#111" strokeWidth="1.5" strokeDasharray="5 5" />

      {/* Header pill on whiteboard */}
      <rect x="72" y="60" width="124" height="22" rx="11" fill="#FFC96D" stroke="#111" strokeWidth="1.8" />
      <text x="86" y="74" fill="#111" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">PEER WALKTHROUGH</text>

      {/* Architecture boxes on whiteboard */}
      <rect x="76" y="100" width="66" height="36" rx="8" fill="#C6F6D5" stroke="#111" strokeWidth="2" />
      <text x="89" y="122" fill="#111" fontSize="10" fontWeight="bold" fontFamily="sans-serif">Client</text>

      <path d="M142 118H176" stroke="#111" strokeWidth="2" strokeDasharray="3 3" />
      <rect x="176" y="100" width="66" height="36" rx="8" fill="#DBEAFE" stroke="#111" strokeWidth="2" />
      <text x="193" y="122" fill="#111" fontSize="10" fontWeight="bold" fontFamily="sans-serif">API</text>

      <path d="M242 118H264" stroke="#111" strokeWidth="2" strokeDasharray="3 3" />
      <rect x="264" y="100" width="44" height="36" rx="8" fill="#FDE6C4" stroke="#111" strokeWidth="2" />
      <text x="276" y="122" fill="#111" fontSize="10" fontWeight="bold" fontFamily="sans-serif">DB</text>

      {/* Sticky notes */}
      <rect x="78" y="152" width="54" height="28" rx="4" fill="#FFE082" stroke="#111" strokeWidth="1.5" />
      <rect x="142" y="152" width="54" height="28" rx="4" fill="#FF7A70" stroke="#111" strokeWidth="1.5" />
      <rect x="206" y="152" width="82" height="28" rx="4" fill="#A7F3D0" stroke="#111" strokeWidth="1.5" />

      {/* Student Presenter pointing at board */}
      <g transform="translate(348, 96)">
        <circle cx="34" cy="24" r="18" fill="#FDE6C4" stroke="#111" strokeWidth="2.5" />
        <path d="M16 22C16 8 52 8 52 22" fill="#30251D" />
        <rect x="14" y="44" width="40" height="58" rx="10" fill="#FF675F" stroke="#111" strokeWidth="2.5" />
        {/* Pointing arm */}
        <path d="M14 54L-22 36" stroke="#111" strokeWidth="6" strokeLinecap="round" />
        <path d="M14 54L-22 36" stroke="#FDE6C4" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Listening Mentor & Peers seated */}
      {[
        { x: 94, y: 236, shirt: '#7CE0B8', label: 'Mentor' },
        { x: 214, y: 230, shirt: '#93C5FD', label: 'Peer' },
        { x: 334, y: 224, shirt: '#FFC96D', label: 'Peer' },
      ].map((p, idx) => (
        <g key={idx} transform={`translate(${p.x}, ${p.y})`}>
          <circle cx="28" cy="14" r="14" fill="#FDE6C4" stroke="#111" strokeWidth="2.2" />
          <rect x="10" y="30" width="36" height="32" rx="8" fill={p.shirt} stroke="#111" strokeWidth="2.2" />
          <rect x="0" y="54" width="56" height="22" rx="6" fill="#FFFFFF" stroke="#111" strokeWidth="2" />
        </g>
      ))}

      {/* Floating badge */}
      <rect x="356" y="34" width="130" height="30" rx="15" fill="#FFFFFF" stroke="#111" strokeWidth="2" />
      <circle cx="373" cy="49" r="5" fill="#4ADE80" />
      <text x="385" y="53" fill="#111" fontSize="10" fontWeight="bold" fontFamily="sans-serif">You teach it back</text>
    </svg>
  )
}

export function CodeBattleIllustration() {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#14141D] p-4 sm:p-5 text-white">
      {/* Top Arena Header */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#1F1F2E] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF5A5F] animate-ping" />
          <span className="text-[11px] font-black uppercase tracking-[0.14em] text-[#FFC96D]">
            CODE BATTLE · LIVE
          </span>
        </div>
        <div className="rounded-lg border border-[#FFC96D]/40 bg-[#FFC96D]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#FFC96D]">
          ⏱ 04:32
        </div>
      </div>

      {/* VS Split Arena */}
      <div className="my-3 grid grid-cols-11 items-center gap-2">
        {/* Team Alpha */}
        <div className="col-span-5 rounded-xl border-2 border-[#7CE0B8] bg-[#1C2A27] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#7CE0B8]">TEAM ALPHA</span>
            <span className="font-mono text-[10px] font-bold text-white/80">9/10</span>
          </div>
          <div className="mt-2 space-y-1 font-mono text-[10px] text-white/80">
            <div className="text-[#7CE0B8]">dp[i] = Math.min(...)</div>
            <div className="text-white/60">O(n log n) verified</div>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/40">
            <div className="h-full w-[90%] rounded-full bg-[#4ADE80]" />
          </div>
        </div>

        {/* VS Badge */}
        <div className="col-span-1 flex justify-center">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#111] bg-[#FF675F] text-[10px] font-black text-[#111] shadow-[0_2px_0_#000]">
            VS
          </span>
        </div>

        {/* Team Nova */}
        <div className="col-span-5 rounded-xl border-2 border-[#A5B4FC] bg-[#1F2138] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#A5B4FC]">TEAM NOVA</span>
            <span className="font-mono text-[10px] font-bold text-white/80">8/10</span>
          </div>
          <div className="mt-2 space-y-1 font-mono text-[10px] text-white/80">
            <div className="text-[#A5B4FC]">graph.bfs(startNode)</div>
            <div className="text-white/60">Edge case running...</div>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/40">
            <div className="h-full w-[80%] rounded-full bg-[#A5B4FC]" />
          </div>
        </div>
      </div>

      {/* Bottom Live Leaderboard / XP Strip */}
      <div className="flex items-center justify-between rounded-xl border border-white/15 bg-[#1F1F2E] px-3.5 py-2 text-[11px]">
        <span className="font-bold text-white/80">🏆 Winner Reward: +250 Cohort XP</span>
        <span className="rounded-full bg-[#4ADE80]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#4ADE80]">
          TESTS PASSING
        </span>
      </div>
    </div>
  )
}

export function CertificateCardIllustration() {
  return (
    <div className="relative w-full rounded-2xl border-2 border-[#111] bg-[#FFFDF9] p-6 sm:p-8 shadow-[0_8px_0_#111] text-[#111]">
      <div className="rounded-xl border-2 border-dashed border-[#D9AE63] bg-[#FFF8EE] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#E5D3B3] pb-4">
          <div className="flex items-center gap-2.5">
            <MascotLogo className="w-8 h-8" />
            <div>
              <div className="font-display text-sm font-black tracking-tight">CODYSSEY</div>
              <div className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#684D30]">
                SDE Cohort Program
              </div>
            </div>
          </div>
          <div className="rounded-full border border-[#30251D] bg-[#C6F6D5] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
            Verified
          </div>
        </div>

        <div className="py-5">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#FF5A5F]">
            Certificate of Completion
          </p>
          <h4 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            Aarav Sharma
          </h4>
          <p className="mt-2 text-xs leading-relaxed text-black/70">
            Successfully completed the SDE Cohort Program covering MERN Full-Stack Development,
            Java DSA, Python GenAI, and System Design with team sprint reviews.
          </p>
        </div>

        <div className="flex items-end justify-between border-t border-[#E5D3B3] pt-4">
          <div>
            <div className="font-display text-xs font-bold italic text-[#30251D]">Prof. Molt & Cohort Mentors</div>
            <div className="text-[10px] text-black/55">CODYSSEY 3D Campus</div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#30251D] bg-[#FFC96D] text-xs font-black">
            SDE
          </div>
        </div>
      </div>
    </div>
  )
}
