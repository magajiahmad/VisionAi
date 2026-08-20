from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr
from utils.database import get_db
from utils.auth import hash_password, verify_password, create_access_token

router = APIRouter()

class SignupRequest(BaseModel):
    username: str
    email: str
    password: str
    full_name: str = ""

class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/signup")
def signup(req: SignupRequest):
    db = get_db()
    existing = db.execute(
        "SELECT id FROM users WHERE email = ? OR username = ?",
        (req.email, req.username)
    ).fetchone()
    if existing:
        db.close()
        raise HTTPException(status_code=400, detail="Email or username already exists")
    hashed = hash_password(req.password)
    cursor = db.execute(
        "INSERT INTO users (username, email, hashed_password, full_name) VALUES (?, ?, ?, ?)",
        (req.username, req.email, hashed, req.full_name)
    )
    db.commit()
    user_id = cursor.lastrowid
    db.close()
    token = create_access_token({"sub": str(user_id)})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user_id, "username": req.username, "email": req.email, "full_name": req.full_name}
    }

@router.post("/login")
def login(req: LoginRequest):
    db = get_db()
    user = db.execute("SELECT * FROM users WHERE email = ?", (req.email,)).fetchone()
    db.close()
    if not user or not verify_password(req.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token({"sub": str(user["id"])})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user["id"], "username": user["username"], "email": user["email"], "full_name": user["full_name"]}
    }

@router.get("/me")
def me(credentials=None):
    from utils.auth import get_current_user
    from fastapi import Depends
    # handled via dependency in route
    pass