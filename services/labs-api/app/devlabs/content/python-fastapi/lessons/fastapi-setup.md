# FastAPI Setup

```python
from fastapi import FastAPI
app = FastAPI(title='Campus API', version='1.0.0')

@app.get('/health')
def health():
    return {'status': 'ok'}
```
Keep your app factory clean in `app/main.py` and mount sub-routers with `app.include_router(...)`.