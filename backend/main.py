
import os
import re
import jwt

from datetime import datetime, timedelta, timezone
from functools import wraps

from flask import Flask, request, jsonify, g

import database
import config



app = Flask(__name__)
JWT_SECRET = config.JWT_SECRET
if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET variable is required")

JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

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
        "email": user.email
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
        for value in [first_name,last_name,email,password]):
        return json_error("All fields must be strings")

    first_name = first_name.strip()
    last_name = last_name.strip()

    if not first_name or not last_name:
        return json_error("Names cannot be empty")

    if not valid_email(email):
        return json_error("Invalid email address")

    if password and len(password) < 8:
        return json_error("Password must have at least 8 characters")

    success = database.update_user(
        user_id=g.current_user.id,
        first_name=first_name,
        last_name=last_name,
        email=email,
        password=password or None
    )

    if not success:
        return json_error("Could not update user",409 )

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



if __name__ == "__main__":

    database.initialize_database()

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
