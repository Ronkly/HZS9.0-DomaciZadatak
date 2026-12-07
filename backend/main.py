
import math
import os
import sys
import re
import uuid
import jwt

from datetime import datetime, timedelta, timezone
from functools import wraps
from urllib.parse import urlsplit
import requests

from flask import Flask, request, jsonify, g, send_from_directory
from werkzeug.exceptions import RequestEntityTooLarge
from werkzeug.utils import secure_filename

import database
import stripe_service

try:
    import config
except ImportError:
    print("---------- You should create config.py file according to config.py.example ----------")
    sys.exit(1)


app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 90 * 1024 * 1024
JWT_SECRET = (
    config.JWT_SECRET
    or os.environ.get("JWT_SECRET", "")
)
if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET variable is required")

JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24
ALLOWED_IMAGE_EXTENSIONS = {".gif", ".jpeg", ".jpg", ".png", ".webp"}


@app.errorhandler(RequestEntityTooLarge)
def handle_upload_too_large(error):
    return json_error("Uploaded file exceeds the 90 MB limit", 413)

@app.before_request
def before_request():
    database.connect_database()


@app.teardown_request
def teardown_request(exception=None):
    database.close_database()



def json_error(message, status=400):
    return jsonify({
        "success": False,
        "error": message
    }), status


def get_json():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None

    return data

def send_telegram_order_data(basket_entries, user):
    requests.get(f"https://api.telegram.org/bot{config.TELEGRAM_BOT_TOKEN}/sendMessage", json={
        "chat_id": config.TELEGRAM_USER_ID,
        "text": f"New order from {user.first_name} {user.last_name} ({user.email}):\n" +
                "\n".join([f"- {entry.item.name}: ${entry.item.price:.2f}" for entry in basket_entries]) +
                f"\nTotal: ${database.calculate_basket_total(basket_entries):.2f}"
    })

def send_telegram_user_address(address, user):
    requests.get(f"https://api.telegram.org/bot{config.TELEGRAM_BOT_TOKEN}/sendMessage", json={
        "chat_id": config.TELEGRAM_USER_ID,
        "text": f"User address for {user.first_name} {user.last_name} ({user.email}):\n{address}"
    })

def get_checkout_return_urls():
    frontend_url = (
        getattr(config, "FRONTEND_URL", "")
        or os.environ.get("FRONTEND_URL", "")
    )
    if not isinstance(frontend_url, str) or not frontend_url.strip():
        raise ValueError("FRONTEND_URL must be configured")

    try:
        frontend_origin = urlsplit(frontend_url.strip())
        port = frontend_origin.port
    except ValueError as error:
        raise ValueError(
            "FRONTEND_URL must be an absolute HTTP(S) origin"
        ) from error

    if (
        frontend_origin.scheme not in ("http", "https")
        or not frontend_origin.netloc
        or not frontend_origin.hostname
        or frontend_origin.path not in ("", "/")
        or frontend_origin.query
        or frontend_origin.fragment
        or frontend_origin.username is not None
        or frontend_origin.password is not None
        or (port is not None and not 0 < port < 65536)
    ):
        raise ValueError("FRONTEND_URL must be an absolute HTTP(S) origin")

    origin = f"{frontend_origin.scheme}://{frontend_origin.netloc}"
    return (
        f"{origin}/?payment=success&session_id={{CHECKOUT_SESSION_ID}}",
        f"{origin}/?payment=cancelled"
    )


def valid_email(email):
    if not isinstance(email, str):
        return False

    return bool(
        re.fullmatch(
            r"[^@\s]+@[^@\s]+\.[^@\s]+",
            email
        )
    )


def generate_token(user):
    now = datetime.now(timezone.utc)
    payload = {
        "user_id": user.id,
        "iat": now,
        "exp": now + timedelta(
            hours=JWT_EXPIRATION_HOURS
        )
    }

    return jwt.encode(
        payload,
        JWT_SECRET,
        algorithm=JWT_ALGORITHM
    )

def require_auth(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get(
            "Authorization",
            ""
        )

        if not auth_header.startswith("Bearer "):
            return json_error(
                "Missing bearer token",
                401
            )

        token = auth_header[7:].strip()
        if not token:
            return json_error(
                "Missing bearer token",
                401
            )

        try:
            payload = jwt.decode(
                token,
                JWT_SECRET,
                algorithms=[JWT_ALGORITHM]
            )
        except jwt.ExpiredSignatureError:
            return json_error(
                "Token expired",
                401
            )

        except jwt.InvalidTokenError:
            return json_error(
                "Invalid token",
                401
            )

        user_id = payload.get("user_id")

        if type(user_id) is not int:
            return json_error(
                "Invalid token",
                401
            )

        user = database.get_user_by_id(user_id)

        if user is None:
            return json_error(
                "User not found",
                401
            )

        g.current_user = user

        return func(*args, **kwargs)

    return wrapper

def require_admin(func):
    @wraps(func)
    @require_auth
    def wrapper(*args, **kwargs):

        if not g.current_user.admin:
            return json_error(
                "Administrator privileges required",
                403
            )

        return func(*args, **kwargs)

    return wrapper

@app.route("/api/user/register",methods=["POST"])
def register():
    data = get_json()

    if data is None:
        return json_error("Expected JSON object")

    required = [
        "first_name",
        "last_name",
        "email",
        "password"
    ]

    if not all(key in data for key in required):
        return json_error("Missing required fields")

    first_name = data["first_name"]
    last_name = data["last_name"]
    email = data["email"]
    password = data["password"]

    if not all(
        isinstance(value, str)
        for value in [
            first_name,
            last_name,
            email,
            password
        ]
    ):
        return json_error("All fields must be strings")

    first_name = first_name.strip()
    last_name = last_name.strip()

    if not first_name or not last_name:
        return json_error("Names cannot be empty")

    if not valid_email(email):
        return json_error("Invalid email address")

    if len(password) < 8:
        return json_error(
            "Password must have at least 8 characters"
        )

    user = database.create_user(
        first_name,
        last_name,
        email,
        password
    )

    if user is None:
        return json_error(
            "Email already registered",
            409
        )

    return jsonify({
        "success": True
    }), 200

@app.route("/api/user/login",methods=["POST"])
def login():
    data = get_json()

    if data is None:
        return json_error("Expected JSON object")

    email = data.get("email")
    password = data.get("password")
    if not isinstance(email, str):
        return json_error("Email and password are required")

    if not isinstance(password, str):
        return json_error("Email and password are required")
    user = database.get_user_by_email(email)

    if not database.verify_user_password(user, password):
        return json_error(
            "Invalid email or password",
            401
        )

    token = generate_token(user)

    return jsonify({"success": True,"jwt_token": token})

@app.route("/api/user/me",methods=["GET"])
@require_auth
def get_me():

    user = g.current_user

    return jsonify({
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "admin": bool(user.admin)
    })

@app.route("/api/user/edit",methods=["PUT"])
@require_auth
def edit_user():

    data = get_json()
    if data is None:
        return json_error("Expected JSON object")

    required = [
        "first_name",
        "last_name",
        "email",
    ]
    if not all(key in data for key in required):
        return json_error("Missing required fields")

    first_name = data["first_name"]
    last_name = data["last_name"]
    email = data["email"]
    if not all(
        isinstance(value, str)
        for value in [first_name,last_name,email]):
        return json_error("All fields must be strings")

    first_name = first_name.strip()
    last_name = last_name.strip()

    if not first_name or not last_name:
        return json_error("Names cannot be empty")

    if not valid_email(email):
        return json_error("Invalid email address")


    success = database.update_user(
        user_id=g.current_user.id,
        first_name=first_name,
        last_name=last_name,
        email=email,
    )

    if not success:
        return json_error("Could not update user",409 )

    return jsonify({"success": True})

@app.route("/api/user/passedit",methods=["PUT"])
@require_auth
def edit_user_password():

    data = get_json()
    if data is None:
        return json_error("Expected JSON object")

    required = [
        "old_password",
        "new_password"
    ]
    if not all(key in data for key in required):
        return json_error("Missing required fields")

    old_password = data["old_password"]
    new_password = data["new_password"]
    if not all(
        isinstance(value, str)
        for value in [old_password, new_password]):
        return json_error("Password fields must be strings")

    if len(new_password) < 8:
        return json_error("New password must have at least 8 characters")

    if not database.verify_user_password(g.current_user, old_password):
        return json_error("Current password is incorrect")

    success = database.update_user(
        first_name=g.current_user.first_name,
        last_name=g.current_user.last_name,
        email=g.current_user.email,
        password=new_password,
        user_id=g.current_user.id
    )

    if not success:
        return json_error("Could not update user", 409)

    return jsonify({"success": True})

@app.route(
    "/api/user/delete",
    methods=["DELETE"]
)
@require_auth
def delete_user():
    success = database.delete_user(g.current_user.id)

    if not success:
        return json_error(
            "Could not delete user",
            404
        )

    return jsonify({"success": True})

@app.route(
    "/api/payment/create-checkout-session",
    methods=["POST"]
)
@require_auth
def create_checkout_session():
    try:
        success_url, cancel_url = get_checkout_return_urls()
    except ValueError as error:
        app.logger.error("Invalid checkout return URL configuration: %s", error)
        return json_error("Payment return URLs are not configured", 503)

    basket_entries = database.get_user_basket(g.current_user.id)

    if not basket_entries:
        return json_error("Basket is empty")

    try:
        session = stripe_service.create_checkout_session(
            basket_entries=basket_entries,
            user_id=g.current_user.id,
            customer_email=g.current_user.email,
            success_url=success_url,
            cancel_url=cancel_url
        )
    except ValueError as error:
        return json_error(str(error))
    except stripe_service.StripeConfigurationError:
        app.logger.exception("Stripe is not configured")
        return json_error("Payment service is not configured", 503)
    except stripe_service.StripeCheckoutError:
        app.logger.exception("Could not create Stripe checkout session")
        return json_error("Could not start checkout", 502)

    return jsonify({
        "success": True,
        "checkout_url": session.url
    }), 200


@app.route(
    "/api/payment/verify-checkout-session",
    methods=["POST"]
)
@require_auth
def verify_checkout_session():
    data = get_json()
    if data is None:
        return json_error("Expected JSON object")

    session_id = data.get("session_id")
    if not isinstance(session_id, str) or not session_id.strip():
        return json_error("Invalid checkout session ID")

    try:
        session = stripe_service.retrieve_checkout_session(session_id)
    except stripe_service.StripeConfigurationError:
        app.logger.exception("Stripe is not configured")
        return json_error("Payment service is not configured", 503)
    except stripe_service.StripeCheckoutError:
        app.logger.exception("Could not verify Stripe checkout session")
        return json_error("Could not verify checkout session", 502)

    user_id = str(g.current_user.id)
    metadata = getattr(session, "metadata", {}) or {}
    metadata_to_dict = getattr(metadata, "to_dict", None)
    if callable(metadata_to_dict):
        metadata = metadata_to_dict()
    if not isinstance(metadata, dict):
        return json_error("Invalid checkout session metadata", 502)

    if (
        getattr(session, "mode", None) != "payment"
        or getattr(session, "client_reference_id", None) != user_id
        or metadata.get("user_id") != user_id
    ):
        return json_error("Checkout session does not belong to this user", 403)

    payment_status = getattr(session, "payment_status", None)
    if payment_status != "paid":
        return jsonify({
            "success": True,
            "payment_status": payment_status,
            "basket_cleared": False,
        })

    basket_entries = database.get_user_basket(g.current_user.id)
    send_telegram_order_data(basket_entries, g.current_user)
    if "user_address" in data:
        send_telegram_user_address(data["user_address"], g.current_user)

    basket_signature = metadata.get("basket_signature")
    basket_cleared = not basket_entries
    if (
        basket_entries
        and basket_signature
        and basket_signature == stripe_service.get_basket_signature(basket_entries)
    ):
        database.clear_basket_entries(
            g.current_user.id,
            [entry.id for entry in basket_entries]
        )
        basket_cleared = True

    return jsonify({
        "success": True,
        "payment_status": payment_status,
        "basket_cleared": basket_cleared,
    })


@app.route("/api/item/list", methods=["GET"])
def list_items():
    return jsonify({
        "items": [
            {
                "item_id": item.item_id,
                "name": item.name,
                "price": item.price,
                "photo_path": item.photo_path
            }
            for item in database.get_all_items()
        ]
    })



@app.route("/api/basket/read", methods=["GET"])
@require_auth
def read_basket():
    basket_entries = database.get_user_basket(g.current_user.id)
    return jsonify({
        "items": [
            {
                "item_id": entry.item.item_id,
                "name": entry.item.name,
                "price": entry.item.price,
                "photo_path": entry.item.photo_path
            }
            for entry in basket_entries
        ],
        "item_count": database.count_basket_items(basket_entries),
        "total_price": database.calculate_basket_total(basket_entries)
    })


@app.route("/api/basket/add", methods=["POST"])
@require_auth
def add_basket_item():
    data = get_json()
    if data is None:
        return json_error("Expected JSON object")

    item_id = data.get("item_id")
    if type(item_id) is not int or item_id <= 0:
        return json_error("Invalid item ID")

    if database.get_item_by_id(item_id) is None:
        return json_error("Item not found", 404)

    entry = database.add_to_basket(item_id, g.current_user.id)
    if entry is None:
        return json_error("Could not add item to basket", 500)

    return jsonify({"success": True}), 201


@app.route("/api/basket/remove", methods=["DELETE"])
@require_auth
def remove_basket_item():
    data = get_json()
    if data is None:
        return json_error("Expected JSON object")

    item_id = data.get("item_id")
    if type(item_id) is not int or item_id <= 0:
        return json_error("Invalid item ID")

    if not database.remove_from_basket(g.current_user.id, item_id):
        return json_error("Basket item not found", 404)

    return jsonify({"success": True})




@app.route("/api/admin/item/create",methods=["POST"])
@require_admin
def create_item():

    data = get_json()

    if data is None:
        return json_error("Expected JSON object")

    required = [
        "name",
        "price",
        "photo_path"
    ]

    if not all(key in data for key in required):
        return json_error("Missing required fields")

    name = data["name"]
    price = data["price"]
    photo_path = data["photo_path"]

    if not isinstance(name, str):
        return json_error("Name must be a string")

    if not isinstance(photo_path, str):
        return json_error("Photo path must be a string")

    if not name.strip() or not photo_path.strip():
        return json_error("Fields cannot be empty")

    # Reject booleans and non-finite numbers as prices, despite bool being an int subclass.
    if type(price) not in (int, float) or not math.isfinite(price):
        return json_error("Price must be a number")

    if price < 0:
        return json_error("Price cannot be negative")

    item = database.create_item(
        name.strip(),
        price,
        photo_path.strip()
    )

    if item is None:
        return json_error(
            "Could not create item",
            500
        )

    return jsonify({
        "success": True, "item_id": item.item_id
    }), 201


@app.route("/api/admin/item/update",methods=["PUT"])
@require_admin
def update_item():

    data = get_json()

    if data is None:
        return json_error("Expected JSON object")

    required = [
        "item_id",
        "name",
        "price",
        "photo_path"
    ]

    if not all(key in data for key in required):
        return json_error("Missing required fields")

    item_id = data["item_id"]
    name = data["name"]
    price = data["price"]
    photo_path = data["photo_path"]

    if type(item_id) is not int or item_id <= 0:
        return json_error("Invalid item ID")

    if not isinstance(name, str):
        return json_error("Name must be a string")

    if not isinstance(photo_path, str):
        return json_error("Photo path must be a string")

    if not name.strip() or not photo_path.strip():
        return json_error("Fields cannot be empty")

    if type(price) not in (int, float) or not math.isfinite(price):
        return json_error("Price must be a number")

    if price < 0:
        return json_error("Price cannot be negative")

    success = database.update_item(
        item_id,
        name.strip(),
        price,
        photo_path.strip()
    )

    if not success:
        return json_error(
            "Item not found or could not be updated",
            404
        )

    return jsonify({
        "success": True
    })


@app.route("/api/admin/item/delete",methods=["DELETE"])
@require_admin
def delete_item():
    data = get_json()

    if data is None:
        return json_error("Expected JSON object")

    item_id = data.get("item_id")

    if type(item_id) is not int or item_id <= 0:
        return json_error("Invalid item ID")

    success = database.delete_item(item_id)

    if not success:
        return json_error(
            "Item not found or could not be deleted",
            404
        )

    return jsonify({
        "success": True
    })


@app.route("/api/admin/upload", methods=["POST"])
@require_admin
def upload_item_photo():
    uploaded_file = request.files.get("file")
    if uploaded_file is None or not uploaded_file.filename:
        return json_error("An image file is required")

    filename = secure_filename(uploaded_file.filename)
    extension = os.path.splitext(filename)[1].lower()
    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        return json_error("Unsupported image file type")

    stored_filename = f"{uuid.uuid4().hex}{extension}"
    upload_folder = os.path.join(app.static_folder, "uploads")
    try:
        os.makedirs(upload_folder, exist_ok=True)
        uploaded_file.save(os.path.join(upload_folder, stored_filename))
    except OSError:
        app.logger.exception("Could not save uploaded item photo")
        return json_error("Could not save uploaded file", 500)

    return jsonify({
        "success": True,
        "filename": f"{stored_filename}"
    }), 200


@app.route("/api/static/uploads/<path:filename>", methods=["GET"])
def get_uploaded_file(filename):
    upload_folder = os.path.join(app.static_folder, "uploads")
    return send_from_directory(upload_folder, filename)

@app.route("/api/item/read", methods=["GET"])
def read_item():
    data = get_json()
    if data is None:
        return json_error("Expected JSON object")

    item_id = data.get("item_id")
    if type(item_id) is not int or item_id <= 0:
        return json_error("Invalid item ID")

    item = database.get_item_by_id(item_id)

    if item is None:
        return json_error(
            "Item not found",
            404
        )

    return jsonify({
        "name": item.name,
        "price": item.price,
        "photo_path": item.photo_path
    })

if __name__ == "__main__":
    database.initialize_database()

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
