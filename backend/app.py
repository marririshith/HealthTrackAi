"""Run from the project root with python -m flask --app backend.app run."""

from flask import Flask
from flask_cors import CORS

from .predictor import Predictor


def create_app():
    app = Flask(__name__)
    CORS(
        app,
        resources={r"^/api/.*": {
            "origins": ["http://localhost:5173", "http://127.0.0.1:5173"],
            "methods": ["GET", "POST", "OPTIONS"],
            "allow_headers": ["Content-Type"],
        }},
    )
    app.extensions["predictor"] = Predictor()
    return app
