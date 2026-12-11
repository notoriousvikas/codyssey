from typing import Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/items", tags=["items"])


class ItemIn(BaseModel):
    name: str = Field(min_length=1)
    category: str = "general"
    price: float = Field(ge=0)


_items: list[dict] = []
_seq = 1


@router.post("", status_code=status.HTTP_201_CREATED)
def create_item(payload: ItemIn):
    global _seq
    item = {"id": _seq, **payload.model_dump()}
    _seq += 1
    _items.append(item)
    return item


@router.get("")
def list_items(category: Optional[str] = None, max_price: Optional[float] = None, limit: int = 50):
    res = _items
    if category is not None:
        res = [i for i in res if i["category"] == category]
    if max_price is not None:
        res = [i for i in res if i["price"] <= max_price]
    return res[: max(0, limit)]


@router.get("/{item_id}")
def get_item(item_id: int):
    for i in _items:
        if i["id"] == item_id:
            return i
    raise HTTPException(status_code=404, detail="Item not found")
