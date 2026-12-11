# Gameplay architecture

`WalkingPlayer` is the sole writer of the gameplay transform. It consumes keyboard and touch input, advances the kinematic body on a fixed timestep, drives the shared avatar, and derives the camera from the result. Camera rotation has no effect on elevation or collision. World position and interaction candidates are published at a lower rate for the minimap and HUD.

The existing campus and lazy-loaded district scenes share the controller with different floor and overhead queries. Direct navigation and scene transitions initialize it with validated arrival positions. A failed room load leaves the existing campus active. The quest, classroom, coding lab and persistence contracts remain in their existing modules.

The game screens release pointer lock when an activity or menu opens. Movement is paused and key state is cleared. The browser must receive a user gesture before recapturing the pointer. The world map is a separate overlay. The existing orthographic map camera remains an inspection option.

Art is procedural. The shared articulated avatar uses a stride fallback in third person. Dedicated run, jump, crouch, landing and interaction clips, first-person hands, moving props, and audio remain pending. See [physics](PHYSICS_SYSTEM.md), [camera](CAMERA_SYSTEM.md), [controls](CONTROL_SPECIFICATION.md) and [verification](BUILD_STATUS.md).
