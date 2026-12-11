# Pydantic Validation

Use `Field(min_length=2, gt=0)` and `@field_validator` to enforce business invariants before your handler executes. Invalid inputs automatically return HTTP `422 Unprocessable Entity`.