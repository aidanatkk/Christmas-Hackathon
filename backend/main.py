import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from modules.auth.router import router as auth_router
from modules.groups.router import router as groups_router
from modules.draw.router import router as draw_router
from modules.chat.router import router as chat_router
from modules.gifts.router import router as gifts_router

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")],
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(auth_router, prefix="/api/v1")
app.include_router(groups_router, prefix="/api/v1")
app.include_router(draw_router, prefix="/api/v1")
app.include_router(chat_router, prefix="/api/v1")
app.include_router(gifts_router, prefix="/api/v1")

@app.get("/api/v1/health")
def health():
    return {"status": "ok"}
