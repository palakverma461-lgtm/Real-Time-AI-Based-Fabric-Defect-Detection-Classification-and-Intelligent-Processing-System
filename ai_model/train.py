import tensorflow as tf
from tensorflow.keras import layers, models, applications
import os
import matplotlib.pyplot as plt

def build_model(num_classes=3):
    """Builds a MobileNetV2 based transfer learning model."""
    base_model = applications.MobileNetV2(
        input_shape=(224, 224, 3),
        include_top=False,
        weights='imagenet'
    )
    # Freeze the base model
    base_model.trainable = False
    
    model = models.Sequential([
        base_model,
        layers.GlobalAveragePooling2D(),
        layers.Dropout(0.2),
        layers.Dense(128, activation='relu'),
        layers.Dense(num_classes, activation='softmax')
    ])
    
    model.compile(
        optimizer='adam',
        loss='sparse_categorical_crossentropy',
        metrics=['accuracy']
    )
    return model

def train(dataset_path="dataset", model_save_path="fabric_model.h5"):
    """Trains the model on the generated dataset."""
    img_height, img_width = 224, 224
    batch_size = 8
    
    train_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_path,
        validation_split=0.2,
        subset="training",
        seed=123,
        image_size=(img_height, img_width),
        batch_size=batch_size
    )
    
    val_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_path,
        validation_split=0.2,
        subset="validation",
        seed=123,
        image_size=(img_height, img_width),
        batch_size=batch_size
    )
    
    # Configure for performance
    AUTOTUNE = tf.data.AUTOTUNE
    train_ds = train_ds.cache().prefetch(buffer_size=AUTOTUNE)
    val_ds = val_ds.cache().prefetch(buffer_size=AUTOTUNE)
    
    model = build_model()
    model.summary()
    
    epochs = 10
    history = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=epochs
    )
    
    # Save the model
    model.save(model_save_path)
    print(f"Model saved to {model_save_path}")
    
    return history

if __name__ == "__main__":
    if not os.path.exists("dataset"):
        print("Error: Dataset directory not found. Run data_gen.py first.")
    else:
        train()
