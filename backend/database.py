
import os
import hashlib
import hmac
from datetime import datetime
from types import SimpleNamespace

from peewee import (
    Model,
    SqliteDatabase,
    AutoField,
    CharField,
    FloatField,
    ForeignKeyField,
    DateTimeField,
    IntegrityError,
    BooleanField
)


try:
    import config
except ImportError:
    config = SimpleNamespace(
        DATABASE_PATH=os.path.join(os.path.dirname(os.path.abspath(__file__)), "database.db"),
        JWT_SECRET=os.environ.get("JWT_SECRET") or "dev-jwt-secret",
        STRIPE_SECRET_KEY=""
    )

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_PATH = config.DATABASE_PATH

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

    admin = BooleanField(default=False)


class Item(BaseModel):
    item_id = AutoField()

    name = CharField(max_length=150)
    price = FloatField()
    photo_path = CharField(max_length=500)


class Basket(BaseModel):
    id = AutoField()

    item = ForeignKeyField(
        Item,
        backref="basket_entries",
        on_delete="CASCADE"
    )

    user = ForeignKeyField(
        User,
        backref="basket_entries",
        on_delete="CASCADE"
    )


class Order(BaseModel):
    order_id = AutoField()
    user = ForeignKeyField(
        User,
        backref="orders",
        on_delete="CASCADE"
    )

    date = DateTimeField(default=datetime.now)



def initialize_database():
    try:
        db.connect(reuse_if_open=True)

        db.create_tables(
            [User, Item, Basket, Order],
            safe=True
        )

        for index in db.execute_sql(
            'PRAGMA index_list("basket")'
        ).fetchall():
            if index[2]:
                index_name = index[1].replace('"', '""')
                db.execute_sql(
                    f'DROP INDEX IF EXISTS "{index_name}"'
                )

        # Create the initial administrator account.
        admin_user = get_user_by_email("admin@email.com")

        if admin_user is None:
            create_user(
                "admin",
                "admin",
                "admin@email.com",
                "admin",
                admin=True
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



def create_user(first_name, last_name, email, password, admin=False):

    password_hash = generate_password_hash(password)

    try:
        return User.create(
            first_name=first_name,
            last_name=last_name,
            email=email.lower().strip(),
            password_hash=password_hash,
            admin=admin
        )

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


def is_admin(user):
    if user is None:
        return False

    return user.admin


def update_user(user_id, first_name, last_name, email, password=None, admin=None):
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

    # Only change administrator status when explicitly provided.
    if admin is not None:
        user.admin = admin

    try:
        user.save()
        return True

    except IntegrityError:
        return False


def update_user_admin_status(user_id, admin):
    user = get_user_by_id(user_id)

    if user is None:
        return False

    user.admin = bool(admin)

    try:
        user.save()
        return True

    except IntegrityError:
        return False


def get_all_users():
    return list(
        User.select()
    )


def get_all_admins():
    return list(
        User.select().where(User.admin == True)
    )


def delete_user(user_id):
    user = get_user_by_id(user_id)

    if user is None:
        return False

    user.delete_instance()

    return True

def create_item(name, price, photo_path):
    try:
        return Item.create(
            name=name,
            price=price,
            photo_path=photo_path
        )

    except IntegrityError:
        return None


def get_item_by_id(item_id):
    return Item.get_or_none(
        Item.item_id == item_id
    )


def get_all_items():
    return list(
        Item.select()
    )


def update_item(item_id, name, price, photo_path):
    item = get_item_by_id(item_id)

    if item is None:
        return False

    item.name = name
    item.price = price
    item.photo_path = photo_path

    try:
        item.save()
        return True

    except IntegrityError:
        return False


def delete_item(item_id):
    item = get_item_by_id(item_id)

    if item is None:
        return False

    item.delete_instance()

    return True

def add_to_basket(item_id, user_id):
    item = get_item_by_id(item_id)
    user = get_user_by_id(user_id)

    if item is None or user is None:
        return None

    try:
        return Basket.create(
            item=item,
            user=user
        )

    except IntegrityError:
        return None


def get_user_basket(user_id):
    return list(
        Basket.select(
            Basket,
            Item
        )
        .join(Item)
        .where(Basket.user == user_id)
    )


def count_basket_items(basket_entries):
    return len(basket_entries)


def calculate_basket_total(basket_entries):
    return sum(entry.item.price for entry in basket_entries)


def get_basket_item(user_id, item_id):
    return Basket.get_or_none(
        (Basket.user == user_id) &
        (Basket.item == item_id)
    )


def remove_from_basket(user_id, item_id):
    basket_entry = get_basket_item(
        user_id,
        item_id
    )

    if basket_entry is None:
        return False

    basket_entry.delete_instance()

    return True


def clear_basket(user_id):
    return (
        Basket.delete()
        .where(Basket.user == user_id)
        .execute()
    )

def clear_basket_entries(user_id, basket_entry_ids):
    if not basket_entry_ids:
        return 0

    return (
        Basket.delete()
        .where(
            (Basket.user == user_id) &
            (Basket.id.in_(basket_entry_ids))
        )
        .execute()
    )

def create_order(user_id):
    user = get_user_by_id(user_id)

    if user is None:
        return None

    return Order.create(
        user=user
    )


def get_order_by_id(order_id):
    return Order.get_or_none(
        Order.order_id == order_id
    )


def get_user_orders(user_id):
    return list(
        Order.select()
        .where(Order.user == user_id)
        .order_by(Order.date.desc())
    )


def get_all_orders():
    return list(
        Order.select()
        .order_by(Order.date.desc())
    )


def update_order_date(order_id, new_date):
    order = get_order_by_id(order_id)

    if order is None:
        return False

    order.date = new_date
    order.save()

    return True


def delete_order(order_id):
    order = get_order_by_id(order_id)

    if order is None:
        return False

    order.delete_instance()

    return True


if __name__ == "__main__":
    initialize_database()