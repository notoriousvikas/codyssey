# Physics system

The former walker snapped Y to the ground on every frame. The controller now keeps horizontal velocity, vertical velocity, grounded state, crouch state and a last safe ground point. The simulation runs at 120 Hz with at most 67 ms accumulated from one rendered frame.

The humanoid footprint has a 0.34-unit radius and 1.8-unit standing height. At approximately one unit per metre, walk, sprint and crouch are 2.35, 5.35 and 1.12 units/s. Gravity is 9.81 units/s². Jump height is approximately 0.49 units. Ground snap is 0.18 units and maximum automatic step height is 0.29 units. A terrain grade check rejects continuous steep rises. A short flat-tread probe distinguishes step edges from slopes.

Scene queries distinguish walkable terrain, bridge decks, thresholds and indoor floors from solid landmark bounds, Torii posts, the Core, furniture, tree trunks, NPC clearances, world edges and the river. Axis-separated collision allows wall sliding. Indoor overhead clearance limits jumping and standing. Invalid falls restore the last valid ground point.

Rapier's character controller is a candidate for more complex geometry or contact requirements. The existing height profiles and static obstacle footprints were sufficient for this one-player prototype, so a general rigid-body engine and full 3D capsule casts were deferred. Overhang coverage is limited to configured indoor geometry. [Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/)
