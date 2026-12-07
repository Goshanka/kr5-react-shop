import argparse
import errno
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing
from datetime import datetime, timezone
from getpass import getpass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


PUBLIC = Path(__file__).resolve().parents[1] / "public"
PREFIX = "/api/v1"
ALLOWED_ORIGINS = {
    "http://localhost:5173", "http://127.0.0.1:5173",
    "http://localhost:4173", "http://127.0.0.1:4173",
}
EMAIL = re.compile(r"[^\s@]+@[^\s@]+\.[^\s@]{2,}")
PHONE = re.compile(r"\+7[0-9]{10}")
PRODUCT_ID = re.compile(r"[1-9][0-9]{0,15}")
MAX_PRODUCT_ID = 9_007_199_254_740_991
ORDER_FIELDS = {"name", "email", "phone", "topic", "message", "agreement", "items"}
PRODUCT_CATEGORIES = ("classic", "scandi", "modern")
PRODUCT_FIELDS = {"title", "category", "price", "description", "image", "isAvailable", "isHit", "warrantyMonths"}


class ApiError(Exception):
    def __init__(self, status, code, message, fields=None):
        super().__init__(message)
        self.status = status
        self.payload = {"code": code, "message": message}
        if fields:
            self.payload["fields"] = fields


def timestamp(seconds=None):
    value = datetime.now(timezone.utc) if seconds is None else datetime.fromtimestamp(seconds, timezone.utc)
    return value.isoformat(timespec="seconds").replace("+00:00", "Z")


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600_000)


def token_hash(token):
    return hashlib.sha256(token.encode()).digest()


def text_field(data, key):
    value = data.get(key)
    return value.strip() if isinstance(value, str) else ""


def valid_email(email):
    return len(email) <= 254 and EMAIL.fullmatch(email) is not None


def credentials(data):
    email = text_field(data, "email").lower()
    password = data.get("password")
    if set(data) != {"email", "password"} or not valid_email(email):
        raise ApiError(422, "VALIDATION_ERROR", "Введите корректный e-mail.")
    if not isinstance(password, str) or not 8 <= len(password) <= 128:
        raise ApiError(422, "VALIDATION_ERROR", "Пароль должен содержать от 8 до 128 символов.")
    return email, password


def issue_session(db, user_id, email, role):
    token = secrets.token_urlsafe(32)
    expires = int(time.time()) + 3600
    db.execute("DELETE FROM sessions WHERE expires <= ?", (int(time.time()),))
    db.execute("INSERT INTO sessions VALUES (?, ?, ?)", (token_hash(token), user_id, expires))
    return {
        "accessToken": token,
        "expiresAt": timestamp(expires),
        "user": {"id": str(user_id), "email": email, "role": role},
    }


def authenticate(db, data, register):
    email, password = credentials(data)
    if register:
        salt = secrets.token_bytes(16)
        digest = password_hash(password, salt)
        user = db.execute(
            "INSERT INTO users (email, salt, digest) VALUES (?, ?, ?) "
            "ON CONFLICT(email) DO NOTHING",
            (email, salt, digest),
        )
        if user.rowcount == 0:
            raise ApiError(409, "EMAIL_IN_USE", "Аккаунт с таким e-mail уже существует.")
        return issue_session(db, user.lastrowid, email, "customer")

    user = db.execute("SELECT id, salt, digest, role FROM users WHERE email = ?", (email,)).fetchone()
    salt = user[1] if user else bytes(16)
    digest = password_hash(password, salt)
    if not user or not hmac.compare_digest(digest, user[2]):
        raise ApiError(401, "INVALID_CREDENTIALS", "Неверный e-mail или пароль.")
    return issue_session(db, user[0], email, user[3])


def current_user(db, authorization, required=False):
    if authorization is None and not required:
        return None

    scheme, _, token = (authorization or "").partition(" ")
    if scheme.lower() == "bearer" and token:
        session = db.execute(
            "SELECT users.id, users.role FROM sessions "
            "JOIN users ON users.id = sessions.user_id WHERE token = ? AND expires > ?",
            (token_hash(token), int(time.time())),
        ).fetchone()
        if session:
            return session

    raise ApiError(401, "UNAUTHORIZED", "Войдите в аккаунт снова.")


def valid_item(item):
    return (
        isinstance(item, dict)
        and item.keys() == {"productId", "qty"}
        and type(item["productId"]) is int
        and 1 <= item["productId"] <= MAX_PRODUCT_ID
        and type(item["qty"]) is int
        and 1 <= item["qty"] <= 99
    )


def validate_order(data):
    order = {key: text_field(data, key) for key in ("name", "email", "phone", "topic", "message")}
    items = data.get("items")
    fields = {}
    if not 2 <= len(order["name"]) <= 100:
        fields["name"] = "Введите имя от 2 до 100 символов."
    if not valid_email(order["email"]):
        fields["email"] = "Введите корректный e-mail."
    if not PHONE.fullmatch(order["phone"]):
        fields["phone"] = "Введите телефон в формате +79000000000."
    if order["topic"] not in ("product", "consultation", "delivery"):
        fields["topic"] = "Выберите тему заявки."
    if not 5 <= len(order["message"]) <= 2000:
        fields["message"] = "Введите комментарий от 5 до 2000 символов."
    if data.get("agreement") is not True:
        fields["agreement"] = "Подтвердите согласие на обработку данных."
    if not isinstance(items, list) or not all(valid_item(item) for item in items):
        fields["items"] = "Укажите корректные товары и количество от 1 до 99."
    elif len({item["productId"] for item in items}) != len(items):
        fields["items"] = "Каждый товар можно указать только один раз."
    if "promoCode" in data and (data["promoCode"] != "SOFA10" or not items):
        fields["promoCode"] = "Промокод SOFA10 доступен для заявки с товарами."

    unexpected = data.keys() - ORDER_FIELDS - {"promoCode"}
    if fields or unexpected:
        raise ApiError(422, "VALIDATION_ERROR", "Проверьте поля заявки.", fields)

    order.update(items=items, agreement=True)
    if "promoCode" in data:
        order["promoCode"] = data["promoCode"]
    return order


def create_order(db, user_id, data):
    order = validate_order(data)
    items = []
    subtotal = 0
    for item in order["items"]:
        product = get_product(db, item["productId"])
        if not product or not product["isAvailable"]:
            raise ApiError(409, "PRODUCT_UNAVAILABLE", "Состав заявки изменился.", {
                "items": f'Товар №{item["productId"]} недоступен. Обновите содержимое корзины.',
            })
        subtotal += product["price"] * item["qty"]
        items.append({**item, "title": product["title"]})

    discount = (subtotal + 5) // 10 if order.get("promoCode") == "SOFA10" else 0
    created = {
        "id": "ORD-" + secrets.token_hex(8).upper(),
        "createdAt": timestamp(),
        "subtotal": subtotal,
        "discount": discount,
        "total": subtotal - discount,
    }
    history = {**created, "topic": order["topic"], "items": items}
    db.execute(
        "INSERT INTO orders (user_id, request, history) VALUES (?, ?, ?)",
        (user_id, json.dumps(order, ensure_ascii=False), json.dumps(history, ensure_ascii=False)),
    )
    return created


def product_from_row(row):
    product_id, data = row
    product = json.loads(data)
    product["id"] = product_id
    product.setdefault("sku", f"SKU-{product_id:03}")
    return product


def get_product(db, product_id):
    row = db.execute("SELECT id, data FROM products WHERE id = ?", (product_id,)).fetchone()
    return product_from_row(row) if row else None


def valid_image(image):
    if not image or len(image) > 2048 or any(char.isspace() or char == "\\" for char in image):
        return False
    if image.startswith("/images/"):
        filename = image.removeprefix("/images/")
        return bool(re.fullmatch(r"[a-zA-Z0-9._-]+", filename)) and (PUBLIC / "images" / filename).is_file()
    try:
        url = urlsplit(image)
        return url.scheme in ("https", "http") and bool(url.hostname) and url.username is None
    except ValueError:
        return False


def create_product(db, data):
    title = text_field(data, "title")
    description = text_field(data, "description")
    category = text_field(data, "category")
    image = text_field(data, "image")
    price = data.get("price")
    warranty = data.get("warrantyMonths", 12)
    available = data.get("isAvailable", True)
    hit = data.get("isHit", False)
    errors = {}
    if not 2 <= len(title) <= 100:
        errors["title"] = "Введите название от 2 до 100 символов."
    if not 5 <= len(description) <= 2000:
        errors["description"] = "Введите описание от 5 до 2000 символов."
    if category not in PRODUCT_CATEGORIES:
        errors["category"] = "Выберите категорию."
    if type(price) is not int or not 0 <= price <= 100_000_000:
        errors["price"] = "Укажите целую цену от 0 до 100 000 000 ₽."
    if not valid_image(image):
        errors["image"] = "Укажите URL фотографии или путь к существующему файлу в /images/."
    if type(warranty) is not int or not 0 <= warranty <= 120:
        errors["warrantyMonths"] = "Укажите гарантию от 0 до 120 месяцев."
    if type(available) is not bool:
        errors["isAvailable"] = "Укажите наличие."
    if type(hit) is not bool:
        errors["isHit"] = "Укажите признак хита."
    if errors or data.keys() - PRODUCT_FIELDS:
        raise ApiError(422, "VALIDATION_ERROR", "Проверьте поля товара.", errors)

    product = {
        "title": title, "description": description, "category": category, "price": price,
        "images": [image], "warrantyMonths": warranty, "isAvailable": available, "isHit": hit,
    }
    row = db.execute("INSERT INTO products (data) VALUES (?)", (json.dumps(product, ensure_ascii=False),))
    return {**product, "id": row.lastrowid, "sku": f"SKU-{row.lastrowid:03}"}


def connect(path):
    db = sqlite3.connect(path)
    db.execute("PRAGMA foreign_keys = ON")
    return db


def initialize_db(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(connect(path)) as db, db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                email TEXT NOT NULL UNIQUE,
                salt BLOB NOT NULL,
                digest BLOB NOT NULL,
                role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin'))
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token BLOB PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id),
                expires INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY,
                user_id INTEGER REFERENCES users(id),
                request TEXT NOT NULL,
                history TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id);
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY,
                data TEXT NOT NULL
            );
        """)
        db.execute("BEGIN IMMEDIATE")
        if "role" not in {column[1] for column in db.execute("PRAGMA table_info(users)")}:
            db.execute("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'customer' "
                       "CHECK (role IN ('customer', 'admin'))")
        catalog = json.loads((PUBLIC / "products.json").read_text(encoding="utf-8"))
        db.executemany(
            "INSERT OR IGNORE INTO products (id, data) VALUES (?, ?)",
            ((product["id"], json.dumps(product, ensure_ascii=False)) for product in catalog),
        )


class ShopHandler(BaseHTTPRequestHandler):
    def respond(self, status, payload=None):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else b""
        self.send_response(status)
        self.send_header("Vary", "Origin")
        self.send_header("Cache-Control", "no-store")
        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        if body:
            self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if body:
            self.wfile.write(body)

    def json_body(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 65_536:
                raise ValueError
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            if not isinstance(data, dict):
                raise ValueError
            return data
        except (ValueError, RecursionError):
            raise ApiError(400, "INVALID_JSON", "Проверьте формат тела запроса.") from None

    def do_OPTIONS(self):
        self.respond(204)

    def do_GET(self):
        self.handle_api("GET")

    def do_POST(self):
        self.handle_api("POST")

    def handle_api(self, method):
        try:
            path = urlsplit(self.path).path.rstrip("/")
            status, payload = self.dispatch(method, path)
        except ApiError as error:
            status, payload = error.status, error.payload
        except Exception:
            logging.exception("Request failed")
            status = 500
            payload = {"code": "INTERNAL_ERROR", "message": "Сервис недоступен. Попробуйте ещё раз."}
        self.respond(status, payload)

    def dispatch(self, method, path):
        if method == "GET" and path == PREFIX + "/products":
            with closing(connect(self.server.db_path)) as db:
                return 200, [product_from_row(row) for row in db.execute("SELECT id, data FROM products ORDER BY id")]
        if method == "POST" and path == PREFIX + "/products":
            with closing(connect(self.server.db_path)) as db, db:
                _, role = current_user(db, self.headers.get("Authorization"), required=True)
                if role != "admin":
                    raise ApiError(403, "FORBIDDEN", "Добавлять товары может только администратор.")
                return 201, create_product(db, self.json_body())
        if method == "GET" and path.startswith(PREFIX + "/products/"):
            value = path.removeprefix(PREFIX + "/products/")
            if not PRODUCT_ID.fullmatch(value) or int(value) > MAX_PRODUCT_ID:
                raise ApiError(400, "INVALID_PRODUCT_ID", "Идентификатор товара должен быть положительным целым числом.")
            with closing(connect(self.server.db_path)) as db:
                product = get_product(db, int(value))
            if product is None:
                raise ApiError(404, "PRODUCT_NOT_FOUND", "Товар не найден.")
            return 200, product

        if method == "POST" and path in (PREFIX + "/auth/register", PREFIX + "/auth/login"):
            data = self.json_body()
            register = path.endswith("/register")
            with closing(connect(self.server.db_path)) as db, db:
                return (201 if register else 200), authenticate(db, data, register)

        if path == PREFIX + "/orders":
            authorization = self.headers.get("Authorization")
            if method == "GET":
                with closing(connect(self.server.db_path)) as db:
                    user_id, _ = current_user(db, authorization, required=True)
                    rows = db.execute("SELECT history FROM orders WHERE user_id = ? ORDER BY id DESC", (user_id,))
                    return 200, [json.loads(row[0]) for row in rows]
            if method == "POST":
                data = self.json_body()
                with closing(connect(self.server.db_path)) as db, db:
                    user = current_user(db, authorization)
                    return 201, create_order(db, user[0] if user else None, data)

        raise ApiError(404, "NOT_FOUND", "Маршрут не найден.")


def create_admin(db_path, email):
    password = getpass("Пароль администратора: ")
    if password != getpass("Повторите пароль: "):
        raise SystemExit("Пароли не совпадают.")
    try:
        email, password = credentials({"email": email, "password": password})
    except ApiError as error:
        raise SystemExit(str(error)) from None

    salt = secrets.token_bytes(16)
    digest = password_hash(password, salt)
    with closing(connect(db_path)) as db, db:
        db.execute(
            "INSERT INTO users (email, salt, digest, role) VALUES (?, ?, ?, 'admin') "
            "ON CONFLICT(email) DO UPDATE SET salt = excluded.salt, digest = excluded.digest, role = 'admin'",
            (email, salt, digest),
        )
        db.execute("DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = ?)", (email,))
    print(f"Администратор готов: {email}")


def main():
    parser = argparse.ArgumentParser(description="ShopProject API")
    commands = parser.add_subparsers(dest="command")
    admin = commands.add_parser("create-admin", help="Создать аккаунт администратора или обновить существующий")
    admin.add_argument("email")
    args = parser.parse_args()

    data_home = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share")
    db_path = Path(os.environ.get("SHOP_DB_PATH") or data_home / "shopproject/shop.sqlite3").expanduser()
    initialize_db(db_path)
    if args.command == "create-admin":
        create_admin(db_path, args.email)
        return

    port = int(os.environ.get("SHOP_PORT", "8081"))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), ShopHandler)
    except OSError as error:
        if error.errno != errno.EADDRINUSE:
            raise
        parser.exit(1, f"Порт {port} уже занят. Проверьте, запущен ли ShopProject, "
                    "или укажите свободный порт через SHOP_PORT.\n")

    with server:
        server.db_path = db_path
        print(f"ShopProject API: http://127.0.0.1:{server.server_port}{PREFIX}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
