"""Integration tests against the configured SQL Server after python -m backend.database."""

import secrets
import unittest

from .app import create_app
from .auth import COOKIE, digest
from .database import database


class AuthTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = create_app()
        cls.app.testing = True

    def setUp(self):
        self.client = self.app.test_client()
        self.email = f"test-{secrets.token_hex(12)}@example.com"
        self.data = {"email": self.email, "password": secrets.token_urlsafe(24)}
        self.addCleanup(self.remove_account)

    def remove_account(self, email=None):
        email = email or self.email
        with database() as db:
            db.execute("DELETE FROM dbo.HealthTrackUsers WHERE Email = ?", email)
            self.assertIsNone(db.execute("SELECT 1 FROM dbo.HealthTrackUsers WHERE Email = ?", email).fetchone())

    def post(self, action, **changes):
        return self.client.post("/api/auth/" + action, json={**self.data, **changes})

    def test_validation(self):
        self.assertEqual(self.client.post("/api/auth/login").status_code, 415)
        for invalid in ({"email": "invalid"}, {"password": "short"}, {"password": []}):
            self.assertEqual(self.post("signup", **invalid).status_code, 400)
        missing = self.post("login")
        self.assertEqual(missing.status_code, 404)
        self.assertEqual(missing.json["error"], "User not found. Please sign up.")
        password = secrets.token_hex(4)
        self.assertEqual(self.post("signup", password=password[:7]).status_code, 400)
        self.assertEqual(self.post("signup", password=password).status_code, 201)
        self.assertEqual(self.post("login", password=password).status_code, 200)

    def test_signup_login_logout(self):
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)
        self.assertEqual(self.post("signup").status_code, 201)
        self.assertEqual(self.post("signup", email=self.email.upper()).status_code, 409)
        self.assertEqual(self.post("login", password="incorrect").status_code, 401)
        response = self.post("login", email=self.email.upper())
        self.assertEqual(response.status_code, 200)
        self.assertIn("HttpOnly", response.headers["Set-Cookie"])
        self.assertIn("SameSite=Strict", response.headers["Set-Cookie"])
        token = self.client.get_cookie(COOKIE, path="/api").value
        with database() as db:
            row = db.execute("""
                SELECT PasswordHash, TokenHash FROM dbo.HealthTrackUsers u
                JOIN dbo.HealthTrackSessions s ON u.UserId = s.UserId WHERE Email = ?
            """, self.email).fetchone()
            self.assertTrue(row[0].startswith("scrypt:"))
            self.assertEqual(row[1], digest(token))
        self.assertEqual(self.client.get("/api/auth/me").json, {"user": {"email": self.email, "profile": None}})
        self.assertEqual(self.client.post("/api/auth/logout", json={}).status_code, 200)
        self.assertIsNone(self.client.get_cookie(COOKIE, path="/api"))
        self.client.set_cookie(COOKIE, token, path="/api")
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)

    def test_profile_ownership_and_persistence(self):
        profile = dict(name="Sam", age=28, gender="Female", height=170, weight=68.5, activity="")
        path = "/api/auth/profile"
        def save(value, email=None):
            return self.client.post(path, json={"profile": value, "email": email or self.email})

        self.assertEqual(save(profile).status_code, 401)
        self.assertEqual(self.post("signup").status_code, 201)
        self.assertEqual(self.post("login").status_code, 200)
        self.assertEqual(save(dict(profile, age=-1)).status_code, 400)
        self.assertEqual(save(profile).json["user"]["profile"], profile)
        other = f"test-{secrets.token_hex(12)}@example.com"
        self.addCleanup(self.remove_account, other)
        self.assertEqual(self.post("signup", email=other).status_code, 201)
        self.assertIsNone(self.post("login", email=other).json["user"]["profile"])
        self.assertEqual(save(None).status_code, 409)
        self.assertEqual(self.post("login").json["user"]["profile"], profile)
        profile["weight"] = 70
        self.assertEqual(save(profile).status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me").json["user"]["profile"], profile)
        self.assertIsNone(save(None).json["user"]["profile"])

    def test_expiry(self):
        self.assertEqual(self.post("signup").status_code, 201)
        self.assertEqual(self.post("login").status_code, 200)
        token = self.client.get_cookie(COOKIE, path="/api").value
        with database() as db:
            db.execute("UPDATE dbo.HealthTrackSessions SET ExpiresAt = SYSUTCDATETIME() WHERE TokenHash = ?", digest(token))
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)

    def test_login_cooldown(self):
        self.assertEqual(self.post("signup").status_code, 201)
        for _ in range(5):
            self.assertEqual(self.post("login", password="incorrect").status_code, 401)
        self.assertEqual(self.post("login").status_code, 429)
