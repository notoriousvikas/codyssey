# SQLite-Backed CRUD API

Persist books in a real SQLite database (`sqlite3`) in `app/main.py`.

## Endpoints
- `POST /api/books` (`{ title, author }`) -> `201`
- `GET /api/books` -> `200` list of books
- `GET /api/books/{book_id}` -> `200` or `404`
- `PUT /api/books/{book_id}` -> `200` updated book or `404`
- `DELETE /api/books/{book_id}` -> `200` `{ "deleted": true }` or `404`