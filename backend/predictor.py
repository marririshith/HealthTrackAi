"""Load the trained classifier and turn symptom selections into ranked scores."""

import json
from pathlib import Path

import joblib
import numpy as np


class Predictor:
    def __init__(self, directory=Path(__file__).resolve().parent):
        self.model = joblib.load(directory / "model.pkl")
        names = json.loads((directory / "symptoms.json").read_text(encoding="utf-8"))
        if (not isinstance(names, list) or len(names) != 25
                or not all(isinstance(name, str) and name.strip() for name in names)
                or len(set(names)) != len(names)):
            raise ValueError("Expected 25 distinct symptom names.")
        if self.model.n_features_in_ != len(names) or len(self.model.classes_) != 13:
            raise ValueError("Expected a classifier with 25 inputs and 13 conditions.")
        self.symptoms = tuple(names)

    def preprocess(self, selected):
        """Encode exact API names in training order, ignoring repeats."""
        if not isinstance(selected, list) or not selected:
            raise ValueError("Select at least one symptom in a list.")
        if not all(isinstance(name, str) and name in self.symptoms for name in selected):
            raise ValueError("Use only symptom names from the predefined list.")
        chosen = set(selected)
        return np.array([name in chosen for name in self.symptoms], dtype=int)

    def predict(self, selected):
        """Return three model scores as percentages of the full distribution."""
        vector = self.preprocess(selected)
        # Constant training columns have zero weights for every class.
        if not self.model.coef_[:, vector.astype(bool)].any():
            raise ValueError("The model has no training signal for these symptoms alone.")
        scores = self.model.predict_proba([vector])[0]
        top = np.argsort(-scores, kind="stable")[:3]
        return [
            {"condition": str(self.model.classes_[i]),
             "confidence": round(float(scores[i]) * 100, 2)}
            for i in top
        ]
