from fastapi import APIRouter, UploadFile, File, Depends, Form, HTTPException
from fastapi.responses import JSONResponse
import os, json, uuid, shutil, time
from utils.auth import get_current_user
from utils.database import get_db
from models.detector import run_detection

router = APIRouter()
UPLOAD_DIR = "uploads"

def save_upload(file: UploadFile, subfolder: str = "") -> str:
    folder = os.path.join(UPLOAD_DIR, subfolder)
    os.makedirs(folder, exist_ok=True)
    ext = os.path.splitext(file.filename)[1] if file.filename else ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    path = os.path.join(folder, filename)
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return path

@router.post("/image")
async def detect_image(
        file: UploadFile = File(...),
        confidence: float = Form(0.5),
        model_id: int = Form(None),
        current_user: dict = Depends(get_current_user)
):
    if not file.content_type.startswith("image/"):
        raise HTTPException(400, "File must be an image")
    path = save_upload(file, "images")
    model_path = None
    model_used = "COCO MobileNet SSD v2"
    if model_id:
        db = get_db()
        model = db.execute("SELECT * FROM custom_models WHERE id = ? AND user_id = ?",
                           (model_id, current_user["id"])).fetchone()
        db.close()
        if model and model["status"] == "trained" and model["model_path"]:
            model_path = model["model_path"]
            model_used = model["model_name"]
    start = time.time()
    detections = run_detection(path, confidence, model_path)
    elapsed = round(time.time() - start, 3)
    result = {
        "detections": detections,
        "count": len(detections),
        "inference_time_s": elapsed,
        "model_used": model_used,
        "file_url": f"/{path}"
    }
    db = get_db()
    db.execute(
        "INSERT INTO detections (user_id, input_type, file_path, results, model_used) VALUES (?, ?, ?, ?, ?)",
        (current_user["id"], "image", path, json.dumps(detections), model_used)
    )
    db.commit()
    db.close()
    return result

@router.post("/webcam-frame")
async def detect_webcam_frame(
        file: UploadFile = File(...),
        confidence: float = Form(0.5),
        model_id: int = Form(None),
        current_user: dict = Depends(get_current_user)
):
    path = save_upload(file, "webcam")
    model_path = None
    model_used = "COCO MobileNet SSD v2"
    if model_id:
        db = get_db()
        model = db.execute("SELECT * FROM custom_models WHERE id = ? AND user_id = ?",
                           (model_id, current_user["id"])).fetchone()
        db.close()
        if model and model["status"] == "trained" and model["model_path"]:
            model_path = model["model_path"]
            model_used = model["model_name"]
    detections = run_detection(path, confidence, model_path)
    return {"detections": detections, "count": len(detections), "model_used": model_used}

@router.post("/video")
async def detect_video(
        file: UploadFile = File(...),
        confidence: float = Form(0.5),
        sample_rate: int = Form(30),
        model_id: int = Form(None),
        current_user: dict = Depends(get_current_user)
):
    if not file.content_type.startswith("video/"):
        raise HTTPException(400, "File must be a video")
    path = save_upload(file, "videos")
    model_path = None
    model_used = "COCO MobileNet SSD v2"
    # Extract frames and run detection on sampled frames
    try:
        import cv2
        cap = cv2.VideoCapture(path)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS) or 30
        duration = total_frames / fps
        frame_results = []
        frame_idx = 0
        frames_dir = os.path.join(UPLOAD_DIR, "video_frames", str(uuid.uuid4()))
        os.makedirs(frames_dir, exist_ok=True)
        processed = 0
        max_frames = 20  # cap for performance
        step = max(1, total_frames // max_frames)
        while cap.isOpened() and processed < max_frames:
            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
            ret, frame = cap.read()
            if not ret:
                break
            frame_path = os.path.join(frames_dir, f"frame_{frame_idx}.jpg")
            cv2.imwrite(frame_path, frame)
            dets = run_detection(frame_path, confidence, model_path)
            timestamp = frame_idx / fps
            frame_results.append({"timestamp": round(timestamp, 2), "frame": frame_idx, "detections": dets})
            frame_idx += step
            processed += 1
        cap.release()
        all_labels = {}
        for fr in frame_results:
            for d in fr["detections"]:
                lbl = d["label"]
                all_labels[lbl] = all_labels.get(lbl, 0) + 1
        summary = [{"label": k, "frames_detected": v, "color": next(
            (d["color"] for fr in frame_results for d in fr["detections"] if d["label"] == k), "#FF6B6B"
        )} for k, v in sorted(all_labels.items(), key=lambda x: -x[1])]
        result = {
            "frame_results": frame_results,
            "summary": summary,
            "total_frames_analyzed": processed,
            "video_duration_s": round(duration, 1),
            "model_used": model_used
        }
    except Exception as e:
        result = {
            "frame_results": [],
            "summary": [],
            "total_frames_analyzed": 0,
            "video_duration_s": 0,
            "error": f"Video processing requires OpenCV: {str(e)}",
            "model_used": model_used
        }
    db = get_db()
    db.execute(
        "INSERT INTO detections (user_id, input_type, file_path, results, model_used) VALUES (?, ?, ?, ?, ?)",
        (current_user["id"], "video", path, json.dumps(result.get("summary", [])), model_used)
    )
    db.commit()
    db.close()
    return result