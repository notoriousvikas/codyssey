from __future__ import annotations
import copy
import re
from typing import Any, Dict, List, Optional, Tuple
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import settings


COLLECTIONS = [
    "users",
    "labs",
    "lab_modules",
    "coding_problems",
    "test_cases",
    "projects",
    "project_tasks",
    "submissions",
    "execution_sessions",
    "user_progress",
    "achievements",
    "user_achievements",
    "bookmarks",
    "leaderboard_entries",
    "devlab_workspaces",
    "devlab_items",
    "devlab_attempts",
    "devlab_xp_events",
    "devlab_achievements",
    "debug_challenges",
    "debug_submissions",
    "debug_profiles",
    "debug_workspaces",
    "debug_knowledge_base",
    "debug_api_logs",
    "debug_hint_events",
    "reverse_classroom_sessions",
    "reverse_classroom_kb",
    "reverse_classroom_profiles",
    "mentor_conversations",
    "mentor_roadmaps",
]


def _match_filter(doc: Dict[str, Any], filt: Dict[str, Any]) -> bool:
    if not filt:
        return True
    for key, val in filt.items():
        if key == "$or":
            if not any(_match_filter(doc, sub) for sub in val):
                return False
            continue
        doc_val = doc.get(key)
        if isinstance(val, dict):
            for op, target in val.items():
                if op == "$in":
                    if isinstance(doc_val, list):
                        if not any(item in target for item in doc_val):
                            return False
                    elif doc_val not in target:
                        return False
                elif op == "$regex":
                    flags = re.IGNORECASE if val.get("$options") == "i" else 0
                    if not re.search(target, str(doc_val or ""), flags):
                        return False
                elif op == "$gte":
                    if doc_val is None or doc_val < target:
                        return False
                elif op == "$lte":
                    if doc_val is None or doc_val > target:
                        return False
                elif op == "$ne":
                    if doc_val == target:
                        return False
        else:
            if isinstance(doc_val, list) and not isinstance(val, list):
                if val not in doc_val:
                    return False
            elif doc_val != val:
                return False
    return True


class InMemoryCursor:
    def __init__(self, docs: List[Dict[str, Any]]):
        self._docs = docs
        self._skip = 0
        self._limit: Optional[int] = None

    def sort(self, key_or_list: Any, direction: int = 1) -> "InMemoryCursor":
        if isinstance(key_or_list, list):
            for key, dir_ in reversed(key_or_list):
                self._docs.sort(key=lambda d: (d.get(key) is None, d.get(key)), reverse=(dir_ == -1))
        else:
            self._docs.sort(
                key=lambda d: (d.get(key_or_list) is None, d.get(key_or_list)),
                reverse=(direction == -1),
            )
        return self

    def skip(self, n: int) -> "InMemoryCursor":
        self._skip = n
        return self

    def limit(self, n: int) -> "InMemoryCursor":
        self._limit = n
        return self

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        sliced = self._docs[self._skip :]
        cap = self._limit if self._limit is not None else length
        if cap is not None:
            sliced = sliced[:cap]
        return [copy.deepcopy(d) for d in sliced]


class InMemoryCollection:
    def __init__(self, name: str):
        self.name = name
        self._docs: List[Dict[str, Any]] = []

    async def create_index(self, *args: Any, **kwargs: Any) -> str:
        return "in_memory_index"

    async def find_one(self, filt: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        filt = filt or {}
        for d in self._docs:
            if _match_filter(d, filt):
                return copy.deepcopy(d)
        return None

    def find(self, filt: Optional[Dict[str, Any]] = None) -> InMemoryCursor:
        filt = filt or {}
        matched = [copy.deepcopy(d) for d in self._docs if _match_filter(d, filt)]
        return InMemoryCursor(matched)

    async def count_documents(self, filt: Optional[Dict[str, Any]] = None) -> int:
        filt = filt or {}
        return sum(1 for d in self._docs if _match_filter(d, filt))

    async def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        stored = copy.deepcopy(doc)
        self._docs.append(stored)
        return {"inserted_id": stored.get("_id")}

    async def insert_many(self, docs: List[Dict[str, Any]]) -> None:
        for d in docs:
            self._docs.append(copy.deepcopy(d))

    async def update_one(
        self, filt: Dict[str, Any], update: Dict[str, Any], upsert: bool = False
    ) -> Dict[str, int]:
        for idx, d in enumerate(self._docs):
            if _match_filter(d, filt):
                if "$set" in update:
                    d.update(copy.deepcopy(update["$set"]))
                if "$inc" in update:
                    for k, v in update["$inc"].items():
                        d[k] = d.get(k, 0) + v
                if "$addToSet" in update:
                    for k, v in update["$addToSet"].items():
                        arr = d.setdefault(k, [])
                        if v not in arr:
                            arr.append(v)
                self._docs[idx] = d
                return {"matched_count": 1, "modified_count": 1}
        if upsert:
            new_doc = copy.deepcopy(filt)
            if "$set" in update:
                new_doc.update(copy.deepcopy(update["$set"]))
            self._docs.append(new_doc)
            return {"matched_count": 0, "modified_count": 1}
        return {"matched_count": 0, "modified_count": 0}

    async def delete_one(self, filt: Dict[str, Any]) -> Dict[str, int]:
        for idx, d in enumerate(self._docs):
            if _match_filter(d, filt):
                self._docs.pop(idx)
                return {"deleted_count": 1}
        return {"deleted_count": 0}


class InMemoryDatabase:
    def __init__(self):
        self._collections: Dict[str, InMemoryCollection] = {
            name: InMemoryCollection(name) for name in COLLECTIONS
        }

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = InMemoryCollection(name)
        return self._collections[name]


class DatabaseManager:
    client: Optional[AsyncIOMotorClient] = None
    db: Any = None

    async def connect(self) -> None:
        if settings.USE_IN_MEMORY_DB:
            self.db = InMemoryDatabase()
        else:
            self.client = AsyncIOMotorClient(settings.MONGODB_URI)
            self.db = self.client[settings.MONGODB_DB_NAME]
            await self.ensure_indexes()

    async def disconnect(self) -> None:
        if self.client is not None:
            self.client.close()
            self.client = None

    async def ensure_indexes(self) -> None:
        if self.db is None:
            return
        from pymongo.errors import PyMongoError

        index_specs = [
            ("users", "email", {"unique": True, "sparse": True}),
            ("users", "username", {"unique": True, "sparse": True}),
            ("coding_problems", "slug", {"unique": True}),
            ("coding_problems", [("difficulty", 1), ("topics", 1)], {}),
            ("test_cases", "problem_id", {}),
            ("submissions", [("user_id", 1), ("problem_id", 1), ("created_at", -1)], {}),
            ("bookmarks", [("user_id", 1), ("problem_id", 1)], {"unique": True}),
            ("user_progress", "user_id", {"unique": True}),
            ("leaderboard_entries", [("xp", -1)], {}),
            ("debug_challenges", "id", {"unique": True}),
            ("debug_challenges", [("technology", 1), ("difficulty", 1), ("mistake_category", 1)], {}),
            ("debug_submissions", [("student_id", 1), ("timestamp", -1)], {}),
            ("debug_submissions", [("student_id", 1), ("challenge_id", 1)], {}),
            ("debug_profiles", "student_id", {"unique": True}),
            ("debug_workspaces", [("student_id", 1), ("challenge_id", 1)], {"unique": True}),
            ("debug_knowledge_base", "id", {"unique": True}),
            ("debug_knowledge_base", [("technology", 1), ("doc_type", 1)], {}),
            ("debug_api_logs", [("timestamp", -1)], {}),
            ("debug_api_logs", "correlation_id", {}),
            ("debug_hint_events", [("student_id", 1), ("timestamp", -1)], {}),
            ("reverse_classroom_sessions", "id", {"unique": True}),
            ("reverse_classroom_sessions", [("student_id", 1), ("updated_at", -1)], {}),
            ("reverse_classroom_kb", "id", {"unique": True}),
            ("reverse_classroom_kb", [("subject", 1), ("topic", 1)], {}),
            ("reverse_classroom_profiles", "student_id", {"unique": True}),
            ("mentor_conversations", "user_id", {"unique": True}),
            ("mentor_roadmaps", "user_id", {"unique": True}),
        ]
        for coll, keys, opts in index_specs:
            try:
                await self.db[coll].create_index(keys, **opts)
            except PyMongoError:
                pass


db_manager = DatabaseManager()


def get_db() -> Any:
    return db_manager.db
