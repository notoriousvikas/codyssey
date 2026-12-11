# Camera system

A perspective camera replaces the high orthographic gameplay camera. It starts at 1.65 units above the feet, with a 70° vertical field of view, a 0.065 near plane and a 260-unit far plane. The crouch eye height is 1.05 units. World up remains +Y. Yaw wraps continuously and pitch is clamped to about 87° in each direction.

Pointer lock captures relative mouse deltas after a click. Mouse and touch drag can rotate without capture. Separate sensitivity settings and vertical inversion are persisted. Walking camera motion is optional and disabled by reduced motion. Eye and shoulder offsets use presentation smoothing while camera aim responds immediately.

Third person keeps the same player transform and aim. The shoulder offset retracts against the scene floor and obstacle queries and eases outward when clear. This is a sampled obstruction check. First person hides the local avatar mesh from the eye camera.

Nearby targets must align with the camera-centred interaction ray during free look and pass scene obstruction checks. Direct navigation provides a proximity interaction alternative before look capture. [Pointer Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API)
