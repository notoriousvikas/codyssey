# CRUD Operations

Full CRUD means handling every lifecycle transition cleanly:
- **Create**: validate payload, persist, return `201` with the created resource.
- **Read**: list with filters, get single by ID (`404` when missing).
- **Update**: allow partial or full updates with validation, return the updated document (`{ new: true, runValidators: true }`).
- **Delete**: remove and return `200`/`204`, or `404` if it did not exist.
