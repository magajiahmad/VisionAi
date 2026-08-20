from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from routers import auth, detect, train, users, evaluate
from utils.database import init_db

app = FastAPI(title="VisionAI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("uploads", exist_ok=True)
os.makedirs("trained_models", exist_ok=True)
os.makedirs("uploads/evaluation", exist_ok=True)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.on_event("startup")
async def startup():
    init_db()

app.include_router(auth.router,     prefix="/api/auth",     tags=["auth"])
app.include_router(users.router,    prefix="/api/users",    tags=["users"])
app.include_router(detect.router,   prefix="/api/detect",   tags=["detection"])
app.include_router(train.router,    prefix="/api/train",    tags=["training"])
app.include_router(evaluate.router, prefix="/api/evaluate", tags=["evaluation"])

@app.get("/api/health")
def health():
    return {"status": "ok", "message": "VisionAI Backend Running"}