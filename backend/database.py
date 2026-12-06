

import os
import hashlib
import hmac

from peewee import (
    Model,
    SqliteDatabase,
    AutoField,
    CharField,
    IntegrityError
)

DATABASE_PATH = "database.db"
db = SqliteDatabase(
    DATABASE_PATH,
    pragmas={
        "foreign_keys": 1,
        "journal_mode": "wal"
    }
)

HASH_ALGORITHM = "sha256"
HASH_ITERATIONS = 600_000


def generate_password_hash(password):
    salt = os.urandom(16)

    password_hash = hashlib.pbkdf2_hmac(
        HASH_ALGORITHM,
        password.encode("utf-8"),
        salt,
        HASH_ITERATIONS
    )

    return (
        f"pbkdf2${HASH_ITERATIONS}$"
        f"{salt.hex()}${password_hash.hex()}"
    )


def check_password_hash(stored_hash, password):
    try:
        algorithm, iterations, salt, expected_hash = (
            stored_hash.split("$")
        )

        if algorithm != "pbkdf2":
            return False

        iterations = int(iterations)

        if not 100_000 <= iterations <= 2_000_000:
            return False

        actual_hash = hashlib.pbkdf2_hmac(
            HASH_ALGORITHM,
            password.encode("utf-8"),
            bytes.fromhex(salt),
            iterations
        )

        return hmac.compare_digest(
            actual_hash.hex(),
            expected_hash
        )

    except (ValueError, TypeError, AttributeError):
        return False

class BaseModel(Model):
    class Meta:
        database = db

class User(BaseModel):
    id = AutoField()
    first_name = CharField(max_length=100)
    last_name = CharField(max_length=100)
    email = CharField(
        max_length=255,
        unique=True,
        index=True
    )
    password_hash = CharField(max_length=255)


def initialize_database():
    try:
        db.connect(reuse_if_open=True)
        db.create_tables(
            [User],
            safe=True
        )
    finally:
        if not db.is_closed():
            db.close()


def connect_database():
    if db.is_closed():
        db.connect()


def close_database():
    if not db.is_closed():
        db.close()


def create_user(first_name, last_name, email, password):
    password_hash = generate_password_hash(password)
    try:
        user = User.create(
            first_name=first_name,
            last_name=last_name,
            email=email.lower().strip(),
            password_hash=password_hash
        )

        return user

    except IntegrityError:
        return None



def get_user_by_email(email):
    return User.get_or_none(
        User.email == email.lower().strip()
    )


def get_user_by_id(user_id):
    return User.get_or_none(
        User.id == user_id
    )


def verify_user_password(user, password):
    if user is None:
        return False

    return check_password_hash(
        user.password_hash,
        password
    )

def update_user(
    user_id,
    first_name,
    last_name,
    email,
    password=None
):

    user = get_user_by_id(user_id)

    if user is None:
        return False

    email = email.lower().strip()

    existing_user = User.get_or_none(
        (User.email == email) &
        (User.id != user_id)
    )

    if existing_user is not None:
        return False

    user.first_name = first_name
    user.last_name = last_name
    user.email = email

    if password:
        user.password_hash = generate_password_hash(password)

    try:
        user.save()
        return True

    except IntegrityError:
        return False

def delete_user(user_id):

    user = get_user_by_id(user_id)

    if user is None:
        return False

    user.delete_instance()

    return True
