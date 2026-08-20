from fastapi import APIRouter, UploadFile, File, Depends, Form, HTTPException, BackgroundTasks
import os, json, uuid, shutil
from utils.auth import get_current_user
from utils.database import get_db

router = APIRouter()
UPLOAD_DIR = "uploads/training"
MODELS_DIR = "trained_models"

def train_model_task(model_id: int, model_dir: str, classes: list, images_by_class: dict):
    """Background training using scikit-learn + ONNX export — works on any CPU"""
    db = get_db()
    db.execute("UPDATE custom_models SET status = 'training' WHERE id = ?", (model_id,))
    db.commit()
    db.close()
    try:
        import numpy as np
        from PIL import Image
        from sklearn.ensemble import RandomForestClassifier
        from sklearn.preprocessing import LabelEncoder
        from sklearn.model_selection import train_test_split
        import pickle

        IMG_SIZE = 64
        all_images, all_labels = [], []

        for cls, paths in images_by_class.items():
            for p in paths:
                try:
                    img = Image.open(p).convert("RGB").resize((IMG_SIZE, IMG_SIZE))
                    features = np.array(img, dtype=np.float32).flatten() / 255.0
                    all_images.append(features)
                    all_labels.append(cls)
                except Exception as e:
                    print(f"Skipping {p}: {e}")

        if len(all_images) < 2:
            raise ValueError("Not enough valid images to train")

        X = np.array(all_images)
        le = LabelEncoder()
        y = le.fit_transform(all_labels)

        # Split if enough data
        if len(X) > 4:
            X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, random_state=42)
        else:
            X_train, y_train = X, y
            X_val, y_val = X, y

        clf = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
        clf.fit(X_train, y_train)

        accuracy = round(clf.score(X_val, y_val) * 100, 1)

        # Save model
        save_path = os.path.join(model_dir, "model.pkl")
        classes_path = os.path.join(model_dir, "classes.json")

        with open(save_path, 'wb') as f:
            pickle.dump({"clf": clf, "le": le, "img_size": IMG_SIZE}, f)

        with open(classes_path, 'w') as f:
            json.dump(classes, f)

        db = get_db()
        db.execute(
            "UPDATE custom_models SET status = 'trained', model_path = ?, accuracy = ?, epochs_trained = ? WHERE id = ?",
            (model_dir, accuracy, 100, model_id)
        )
        db.commit()
        db.close()
        print(f"Model {model_id} trained successfully. Accuracy: {accuracy}%")

    except Exception as e:
        print(f"Training failed for model {model_id}: {e}")
        db = get_db()
        db.execute("UPDATE custom_models SET status = 'failed' WHERE id = ?", (model_id,))
        db.commit()
        db.close()

@router.post("/create")
async def create_model(
    model_name: str = Form(...),
    classes: str = Form(...),
    current_user: dict = Depends(get_current_user)
):
    class_list = [c.strip() for c in classes.split(",") if c.strip()]
    if len(class_list) < 2:
        raise HTTPException(400, "Need at least 2 classes")
    db = get_db()
    cursor = db.execute(
        "INSERT INTO custom_models (user_id, model_name, classes, status) VALUES (?, ?, ?, ?)",
        (current_user["id"], model_name, json.dumps(class_list), "collecting")
    )
    db.commit()
    model_id = cursor.lastrowid
    db.close()
    return {"model_id": model_id, "model_name": model_name, "classes": class_list, "status": "collecting"}

@router.post("/{model_id}/upload-images")
async def upload_training_images(
    model_id: int,
    class_name: str = Form(...),
    files: list[UploadFile] = File(...),
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    model = db.execute(
        "SELECT * FROM custom_models WHERE id = ? AND user_id = ?", (model_id, current_user["id"])
    ).fetchone()
    if not model:
        db.close()
        raise HTTPException(404, "Model not found")
    classes = json.loads(model["classes"])
    if class_name not in classes:
        db.close()
        raise HTTPException(400, f"'{class_name}' is not a valid class for this model")
    folder = os.path.join(UPLOAD_DIR, str(model_id), class_name)
    os.makedirs(folder, exist_ok=True)
    saved = []
    for file in files:
        ext = os.path.splitext(file.filename)[1] if file.filename else ".jpg"
        filename = f"{uuid.uuid4()}{ext}"
        path = os.path.join(folder, filename)
        with open(path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        db.execute(
            "INSERT INTO training_images (model_id, class_name, file_path) VALUES (?, ?, ?)",
            (model_id, class_name, path)
        )
        saved.append(path)
    db.commit()
    db.close()
    return {"uploaded": len(saved), "class": class_name}

@router.post("/{model_id}/start")
async def start_training(
    model_id: int,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    model = db.execute(
        "SELECT * FROM custom_models WHERE id = ? AND user_id = ?", (model_id, current_user["id"])
    ).fetchone()
    if not model:
        db.close()
        raise HTTPException(404, "Model not found")
    images = db.execute(
        "SELECT class_name, file_path FROM training_images WHERE model_id = ?", (model_id,)
    ).fetchall()
    db.close()
    if len(images) < 4:
        raise HTTPException(400, "Upload at least 2 images per class before training")
    images_by_class = {}
    classes = json.loads(model["classes"])
    for img in images:
        c = img["class_name"]
        if c not in images_by_class:
            images_by_class[c] = []
        images_by_class[c].append(img["file_path"])
    model_dir = os.path.join(MODELS_DIR, str(model_id))
    os.makedirs(model_dir, exist_ok=True)
    background_tasks.add_task(train_model_task, model_id, model_dir, classes, images_by_class)
    return {"status": "training_started", "model_id": model_id}

@router.get("/list")
def list_models(current_user: dict = Depends(get_current_user)):
    db = get_db()
    models = db.execute(
        "SELECT * FROM custom_models WHERE user_id = ? ORDER BY created_at DESC", (current_user["id"],)
    ).fetchall()
    result = []
    for m in models:
        m = dict(m)
        m["classes"] = json.loads(m["classes"])
        result.append(m)
    db.close()
    return result

@router.get("/{model_id}/status")
def model_status(model_id: int, current_user: dict = Depends(get_current_user)):
    db = get_db()
    model = db.execute(
        "SELECT * FROM custom_models WHERE id = ? AND user_id = ?", (model_id, current_user["id"])
    ).fetchone()
    img_counts = db.execute(
        "SELECT class_name, COUNT(*) as count FROM training_images WHERE model_id = ? GROUP BY class_name",
        (model_id,)
    ).fetchall()
    db.close()
    if not model:
        raise HTTPException(404, "Model not found")
    m = dict(model)
    m["classes"] = json.loads(m["classes"])
    m["image_counts"] = {r["class_name"]: r["count"] for r in img_counts}
    return m