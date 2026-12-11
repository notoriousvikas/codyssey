from typing import List, Optional
from fastapi import FastAPI, status
from pydantic import BaseModel, Field, field_validator

app = FastAPI()


class OrderItem(BaseModel):
    sku: str = Field(min_length=1)
    qty: int = Field(ge=1)
    unit_price: float = Field(gt=0)


class OrderIn(BaseModel):
    customer_email: str
    items: List[OrderItem] = Field(min_length=1)
    coupon_code: Optional[str] = None

    @field_validator("customer_email")
    @classmethod
    def check_email(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email address")
        return v


@app.post("/api/orders", status_code=status.HTTP_201_CREATED)
def create_order(order: OrderIn):
    subtotal = sum(i.qty * i.unit_price for i in order.items)
    if order.coupon_code == "CAMPUS10":
        subtotal *= 0.9
    return {
        "customer_email": order.customer_email,
        "item_count": sum(i.qty for i in order.items),
        "total": round(subtotal, 2),
    }
