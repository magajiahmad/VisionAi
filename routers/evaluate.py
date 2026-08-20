from fastapi import APIRouter, UploadFile, File, Depends, Form, HTTPException
from fastapi.responses import JSONResponse
import os, json, uuid, shutil
from utils.auth import get_current_user
from models.detector import run_detection

router = APIRouter()
UPLOAD_DIR = "uploads/evaluation"

@router.post("/run")
async def run_evaluation(
    files: list[UploadFile] = File(...),
    labels: str = Form(...),        # JSON: {"filename": "true_label", ...}
    confidence: float = Form(0.5),
    model_id: int = Form(None),
    current_user: dict = Depends(get_current_user)
):
    """
    Run evaluation on a set of labeled test images.
    Computes Precision, Recall, F1-Score per class and overall.
    labels: JSON string mapping filename -> true label
    """
    try:
        label_map = json.loads(labels)
    except Exception:
        raise HTTPException(400, "Invalid labels JSON format")

    # Save uploaded files
    session_id = str(uuid.uuid4())
    folder = os.path.join(UPLOAD_DIR, session_id)
    os.makedirs(folder, exist_ok=True)

    saved_files = {}
    for file in files:
        path = os.path.join(folder, file.filename)
        with open(path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        saved_files[file.filename] = path

    # Get model path if custom model selected
    model_path = None
    model_used = "COCO SSD MobileNet V2"
    if model_id:
        from utils.database import get_db
        db = get_db()
        model = db.execute(
            "SELECT * FROM custom_models WHERE id = ? AND user_id = ?",
            (model_id, current_user["id"])
        ).fetchone()
        db.close()
        if model and model["status"] == "trained" and model["model_path"]:
            model_path = model["model_path"]
            model_used = model["model_name"]

    # Run detection on each image and collect results
    results = []
    all_true = []
    all_pred = []
    classes = set(label_map.values())

    for filename, true_label in label_map.items():
        if filename not in saved_files:
            continue
        path = saved_files[filename]
        detections = run_detection(path, confidence, model_path)

        # Top prediction = highest confidence detection
        if detections:
            pred_label = max(detections, key=lambda d: d["confidence"])["label"]
            pred_confidence = max(detections, key=lambda d: d["confidence"])["confidence"]
            all_detections = detections
        else:
            pred_label = "none"
            pred_confidence = 0.0
            all_detections = []

        all_true.append(true_label.lower().strip())
        all_pred.append(pred_label.lower().strip())
        classes.add(pred_label.lower().strip())

        results.append({
            "filename": filename,
            "true_label": true_label,
            "predicted_label": pred_label,
            "confidence": round(pred_confidence, 3),
            "correct": true_label.lower().strip() == pred_label.lower().strip(),
            "all_detections": all_detections
        })

    # Compute metrics per class
    classes = sorted(set(all_true + all_pred) - {"none"})
    class_metrics = {}

    for cls in classes:
        tp = sum(1 for t, p in zip(all_true, all_pred) if t == cls and p == cls)
        fp = sum(1 for t, p in zip(all_true, all_pred) if t != cls and p == cls)
        fn = sum(1 for t, p in zip(all_true, all_pred) if t == cls and p != cls)
        tn = sum(1 for t, p in zip(all_true, all_pred) if t != cls and p != cls)

        precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall    = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1        = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0
        support   = sum(1 for t in all_true if t == cls)

        class_metrics[cls] = {
            "precision": round(precision, 4),
            "recall":    round(recall, 4),
            "f1_score":  round(f1, 4),
            "support":   support,
            "tp": tp, "fp": fp, "fn": fn, "tn": tn
        }

    # Overall / macro-averaged metrics
    total = len(all_true)
    correct = sum(1 for t, p in zip(all_true, all_pred) if t == p)
    accuracy = correct / total if total > 0 else 0.0

    macro_precision = sum(m["precision"] for m in class_metrics.values()) / len(class_metrics) if class_metrics else 0
    macro_recall    = sum(m["recall"]    for m in class_metrics.values()) / len(class_metrics) if class_metrics else 0
    macro_f1        = sum(m["f1_score"]  for m in class_metrics.values()) / len(class_metrics) if class_metrics else 0

    # Confusion matrix
    confusion_matrix = {}
    for cls in classes:
        confusion_matrix[cls] = {}
        for pred_cls in classes:
            confusion_matrix[cls][pred_cls] = sum(
                1 for t, p in zip(all_true, all_pred) if t == cls and p == pred_cls
            )

    return {
        "summary": {
            "total_images": total,
            "correct_predictions": correct,
            "accuracy": round(accuracy, 4),
            "macro_precision": round(macro_precision, 4),
            "macro_recall":    round(macro_recall, 4),
            "macro_f1":        round(macro_f1, 4),
            "model_used": model_used
        },
        "class_metrics": class_metrics,
        "confusion_matrix": confusion_matrix,
        "classes": classes,
        "per_image_results": results
    }