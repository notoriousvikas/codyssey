import { Block, Disc, blockout } from '../greybox/forms'
import { Lantern, WayfindingLabel } from '../greybox/Markers'
import { Avatar } from '../player/Avatar'
import { roomNpc, rooms } from '../interactions/districtScenes'
import type { DistrictId } from '../config/types'

export default function DistrictRoom({ id }: { id: DistrictId }) {
  const room = rooms[id]
  const open = id === 'compete'
  return <group name={room.name}>
    <Block at={[0, -0.1, 0]} size={[18.5, 0.36, 23]} color={id === 'teach' ? '#a7976c' : open ? '#94795b' : '#806049'} />
    {Array.from({ length: 11 }, (_, i) => (
      <Block key={i} at={[0, 0.082, -10 + i * 2]} size={[18, 0.006, 0.035]} color="#55483e" castShadow={false} />
    ))}
    {!open && <>
      <Block at={[0, 4.22, 0]} size={[18.2, 0.16, 22]} color="#675346" castShadow={false} />
      {[-8, -4, 0, 4, 8].map((z) => <Block key={z} at={[0, 3.99, z]} size={[18, 0.28, 0.33]}
        color={blockout.darkTimber} castShadow={false} />)}
      <Block at={[0, 2, -11.3]} size={[18.2, 4, 0.32]} color="#ccb997" />
      {[-8.9, 8.9].map((x) => <group key={x}>
        <Block at={[x, 1, 0]} size={[0.25, 2, 22]} color={blockout.wall} />
        {[-10, -5, 0, 5, 10].map((z) => <Block key={z} at={[x, 2, z]} size={[0.42, 4, 0.42]} color={blockout.darkTimber} />)}
        <Block at={[x, 3.9, 0]} size={[0.5, 0.35, 22]} color={blockout.darkTimber} />
      </group>)}
      {[-7, -4, 4, 7].map((x) => <Block key={x} at={[x, 2, -11.08]} size={[0.2, 4, 0.19]} color={blockout.darkTimber} />)}
      <Block at={[0, 3.9, -11]} size={[18, 0.32, 0.48]} color={blockout.darkTimber} />
      <Block at={[0, 2.41, -10.55]} size={[17.2, 0.32, 0.48]} color={blockout.darkTimber} />
    </>}
    {open && <>
      <Disc at={[0, 0.089, -0.2]} radius={7.6} thickness={0.02} sides={8} color="#b5875e" />
      <Disc at={[0, 0.105, -0.2]} radius={2.4} thickness={0.02} sides={8} color="#d0a970" />
      {[-8.3, 8.3].map((x) => <group key={x}>
        <Block at={[x, 0.64, 0]} size={[0.34, 1.3, 18]} color={blockout.timber} />
        <Block at={[x, 2.1, -5]} size={[0.25, 2.9, 0.25]} color={blockout.darkTimber} />
        <Block at={[x, 2.4, -4.8]} size={[0.18, 1.1, 0.9]} color={room.accent} />
      </group>)}
    </>}
    {id === 'teach' && [ -7.4, 7.4 ].map((x) => <group key={x}>
      <Block at={[x, 0.09, -7]} size={[2.4, 0.05, 4.0]} color="#c7b78e" />
      <Block at={[x, 0.32, -7.4]} size={[0.72, 0.4, 0.95]} color="#7e8372" rotation={[0, 0.54, 0]} />
    </group>)}
    {id === 'learn' && [-6.8, 6.8].map((x) => <group key={x}>
      <Block at={[x, 1.3, -10.1]} size={[2.25, 2.6, 0.63]} color={blockout.timber} />
      {[0.8, 1.45, 2.05].map((y) => <Block key={y} at={[x, y, -9.76]} size={[1.85, 0.33, 0.06]} color={room.accent} />)}
    </group>)}
    <Block at={[0, 0.14, -8.7]} size={[11, 0.28, 2.9]} color={blockout.darkTimber} />
    <Block at={[0, 0.09, -7.53]} size={[3.6, 0.18, 0.55]} color={blockout.timber} />
    {[-7.8, 7.8].map((x) => <Block key={x} at={[x, 3.95, -5]} size={[0.24, 0.32, 10]} color={blockout.darkTimber} />)}
    <Block at={[0, 2.1, -9]} size={[6.8, 2.1, 0.24]} color={blockout.roofEdge} />
    <Block at={[0, 2.1, -8.85]} size={[6.4, 1.76, 0.06]} color={room.accent} />
    <WayfindingLabel at={[0, 3.8, -8.7]} name={id === 'learn' ? 'Concept board' : id === 'practice' ? 'Debugging lab' : id === 'teach' ? 'Explanation board' : 'Challenge desk'} accent={room.accent} width={6} />
    {[-5.2, 5.2].flatMap((x) => [-3, 0, 3, 6].map((z) => <group key={`${x}-${z}`}>
      <Block at={[x, 0.38, z]} size={[3.1, 0.62, 1.05]} color={id === 'teach' ? '#706a52' : blockout.timber} />
      {id === 'practice' && <Block at={[x, 0.95, z]} size={[1.3, 0.65, 0.16]} color={room.accent} />}
    </group>))}
    <Lantern at={[-7.8, 0, -7]} /><Lantern at={[7.8, 0, -7]} />
    <Lantern at={[-7.8, 0, 8]} /><Lantern at={[7.8, 0, 8]} />
    <Avatar at={roomNpc} color={room.accent} />
    <Block at={[0, 0.1, 10.65]} size={[3, 0.07, 1.2]} color={room.accent} />
  </group>
}
