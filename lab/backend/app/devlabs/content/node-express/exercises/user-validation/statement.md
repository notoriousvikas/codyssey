# Request Validation

Validate incoming payloads at the boundary before creating records.

## Endpoint: `POST /api/users`
Rules:
- `name`: string, trimmed length >= 2
- `email`: string matching a basic email format (`something@domain.tld`)
- `age`: integer between 13 and 120 inclusive

If any rule fails, return **422** with:
```json
{ "error": "Validation failed", "details": [{ "field": "email", "message": "..." }] }
```
If valid, return **201** with `{ id, name, email, age }` (trimmed `name`, lowercased `email`).
