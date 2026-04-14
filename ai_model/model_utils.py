import numpy as np
import cv2
from skimage import feature, measure

class FabricInspector:
    """
    Robust Fabric Inspector using Computer Vision (Hybrid Approach).
    Suitable for real-time inspection where CNNs might be too heavy or 
    environment-incompatible (e.g., Python 3.14).
    """
    def __init__(self, model_path=None):
        self.class_names = ["good", "repair", "reject"]
        
    def analyze_texture(self, img):
        if len(img.shape) == 3:
            gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
        else:
            gray = img
            
        # 1. Enhance Contrast using CLAHE
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8,8))
        enhanced = clahe.apply(gray)
        
        # 2. Detect Local Binary Patterns (Texture Consistency)
        # Higher variance in LBP often indicates a defect (hole/stain)
        radius = 3
        n_points = 8 * radius
        lbp = feature.local_binary_pattern(enhanced, n_points, radius, method='uniform')
        
        # 3. Thresholding to find "anomalies"
        # We calculate the mean and look for significant deviations
        avg = np.mean(enhanced)
        _, thresh = cv2.threshold(enhanced, avg * 0.7, 255, cv2.THRESH_BINARY_INV)
        
        # 4. Contour Analysis
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        defect_area = 0
        max_defect_size = 0
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area > 10: # Filter noise
                defect_area += area
                max_defect_size = max(max_defect_size, area)
        
        # Logic to map to classes
        if defect_area < 50:
            label = "good"
            confidence = 100 - (defect_area / 5)
        elif max_defect_size < 300:
            label = "repair"
            confidence = min(95, 70 + (max_defect_size / 10))
        else:
            label = "reject"
            confidence = min(99, 80 + (max_defect_size / 20))
            
        return {
            "label": label,
            "confidence": float(confidence),
            "metrics": {
                "defect_area": float(defect_area),
                "max_blob": float(max_defect_size)
            }
        }

    def predict(self, img_path):
        img = cv2.imread(img_path)
        if img is None:
            raise ValueError(f"Could not read image at {img_path}")
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        return self.analyze_texture(img)

if __name__ == "__main__":
    inspector = FabricInspector()
    print("CV-based Inspector Initialized.")
