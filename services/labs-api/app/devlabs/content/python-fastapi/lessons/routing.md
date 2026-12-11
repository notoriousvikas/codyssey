# Routing with APIRouter

Split endpoints by resource into `app/routers/*.py` using `APIRouter(prefix='/items', tags=['items'])`. Specify explicit `status_code=201` on creation endpoints.