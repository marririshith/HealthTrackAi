"""Run from the project root with python -m flask --app backend.app run."""

from flask import Flask, request
from flask_cors import CORS

from .predictor import Predictor
from .auth import auth


def create_app():
    app = Flask(__name__)
    app.register_blueprint(auth, url_prefix="/api/auth")
    CORS(
        app,
        resources={r"^/api/.*": {
            "origins": ["http://localhost:5173", "http://127.0.0.1:5173"],
            "methods": ["GET", "POST", "OPTIONS"],
            "allow_headers": ["Content-Type"],
        }},
    )
    app.extensions["predictor"] = Predictor()

    @app.get("/api/health")
    def health():
        return {"status": "ok", "model_loaded": True}

    @app.get("/api/symptoms")
    def symptoms():
        return {"symptoms": app.extensions["predictor"].symptoms}

    @app.post("/api/predict")
    def predict():
        if not request.is_json:
            return {"error": "Use Content-Type: application/json."}, 415
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or "symptoms" not in data:
            return {"error": "Send a JSON object with a symptoms list."}, 400
        try:
            results = app.extensions["predictor"].predict(data["symptoms"], data.get("model"))
        except ValueError as exc:
            return {"error": str(exc)}, 400
        return {"predictions": results}

    return app
