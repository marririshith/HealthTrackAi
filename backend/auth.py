import hashlib
import secrets

import pyodbc
from email_validator import EmailNotValidError, validate_email
from flask import Blueprint, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from .database import database
from .profiles import read_profile, save_profile, valid_profile


auth = Blueprint("auth", __name__)
COOKIE = "healthtrack_session"
HASH_METHOD = "scrypt:131072:8:1"
DUMMY_HASH = generate_password_hash(secrets.token_hex(32), method=HASH_METHOD)


@auth.before_request
def validate_request():
    request.max_content_length = 8192
    if request.method == "POST" and not request.is_json:
        return {"error": "Use Content-Type: application/json."}, 415


@auth.after_request
def no_cache(response):
    response.headers["Cache-Control"] = "no-store"
    return response


@auth.errorhandler(pyodbc.Error)
def unavailable(error):
    return {"error": "Account service unavailable. Please try again later."}, 503


def credentials():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None
    email, password = data.get("email"), data.get("password")
    if not isinstance(email, str) or not isinstance(password, str):
        return None
    if not 1 <= len(password) <= 128 or not password.isprintable():
        return None
    try:
        address = validate_email(email.strip().lower(), check_deliverability=False,
                                 allow_smtputf8=False)
    except EmailNotValidError:
        return None
    return address.ascii_email, password


def digest(token):
    return hashlib.sha256(token.encode()).digest()


def current_hash():
    return digest(request.cookies.get(COOKIE, ""))


@auth.post("/signup")
def signup():
    values = credentials()
    if not values:
        return {"error": "Enter a valid email and password."}, 400
    email, password = values
    if len(password.strip()) < 8:
        return {"error": "Use at least 8 characters for your password."}, 400
    hashed = generate_password_hash(password, method=HASH_METHOD)
    try:
        with database() as db:
            db.execute("INSERT INTO dbo.HealthTrackUsers (Email, PasswordHash) VALUES (?, ?)",
                       email, hashed)
    except pyodbc.IntegrityError as exc:
        if exc.args[0] != "23000":
            raise
        return {"error": "An account already exists for this email."}, 409
    return {"user": {"email": email}}, 201


@auth.post("/login")
def login():
    values = credentials()
    if not values:
        return {"error": "Enter a valid email and password."}, 400
    email, password = values
    with database() as db:
        user = db.execute("""
            SELECT UserId, PasswordHash, IIF(RetryAfter > SYSUTCDATETIME(), 1, 0)
            FROM dbo.HealthTrackUsers WHERE Email = ?
        """, email).fetchone()
        if user and user[2]:
            return {"error": "Too many attempts. Try again in 15 minutes."}, 429
        verified = check_password_hash(user[1] if user else DUMMY_HASH, password)
        if not user:
            return {"error": "User not found. Please sign up."}, 404
        if not verified:
            db.execute("""
                UPDATE dbo.HealthTrackUsers SET
                    RetryAfter = CASE WHEN FailedAttempts >= 4 THEN DATEADD(minute, 15, SYSUTCDATETIME()) END,
                    FailedAttempts = CASE WHEN FailedAttempts >= 4 THEN 0 ELSE FailedAttempts + 1 END
                WHERE UserId = ?
            """, user[0])
            return {"error": "Incorrect password."}, 401
        db.execute("UPDATE dbo.HealthTrackUsers SET FailedAttempts = 0, RetryAfter = NULL WHERE UserId = ?", user[0])
        db.execute("DELETE FROM dbo.HealthTrackSessions WHERE TokenHash = ? OR ExpiresAt <= SYSUTCDATETIME()", current_hash())
        token = secrets.token_urlsafe(32)
        db.execute("""
            INSERT INTO dbo.HealthTrackSessions (TokenHash, UserId, ExpiresAt)
            VALUES (?, ?, DATEADD(hour, 8, SYSUTCDATETIME()))
        """, digest(token), user[0])
        profile = read_profile(db, user[0])
    response = jsonify(user={"email": email, "profile": profile})
    response.set_cookie(COOKIE, token, max_age=8 * 3600, httponly=True,
                        secure=request.is_secure, samesite="Strict", path="/api")
    return response


@auth.get("/me")
@auth.post("/profile")
def me():
    with database() as db:
        user = db.execute("""
            SELECT u.Email, u.UserId FROM dbo.HealthTrackSessions s
            JOIN dbo.HealthTrackUsers u ON u.UserId = s.UserId
            WHERE s.TokenHash = ? AND s.ExpiresAt > SYSUTCDATETIME()
        """, current_hash()).fetchone()
        if not user:
            return {"error": "Sign in to continue."}, 401
        email, user_id = user
        if request.method == "POST":
            data = request.get_json(silent=True)
            if not isinstance(data, dict) or "profile" not in data:
                return {"error": "Provide a profile or null to delete."}, 400
            # Reject stale browser tabs after another account signs in.
            if data.get("email") != email:
                return {"error": "Your account changed. Reload before saving."}, 409
            if data["profile"] is not None and not valid_profile(data["profile"]):
                return {"error": "Check your profile details and try again."}, 400
            save_profile(db, user_id, data["profile"])
        return {"user": {"email": email, "profile": read_profile(db, user_id)}}


@auth.post("/logout")
def logout():
    with database() as db:
        db.execute("DELETE FROM dbo.HealthTrackSessions WHERE TokenHash = ?", current_hash())
    response = jsonify(message="Signed out.")
    response.delete_cookie(COOKIE, path="/api")
    return response
