#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Convert Keras model to TensorFlow Lite
"""
import tensorflow as tf

# Load Keras model
model_path = 'model/lstm_classifier/lstm_classifier.keras'
tflite_path = 'model/lstm_classifier/lstm_classifier.tflite'

print(f"Loading Keras model from: {model_path}")
model = tf.keras.models.load_model(model_path)

print("Converting to TensorFlow Lite...")
converter = tf.lite.TFLiteConverter.from_keras_model(model)

# LSTM-specific settings
converter.target_spec.supported_ops = [
    tf.lite.OpsSet.TFLITE_BUILTINS,  # Enable TFLite ops
    tf.lite.OpsSet.SELECT_TF_OPS      # Enable select TensorFlow ops (needed for LSTM)
]
converter._experimental_lower_tensor_list_ops = False
converter.optimizations = [tf.lite.Optimize.DEFAULT]

tflite_model = converter.convert()

print(f"Saving TFLite model to: {tflite_path}")
with open(tflite_path, 'wb') as f:
    f.write(tflite_model)

print(f"✅ Conversion complete!")
print(f"   Model size: {len(tflite_model) / 1024:.2f} KB")
