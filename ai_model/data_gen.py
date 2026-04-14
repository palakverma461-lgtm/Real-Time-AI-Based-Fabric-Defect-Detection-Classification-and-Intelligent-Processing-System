import cv2
import numpy as np
import os
import random

def create_fabric_texture(size=(224, 224)):
    """Generates a synthetic fabric-like texture."""
    # Base color (light gray/beige fabric)
    base_color = random.randint(200, 240)
    image = np.full((size[0], size[1], 3), base_color, dtype=np.uint8)
    
    # Add subtle grain/texture
    noise = np.random.normal(0, 5, (size[0], size[1], 3)).astype(np.int16)
    image = np.clip(image.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    
    # Add optional thread patterns (horizontal/vertical lines)
    for i in range(0, size[0], 4):
        cv2.line(image, (0, i), (size[1], i), (base_color - 10, base_color - 10, base_color - 10), 1)
    for j in range(0, size[1], 4):
        cv2.line(image, (j, 0), (j, size[0]), (base_color - 10, base_color - 10, base_color - 10), 1)
        
    return image

def add_defect(image, defect_type):
    """Injects a defect into the fabric image."""
    h, w, _ = image.shape
    if defect_type == "repair":
        # Minor defect: Oil stain or thread error (small dark spot or line)
        choice = random.choice(["stain", "line"])
        if choice == "stain":
            center = (random.randint(50, w-50), random.randint(50, h-50))
            axes = (random.randint(5, 15), random.randint(5, 15))
            cv2.ellipse(image, center, axes, random.randint(0, 360), 0, 360, (100, 100, 100), -1)
        else:
            pt1 = (random.randint(50, w-50), random.randint(50, h-50))
            pt2 = (pt1[0] + random.randint(-20, 20), pt1[1] + random.randint(-20, 20))
            cv2.line(image, pt1, pt2, (50, 50, 50), 2)
            
    elif defect_type == "reject":
        # Major defect: Hole or large tear
        center = (random.randint(50, w-50), random.randint(50, h-50))
        radius = random.randint(15, 30)
        # Draw a jagged hole (black center, gray edges)
        cv2.circle(image, center, radius, (20, 20, 20), -1)
        # Add some jagged edges
        for _ in range(10):
            offset = random.randint(-5, 5)
            cv2.circle(image, (center[0] + offset, center[1] + offset), radius - 2, (10, 10, 10), -1)
            
    return image

def generate_dataset(base_path, samples_per_class=100):
    """Generates a dataset with three classes: Good, Repair, Reject."""
    classes = ["good", "repair", "reject"]
    
    for cls in classes:
        cls_path = os.path.join(base_path, cls)
        os.makedirs(cls_path, exist_ok=True)
        print(f"Generating {samples_per_class} samples for class: {cls}...")
        
        for i in range(samples_per_class):
            img = create_fabric_texture()
            if cls != "good":
                img = add_defect(img, cls)
            
            file_name = f"{cls}_{i}.jpg"
            cv2.imwrite(os.path.join(cls_path, file_name), img)

if __name__ == "__main__":
    dataset_base = "dataset"
    generate_dataset(dataset_base, samples_per_class=50) # Smaller set for demo speed
    print("Dataset generation complete!")
