# Codyssey — Advanced Interactive Coding Labs Platform

A full-stack interactive coding labs platform built with **React + TypeScript + Vite + Monaco Editor**, **Python + FastAPI**, **MongoDB**, and an **isolated code execution sandbox**.

## Architecture

- `frontend/` — React + TypeScript + Tailwind CSS + Monaco Editor SPA
- `backend/` — FastAPI REST API (`/api/v1/*`), Pydantic schemas, service & repository layers, MongoDB (Motor) integration
- `sandbox/` — Isolated code execution microservice (never executes student code inside the FastAPI API server)
- `docker-compose.yml` — MongoDB, Sandbox, Backend, and Frontend orchestration

## Quick Start (Local Development)

### 1. Start the Isolated Execution Sandbox
```bash
cd lab/sandbox
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001
```

### 2. Start the FastAPI Backend
```bash
cd lab/backend
pip install -r requirements.txt
# Set USE_IN_MEMORY_DB=true if MongoDB is not running locally, or configure MONGODB_URI
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Start the Frontend
```bash
cd lab/frontend
npm install
npm run dev
```
