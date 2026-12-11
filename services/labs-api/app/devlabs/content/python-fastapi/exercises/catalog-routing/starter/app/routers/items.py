from fastapi import APIRouter

router = APIRouter(prefix='/api/items', tags=['items'])
# Implement POST /, GET /, GET /{item_id}
