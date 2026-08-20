# VisionAI — Object Detection System

A full-stack AI-powered object detection platform built with **React**, **FastAPI**, and **TensorFlow**.

---

## Features

- **Login / Signup** — JWT-based auth with secure password hashing
- **Image Detection** — Drag & drop images, get annotated results with bounding boxes
- **Live Webcam** — Real-time detection using your camera (~3 FPS via API)
- **Video Analysis** — Upload videos, get per-frame detections + summary
- **General Detection** — 80 COCO classes via MobileNet SSD v2 (TF Hub)
- **Custom Model Training** — Upload labeled images per class, train via MobileNetV2 transfer learning
- **Detection History** — Full log of all past detections
- **Dashboard** — Stats overview, quick actions

---

## Tech Stack

| Layer     | Technology |
|-----------|-----------|
| Frontend  | React 18 + Vite + Zustand + Recharts |
| Backend   | Python 3.10+ + FastAPI + SQLite |
| AI/ML     | TensorFlow 2.16, TF Hub, MobileNet SSD v2 |
| Auth      | JWT (python-jose) + bcrypt |
| Video     | OpenCV |

---

## Quick Start

### 1. Start the Backend

```bash
cd backend
chmod +x start.sh
./start.sh
```

The backend will:
- Create a Python virtual environment
- Install all dependencies (TensorFlow, FastAPI, etc.)
- Start the API at **http://localhost:8000**
- Auto-initialize the SQLite database

> **Note:** First run downloads the TF Hub model (~20MB). Requires internet.
> If no internet, the system falls back to a simulation mode for demos.

### 2. Start the Frontend

```bash
cd frontend
chmod +x start.sh
./start.sh
```

The frontend will:
- Install npm dependencies
- Start the React app at **http://localhost:3000**

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login, get JWT token |
| GET | `/api/users/profile` | User profile + stats |
| GET | `/api/users/detections` | Detection history |
| POST | `/api/detect/image` | Detect objects in image |
| POST | `/api/detect/webcam-frame` | Detect in single webcam frame |
| POST | `/api/detect/video` | Detect in video file |
| POST | `/api/train/create` | Create custom model |
| POST | `/api/train/{id}/upload-images` | Upload training images |
| POST | `/api/train/{id}/start` | Start training |
| GET | `/api/train/{id}/status` | Model status/accuracy |
| GET | `/api/train/list` | List user's models |

Interactive API docs: **http://localhost:8000/docs**

---

## Custom Model Training Guide

1. Go to **Train Model** in the sidebar
2. Click **New Model** → give it a name and at least 2 class names (e.g. "cat", "dog")
3. Select a class and upload images for it (min 2 images per class, more = better accuracy)
4. Repeat for each class
5. Click **Start Training** — uses MobileNetV2 transfer learning (ImageNet weights)
6. Once trained, select your model in the **Detect** page

> Recommended: 20–100+ images per class for good accuracy.

---

## Project Structure

```
vision-ai/
├── backend/
│   ├── main.py              # FastAPI app entry
│   ├── requirements.txt
│   ├── start.sh
│   ├── models/
│   │   └── detector.py      # TF detection engine
│   ├── routers/
│   │   ├── auth.py          # Login/signup
│   │   ├── users.py         # Profile, history
│   │   ├── detect.py        # Detection endpoints
│   │   └── train.py         # Training endpoints
│   └── utils/
│       ├── auth.py          # JWT utilities
│       └── database.py      # SQLite setup
│
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── SignupPage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── DetectPage.jsx    # Image, Webcam, Video tabs
    │   │   ├── TrainPage.jsx
    │   │   └── HistoryPage.jsx
    │   ├── components/
    │   │   ├── Layout.jsx        # Sidebar navigation
    │   │   └── DetectionCanvas.jsx  # Bounding box renderer
    │   ├── store/
    │   │   └── authStore.js      # Zustand auth state
    │   └── utils/
    │       └── api.js            # Axios instance
    └── vite.config.js
```

---

## Requirements

- **Python** 3.10+
- **Node.js** 18+
- **~3GB disk** (TensorFlow + models)
- Modern browser with camera support (for webcam)
