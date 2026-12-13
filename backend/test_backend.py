"""Run with python -m unittest backend.test_backend from the project root."""

import json
import unittest

import numpy as np

from .app import create_app
from ml.train_model import FEATURES, LABELS, load


class BackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        app = create_app()
        cls.predictor = app.extensions["predictor"]

        cls.client = app.test_client()

    def test_api_configuration(self):
        self.assertEqual(self.client.get("/api/health").json,
                         {"status": "ok", "model_loaded": True})
        self.assertEqual(self.client.get("/api/symptoms").json, {"symptoms": FEATURES})

    def test_prediction_api(self):
        for _, row in load("Testing.csv").iterrows():
            selected = [name for name in FEATURES if row[name]]
            for name in ("logistic_regression", "random_forest"):
                response = self.client.post("/api/predict", json={"symptoms": selected, "model": name})
                if len(selected) < 2:
                    self.assertEqual(response.status_code, 400)
                    continue
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json["predictions"], self.predictor.predict(selected, name))

    def test_model_required(self):
        for fields in ({}, {"model": "unknown"}, {"model": []}):
            response = self.client.post("/api/predict", json={"symptoms": ["cough", "headache"], **fields})
            self.assertEqual(response.status_code, 400)
            self.assertIn("Choose", response.json["error"])

    def test_invalid_request(self):
        for body in ([], {}, {"symptoms": "cough"}, {"symptoms": ["mild_fever"]}):
            response = self.client.post("/api/predict", json=body)
            self.assertEqual(response.status_code, 400)
            self.assertIn("error", response.json)

    def test_artifact_alignment(self):
        self.assertEqual(list(self.predictor.symptoms), FEATURES)
        self.assertCountEqual(self.predictor.model.classes_, LABELS)

    def test_encoding(self):
        for i, name in enumerate(FEATURES):
            vector = self.predictor.preprocess([name, name])
            np.testing.assert_array_equal(vector, np.eye(25)[i])

    def test_invalid_or_uninformative_input(self):
        for value in (None, [], {}, "itching", [1], [[]], ["cough", "unknown"],
                      ["cough", "cough"], ["mild_fever"], ["yellowish_skin", "mild_fever"]):
            for name in self.predictor.models:
                with self.subTest(value=value, model=name), self.assertRaises(ValueError):
                    self.predictor.predict(value, name)

    def test_ranking(self):
        selected = ["headache", "chills", "vomiting", "high_fever"]
        vector = [int(name in selected) for name in FEATURES]
        for name, model in self.predictor.models.items():
            scores = model.predict_proba([vector])[0]
            ranked = sorted(zip(model.classes_, scores), key=lambda pair: -pair[1])
            actual = self.predictor.predict(selected, name)
            self.assertEqual(json.loads(json.dumps(actual)), [
                {"condition": label, "confidence": round(float(score) * 100, 2)}
                for label, score in ranked[:3]
            ])

    def test_cors(self):
        for origin in ("http://localhost:5173", "http://127.0.0.1:5173"):
            response = self.client.options("/api/predict", headers={
                "Origin": origin, "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            })
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers["Access-Control-Allow-Origin"], origin)
            self.assertIn("POST", response.headers["Access-Control-Allow-Methods"])
            self.assertIn("Content-Type", response.headers["Access-Control-Allow-Headers"])
        blocked = self.client.post("/api/predict", headers={"Origin": "https://example.org"})
        self.assertNotIn("Access-Control-Allow-Origin", blocked.headers)
