import { campus } from '../config/campus'
import { arrivalLanterns } from '../config/landscape'
import { Beam, Block, Disc, blockout } from './forms'
import { Lantern, Signpost, WayfindingLabel } from './Markers'

export function ArrivalCourt() {
  const { gate, spawn } = campus
  const { position, opening, height } = gate
  const post = opening / 2 + 0.48
  const eave = post + 2

  return (
    <group name="Southern arrival">
      <Block size={[gate.courtyard.width, 0.065, gate.courtyard.depth]} at={gate.courtyard.position}
        color="#b6a382" castShadow={false} />
      <group position={[...position]} name="Torii">
        {[-1, 1].map((side) => (
          <group key={side}>
            <Block size={[1.5, 0.42, 1.5]} at={[side * post, 0.21, 0]} color={blockout.stoneEdge} />
            <Beam start={[side * post, 0.31, 0]} end={[side * (post - 0.31), height - 0.78, 0]}
              width={0.84} depth={0.84} color={blockout.vermilion} />
            <Beam start={[side * (post - 0.35), height - 0.48, 0]} end={[side * eave, height + 0.04, 0]}
              width={1.02} depth={0.38} color={blockout.roofEdge} />
          </group>
        ))}
        <Block size={[2 * post + 0.32, 0.5, 0.66]} at={[0, height - 2.27, 0]} color={blockout.vermilion} />
        <Block size={[2 * post + 1.5, 0.71, 0.9]} at={[0, height - 0.78, 0]} color={blockout.vermilion} />
        <Block size={[2 * post, 0.38, 1.02]} at={[0, height - 0.48, 0]} color={blockout.roofEdge} />
        <Block size={[0.72, 1.15, 0.55]} at={[0, height - 1.56, 0]} color={blockout.darkTimber} />
      </group>
      {arrivalLanterns.map((at) => <Lantern key={at.join()} at={at} />)}
      <Disc at={[spawn.position[0], 0.058, spawn.position[2]]} radius={0.7} thickness={0.025} color="#87d0c7" sides={16} />
      <WayfindingLabel at={[spawn.guide[0] + 1.4, 2.7, spawn.guide[2]]} name="Guide" accent="#ded0a8" width={6} />
      <Signpost at={[-5.7, 0, 35.5]} accent="#b1cabe" rotationY={-0.36} />
    </group>
  )
}
