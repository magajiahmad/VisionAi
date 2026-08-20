from fastapi import APIRouter, Depends
from utils.auth import get_current_user
from utils.database import get_db

router = APIRouter()

@router.get("/profile")
def get_profile(current_user: dict = Depends(get_current_user)):
    db = get_db()
    detections = db.execute(
        "SELECT COUNT(*) as count FROM detections WHERE user_id = ?", (current_user["id"],)
    ).fetchone()
    models = db.execute(
        "SELECT COUNT(*) as count FROM custom_models WHERE user_id = ?", (current_user["id"],)
    ).fetchone()
    db.close()
    return {
        **current_user,
        "stats": {
            "total_detections": detections["count"],
            "custom_models": models["count"]
        }
    }

@router.get("/detections")
def get_detections(current_user: dict = Depends(get_current_user)):
    db = get_db()
    rows = db.execute(
        "SELECT * FROM detections WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
        (current_user["id"],)
    ).fetchall()
    db.close()
    return [dict(r) for r in rows]