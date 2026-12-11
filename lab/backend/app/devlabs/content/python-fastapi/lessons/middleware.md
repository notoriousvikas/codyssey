# Middleware in FastAPI

```python
@app.middleware('http')
async def add_timing(request, call_next):
    t0 = time.perf_counter()
    response = await call_next(request)
    response.headers['X-Process-Time-Ms'] = f'{(time.perf_counter()-t0)*1000:.2f}'
    return response
```