# Environment Variables & 12-Factor Configuration

Configuration that varies between environments (`PORT`, `MONGODB_URI`, `JWT_SECRET`, `LOG_LEVEL`) belongs in environment variables, never hardcoded in source files.

Parse and validate all required env vars once in `config/env.js` at startup so misconfigurations fail fast with a clear message.
