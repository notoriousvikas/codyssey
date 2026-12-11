# Modules and npm

Real Node applications are split into small, focused modules rather than one giant file.

## CommonJS (`require` / `module.exports`)
```js
// math.js
function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
module.exports = { clamp };

// index.js
const { clamp } = require("./math");
```

## Good Module Boundaries
- Export a clear, minimal API surface.
- Keep I/O and configuration at the edges; keep business logic in reusable modules.
- In `package.json`, pin compatible semver ranges and define `start` and `test` scripts.
