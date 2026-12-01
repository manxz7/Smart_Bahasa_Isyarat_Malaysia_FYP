#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
LSTM Gesture Classifier for Dynamic Hand Gestures
"""
import numpy as np
import tensorflow as tf


class LSTMClassifier(object):
    """
    LSTM classifier for recognizing dynamic hand gestures (motion sequences)
    """

    def __init__(
        self,
        model_path='model/lstm_classifier/lstm_classifier.tflite',
        num_threads=1
    ):
        """
        Initialize LSTM classifier

        Args:
            model_path: Path to TFLite model file
            num_threads: Number of threads for inference
        """
        self.interpreter = tf.lite.Interpreter(
            model_path=model_path,
            num_threads=num_threads
        )

        self.interpreter.allocate_tensors()
        self.input_details = self.interpreter.get_input_details()
        self.output_details = self.interpreter.get_output_details()

    def __call__(self, landmark_sequence):
        """
        Run inference on a sequence of landmarks

        Args:
            landmark_sequence: List of normalized landmark arrays
                             Shape: (sequence_length, 42)
                             where 42 = 21 landmarks * 2 coordinates (x, y)

        Returns:
            result_index: Predicted gesture class index
            confidence: Confidence score (0-100)
        """
        # Convert to numpy array
        input_data = np.array(landmark_sequence, dtype=np.float32)

        # Add batch dimension: (sequence_length, 42) -> (1, sequence_length, 42)
        input_data = np.expand_dims(input_data, axis=0)

        # Set input tensor
        self.interpreter.set_tensor(
            self.input_details[0]['index'],
            input_data
        )

        # Run inference
        self.interpreter.invoke()

        # Get output
        output_data = self.interpreter.get_tensor(self.output_details[0]['index'])

        # Get predicted class and confidence
        result_index = np.argmax(output_data[0])
        confidence = float(output_data[0][result_index] * 100)

        return result_index, confidence
