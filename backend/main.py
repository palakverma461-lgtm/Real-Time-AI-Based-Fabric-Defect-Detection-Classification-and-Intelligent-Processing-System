from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import func
import uvicorn
import os
import cv2
import numpy as np
import json

# Custom Imports
from backend.database import get_db, InspectionLog
from backend.hardware_sim import hardware
try:
    from ai_model.model_utils import FabricInspector
except ImportError:
    # Fallback for local run if needed
    import sys
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
    from ai_model.model_utils import FabricInspector

app = FastAPI(title="FABRIQS AI Backend")

# Initialize AI Model
inspector = FabricInspector()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"status": "Backend is running"}

@app.get("/status")
def status():
    return {"system": "ONLINE", "hardware": hardware.get_status()}

@app.get("/history")
def get_history(db: Session = Depends(get_db)):
    logs = db.query(InspectionLog).order_by(InspectionLog.timestamp.desc()).limit(50).all()
    return logs

@app.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    total = db.query(InspectionLog).count()
    if total == 0:
        return {"total": 0, "defect_rate": 0, "avg_confidence": 0}
    
    defects = db.query(InspectionLog).filter(InspectionLog.label != "good").count()
    avg_conf = db.query(InspectionLog).with_entities(func.avg(InspectionLog.confidence)).scalar()
    
    return {
        "total": total,
        "defects": defects,
        "defect_rate": round((defects / total) * 100, 2),
        "avg_confidence": round(avg_conf, 2)
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        contents = await file.read()
        
        # Preprocess image
        np_arr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        
        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image format")

        # Use Real CV Logic
        prediction = inspector.analyze_texture(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
        label = prediction["label"]
        confidence = prediction["confidence"]

        # Trigger hardware
        hardware.handle_prediction(label)
        
        # Log to Database
        new_log = InspectionLog(
            label=label,
            confidence=confidence,
            hardware_state=json.dumps(hardware.get_status())
        )
        db.add(new_log)
        db.commit()
        db.refresh(new_log)

        return {
            "id": new_log.id,
            "label": label, 
            "result": label.upper(),
            "confidence": confidence,
            "metrics": prediction.get("metrics", {})
        }
    except Exception as e:
        print(f"Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Mount static files if needed
if os.path.exists("frontend"):
    app.mount("/static", StaticFiles(directory="frontend"), name="static")

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
