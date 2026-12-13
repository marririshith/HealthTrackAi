"""Run with python -m unittest backend.test_backend from the project root."""

import json
import unittest

import numpy as np

from .app import create_app
from ml.train_model import FEATURES, LABELS


class BackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        app = create_app()
        cls.predictor = app.extensions["predictor"]

        @app.post("/api/test")
        def probe():
            return {}

        cls.client = app.test_client()

    def test_artifact_alignment(self):
        self.assertEqual(list(self.predictor.symptoms), FEATURES)
        self.assertCountEqual(self.predictor.model.classes_, LABELS)

    def test_encoding(self):
        for i, name in enumerate(FEATURES):
            vector = self.predictor.preprocess([name, name])
            np.testing.assert_array_equal(vector, np.eye(25)[i])

    def test_invalid_or_uninformative_input(self):
        for value in (None, [], {}, "itching", [1], [[]], ["cough", "unknown"],
                      ["mild_fever"], ["yellowish_skin", "mild_fever"]):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.predictor.predict(value)

    def test_ranking(self):
        selected = ["headache", "chills", "vomiting", "high_fever"]
        model = self.predictor.model
        vector = [int(name in selected) for name in FEATURES]
        scores = model.predict_proba([vector])[0]
        ranked = sorted(zip(model.classes_, scores), key=lambda pair: -pair[1])
        actual = self.predictor.predict(selected)
        self.assertEqual(json.loads(json.dumps(actual)), [
            {"condition": label, "confidence": round(float(score) * 100, 2)}
            for label, score in ranked[:3]
        ])

    def test_cors(self):
        for origin in ("http://localhost:5173", "http://127.0.0.1:5173"):
            response = self.client.options("/api/test", headers={
                "Origin": origin, "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            })
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers["Access-Control-Allow-Origin"], origin)
            self.assertIn("POST", response.headers["Access-Control-Allow-Methods"])
            self.assertIn("Content-Type", response.headers["Access-Control-Allow-Headers"])
        blocked = self.client.post("/api/test", headers={"Origin": "https://example.org"})
        self.assertNotIn("Access-Control-Allow-Origin", blocked.headers)
