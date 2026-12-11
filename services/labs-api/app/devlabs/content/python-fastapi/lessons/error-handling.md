# Error Handling

Raise `HTTPException` for simple cases, or define custom domain exceptions (e.g., `DomainError`) with `@app.exception_handler(DomainError)` for uniform error envelopes across the whole API.