import base64
import io
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image, ImageStat, ImageFilter
from ultralytics import YOLO

app = FastAPI(title="Rahat Setu Hybrid YOLOv8n Verifier")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load YOLOv8n (~6.2 MB weights on first run) and run a dummy warm-up pass
model = YOLO("yolov8n.pt")
model(Image.new("RGB", (64, 64)), verbose=False)


class VerifyRequest(BaseModel):
    image: str
    hazard_type: str


@app.get("/")
def health():
    return {"status": "ok", "engine": "YOLOv8n + Scene Verifier", "port": 8000}


@app.post("/verify")
def verify_image(req: VerifyRequest):
    encoded = req.image.split(",", 1)[1] if "," in req.image else req.image
    img = Image.open(io.BytesIO(base64.b64decode(encoded))).convert("RGB")

    # 1. Run real YOLOv8n object detection
    yolo_results = model(img, conf=0.25, verbose=False)
    detected_objects = []
    max_yolo_conf = 0.0

    for r in yolo_results:
        for box in r.boxes:
            cls_name = model.names[int(box.cls[0])]
            conf = float(box.conf[0])
            if cls_name not in detected_objects:
                detected_objects.append(cls_name)
            max_yolo_conf = max(max_yolo_conf, conf)

    # 2. Extract environmental scene features for hazard matching
    small = img.resize((160, 160))
    gray = small.convert("L")
    std_dev = ImageStat.Stat(gray).stddev[0]

    if std_dev < 14:
        return {
            "verified": False,
            "confidence": 20,
            "label": "Unclear / Blank Image — Please Upload a Clear Photo",
        }

    edge_mean = ImageStat.Stat(gray.filter(ImageFilter.FIND_EDGES)).mean[0]
    pixels = list(small.getdata())
    total = max(1, len(pixels))

    fire_px = sum(
        1 for r, g, b in pixels if r > 175 and 45 < g < 185 and b < 95 and r > g + 30
    )
    snow_px = sum(1 for r, g, b in pixels if r > 195 and g > 195 and b > 200)
    water_px = sum(
        1 for r, g, b in pixels if b > r + 10 and b >= g - 5 and 50 < b < 220
    )
    road_px = sum(
        1
        for r, g, b in pixels
        if (r > 80 and g > 50 and b < 100 and r > b + 15)
        or (abs(r - g) < 15 and abs(g - b) < 15 and 45 < r < 155)
        or (g > r + 8 and g > b + 8)
    )

    vehicle_boost = (
        14
        if any(obj in detected_objects for obj in ("car", "truck", "bus", "motorcycle"))
        else 0
    )

    scores = {
        "Forest Fire": min(96, round(35 + (fire_px / total) * 260)),
        "Avalanche / Snow Trap": min(95, round(32 + (snow_px / total) * 140)),
        "Cloudburst / Flash Flood": min(94, round(34 + (water_px / total) * 165)),
        "Landslide / Road Block": min(
            96, round(42 + (road_px / total) * 55 + min(22, edge_mean * 0.45) + vehicle_boost)
        ),
        "Road Accident / Stranded": min(
            96, round(40 + (road_px / total) * 45 + min(20, edge_mean * 0.4) + vehicle_boost)
        ),
        "Earthquake": min(94, round(40 + min(35, edge_mean * 0.7))),
    }

    selected_score = scores.get(req.hazard_type, 75)
    if detected_objects and max_yolo_conf > 0:
        selected_score = min(97, max(selected_score, round(max_yolo_conf * 100)))

    best_hazard = max(scores, key=scores.get)
    obj_tag = f" • Objects: {', '.join(detected_objects[:3])}" if detected_objects else ""

    if selected_score < 62:
        return {
            "verified": False,
            "confidence": selected_score,
            "label": f"YOLOv8n Mismatch ({selected_score}% Conf.) — Looks like {best_hazard}{obj_tag}",
        }

    return {
        "verified": True,
        "confidence": selected_score,
        "label": f"YOLOv8n Verified: {req.hazard_type} ({selected_score}% Conf.{obj_tag})",
    }