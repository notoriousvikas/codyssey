from fastapi import FastAPI

app = FastAPI(title="Campus FastAPI", version="1.0.0")


@app.get("/health")
def health():
    return {"status": "ok", "service": "campus-fastapi"}


@app.get("/info")
def info():
    return {"title": app.title, "version": app.version}
