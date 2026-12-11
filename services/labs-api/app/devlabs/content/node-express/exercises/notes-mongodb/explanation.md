### Solution Walkthrough
Connecting to MongoDB before calling `app.listen` guarantees requests never arrive before the database is ready. Hidden tests verify documents directly inside the `notes` collection.
