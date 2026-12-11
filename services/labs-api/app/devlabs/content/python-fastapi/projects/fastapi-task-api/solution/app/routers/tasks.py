from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from app.auth import get_current_user
from app.db import get_conn

router = APIRouter(prefix="/api/tasks", tags=["tasks"])
Status = Literal["todo", "in_progress", "done"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=1)
    status: Status = "todo"


class TaskPatch(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1)
    status: Optional[Status] = None


@router.get("")
def list_tasks(status: Optional[Status] = None, user: dict = Depends(get_current_user)):
    with get_conn() as conn:
        if status:
            rows = conn.execute("SELECT * FROM tasks WHERE user_id = ? AND status = ? ORDER BY id", (user["id"], status)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM tasks WHERE user_id = ? ORDER BY id", (user["id"],)).fetchall()
    return [dict(r) for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_task(body: TaskCreate, user: dict = Depends(get_current_user)):
    with get_conn() as conn:
        cur = conn.execute("INSERT INTO tasks (user_id, title, status) VALUES (?, ?, ?)", (user["id"], body.title.strip(), body.status))
        row = conn.execute("SELECT * FROM tasks WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


@router.patch("/{task_id}")
def update_task(task_id: int, body: TaskPatch, user: dict = Depends(get_current_user)):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Task not found")
        if row["user_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="Forbidden")
        title = body.title.strip() if body.title is not None else row["title"]
        st = body.status if body.status is not None else row["status"]
        conn.execute("UPDATE tasks SET title = ?, status = ? WHERE id = ?", (title, st, task_id))
        updated = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    return dict(updated)


@router.delete("/{task_id}")
def delete_task(task_id: int, user: dict = Depends(get_current_user)):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Task not found")
        if row["user_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="Forbidden")
        conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    return {"deleted": True, "id": task_id}
