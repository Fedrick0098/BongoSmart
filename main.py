import base64
import hashlib
import hmac
import os
import time
from collections import defaultdict, deque
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, Response

ROOT = Path(__file__).resolve().parent
COOKIE_NAME = "bongosmart_admin"
SESSION_SECONDS = 8 * 60 * 60
LOGIN_WINDOW_SECONDS = 15 * 60
MAX_LOGIN_ATTEMPTS = 5
login_failures = defaultdict(deque)

app = FastAPI(title="BongoSmart API", docs_url=None, redoc_url=None, openapi_url=None)


def config():
    username = os.getenv("ADMIN_USERNAME", "")
    salt_hex = os.getenv("ADMIN_PASSWORD_SALT", "")
    hash_hex = os.getenv("ADMIN_PASSWORD_HASH", "")
    secret = os.getenv("SESSION_SECRET", "")
    if not all((username, salt_hex, hash_hex, secret)):
        return None
    try:
        salt = bytes.fromhex(salt_hex)
        expected_hash = bytes.fromhex(hash_hex)
    except ValueError:
        return None
    if len(salt) < 16 or len(expected_hash) != 32 or len(secret) < 32:
        return None
    return username, salt, expected_hash, secret.encode("utf-8")


def password_digest(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32)


def b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def make_session(username: str, secret: bytes) -> str:
    payload = b64(f"{username}:{int(time.time())}".encode("utf-8"))
    signature = hmac.new(secret, payload.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{payload}.{signature}"


def valid_session(token: str | None, settings) -> bool:
    if not token:
        return False
    username, _salt, _expected, secret = settings
    try:
        payload, signature = token.rsplit(".", 1)
        expected_signature = hmac.new(secret, payload.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected_signature):
            return False
        raw = base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)).decode("utf-8")
        token_user, issued_text = raw.rsplit(":", 1)
        issued = int(issued_text)
        age = int(time.time()) - issued
        return token_user == username and 0 <= age <= SESSION_SECONDS
    except (ValueError, UnicodeDecodeError):
        return False


def admin_required(request: Request):
    settings = config()
    if settings is None:
        return None, JSONResponse({"error": "Admin authentication haijasanidiwa kwenye server."}, status_code=503)
    if not valid_session(request.cookies.get(COOKIE_NAME), settings):
        return None, JSONResponse({"error": "Tafadhali ingia kama admin."}, status_code=401)
    return settings[0], None


def same_origin(request: Request) -> bool:
    origin = request.headers.get("origin")
    host = request.headers.get("host")
    if not origin or not host:
        return False
    from urllib.parse import urlparse
    return urlparse(origin).netloc.lower() == host.lower()


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "BongoSmart"}


@app.post("/api/admin/login")
async def login(request: Request):
    if not same_origin(request):
        return JSONResponse({"error": "Ombi halijaruhusiwa."}, status_code=403)
    settings = config()
    if settings is None:
        return JSONResponse({"error": "Admin bado hajasanidiwa kwenye server."}, status_code=503)

    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    attempts = login_failures[client_ip]
    while attempts and now - attempts[0] > LOGIN_WINDOW_SECONDS:
        attempts.popleft()
    if len(attempts) >= MAX_LOGIN_ATTEMPTS:
        return JSONResponse({"error": "Umejaribu mara nyingi. Subiri dakika 15 kisha ujaribu tena."}, status_code=429)

    try:
        body = await request.json()
        supplied_username = str(body.get("username", ""))[:100]
        supplied_password = str(body.get("password", ""))[:256]
    except Exception:
        return JSONResponse({"error": "Taarifa za login si sahihi."}, status_code=400)

    username, salt, expected_hash, secret = settings
    actual_hash = password_digest(supplied_password, salt)
    valid = hmac.compare_digest(supplied_username, username) and hmac.compare_digest(actual_hash, expected_hash)
    if not valid:
        attempts.append(now)
        return JSONResponse({"error": "Username au password si sahihi."}, status_code=401)

    attempts.clear()
    response = JSONResponse({"ok": True, "redirect": "/admin"})
    response.set_cookie(
        COOKIE_NAME,
        make_session(username, secret),
        max_age=SESSION_SECONDS,
        httponly=True,
        secure=True,
        samesite="lax",
        path="/",
    )
    return response


@app.post("/api/admin/logout")
async def logout(request: Request):
    if not same_origin(request):
        return JSONResponse({"error": "Ombi halijaruhusiwa."}, status_code=403)
    response = JSONResponse({"ok": True})
    response.delete_cookie(COOKIE_NAME, path="/", secure=True, httponly=True, samesite="lax")
    return response


@app.get("/api/admin/me")
def admin_me(request: Request):
    username, error = admin_required(request)
    if error:
        return error
    return {"authenticated": True, "username": username}


@app.get("/api/admin/overview")
def admin_overview(request: Request):
    username, error = admin_required(request)
    if error:
        return error
    return {
        "username": username,
        "publicAccess": "Wageni wanatumia tovuti bila login",
        "adminAccess": "Admin pekee ndiye anayeingia kwenye dashboard",
        "availableTools": ["GPA Calculator", "Business Profit", "Simple Interest"],
    }


@app.get("/")
def home():
    return FileResponse(ROOT / "index.html")


@app.get("/styles.css")
def styles():
    return FileResponse(ROOT / "styles.css", media_type="text/css")


@app.get("/app.js")
def app_script():
    return FileResponse(ROOT / "app.js", media_type="application/javascript")


@app.get("/admin")
@app.get("/admin.html")
def admin_page():
    return FileResponse(ROOT / "admin.html")


@app.get("/admin.js")
def admin_script():
    return FileResponse(ROOT / "admin.js", media_type="application/javascript")
