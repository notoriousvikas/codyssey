# Request Validation

Never assume `req.body` has the right types or fields. Validate at the API boundary before touching your database.

Return `400` or `422` with structured, field-level error messages so clients know exactly what to fix:
```json
{ "error": "Validation failed", "details": [{ "field": "email", "message": "Must be a valid email" }] }
```
