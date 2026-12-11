# Exercise 5 — Database Integration (MongoDB)

Connect your Express application to a real MongoDB instance using Mongoose (`process.env.MONGODB_URI`).

## Requirements
1. Define `models/Note.js` with `title` (required String), `body` (String, default `""`), and `timestamps: true`.
2. In `server.js`, connect to `process.env.MONGODB_URI` and implement:
   - `POST /api/notes` -> validates `title`, saves to MongoDB, returns `201` with the document.
   - `GET /api/notes` -> returns `200` with all notes from MongoDB.
   - `DELETE /api/notes/:id` -> deletes the note from MongoDB (`200` `{ deleted: true }`), or `404` if not found / invalid ID.
