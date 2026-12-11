import os
import sqlite3
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field

app = FastAPI()
DB_PATH = os.getenv("SQLITE_PATH", "books.db")


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS books (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, author TEXT NOT NULL)"
        )


init_db()


class BookIn(BaseModel):
    title: str = Field(min_length=1)
    author: str = Field(min_length=1)


@app.post("/api/books", status_code=status.HTTP_201_CREATED)
def create_book(book: BookIn):
    with get_conn() as conn:
        cur = conn.execute("INSERT INTO books (title, author) VALUES (?, ?)", (book.title.strip(), book.author.strip()))
        row = conn.execute("SELECT * FROM books WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


@app.get("/api/books")
def list_books():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM books ORDER BY id").fetchall()
    return [dict(r) for r in rows]


@app.get("/api/books/{book_id}")
def get_book(book_id: int):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Book not found")
    return dict(row)


@app.put("/api/books/{book_id}")
def update_book(book_id: int, book: BookIn):
    with get_conn() as conn:
        cur = conn.execute("UPDATE books SET title = ?, author = ? WHERE id = ?", (book.title.strip(), book.author.strip(), book_id))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Book not found")
        row = conn.execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
    return dict(row)


@app.delete("/api/books/{book_id}")
def delete_book(book_id: int):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM books WHERE id = ?", (book_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Book not found")
    return {"deleted": True, "id": book_id}
