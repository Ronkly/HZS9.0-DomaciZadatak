import io
import os
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

os.environ.setdefault("JWT_SECRET", "test-jwt-secret")

import database
import main


class BackendApiTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = os.path.join(self.temp_dir.name, "test.db")
        self.static_dir = os.path.join(self.temp_dir.name, "static")

        self.orig_db = database.db
        self.orig_db_path = database.DATABASE_PATH
        self.orig_static_folder = main.app.static_folder
        self.orig_db_initialized = main._db_initialized

        database.DATABASE_PATH = self.db_path
        database.db.init(
            self.db_path,
            pragmas={"foreign_keys": 1, "journal_mode": "wal"}
        )
        main.app.static_folder = self.static_dir
        main._db_initialized = False

        self.client = main.app.test_client()

    def tearDown(self):
        if not database.db.is_closed():
            database.db.close()
        database.DATABASE_PATH = self.orig_db_path
        database.db.init(
            self.orig_db_path,
            pragmas={"foreign_keys": 1, "journal_mode": "wal"}
        )
        main.app.static_folder = self.orig_static_folder
        main._db_initialized = self.orig_db_initialized
        self.temp_dir.cleanup()

    def login(self, email, password):
        res = self.client.post(
            "/api/user/login",
            json={"email": email, "password": password}
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["success"])
        return data["jwt_token"]

    def test_user_lifecycle_and_admin_flag(self):
        reg = self.client.post(
            "/api/user/register",
            json={
                "first_name": "Ana",
                "last_name": "Test",
                "email": "ana@example.com",
                "password": "password123"
            }
        )
        self.assertEqual(reg.status_code, 200)
        self.assertTrue(reg.get_json()["success"])

        token = self.login("ana@example.com", "password123")
        headers = {"Authorization": f"Bearer {token}"}

        me = self.client.get("/api/user/me", headers=headers)
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.get_json(), {
            "first_name": "Ana",
            "last_name": "Test",
            "email": "ana@example.com",
            "admin": False
        })

        # Edit profile keeping password empty
        edit = self.client.put(
            "/api/user/edit",
            headers=headers,
            json={
                "first_name": "Ana",
                "last_name": "Updated",
                "email": "ana@example.com",
                "password": ""
            }
        )
        self.assertEqual(edit.status_code, 200)
        self.assertTrue(edit.get_json()["success"])

        # Login with original password still works
        token2 = self.login("ana@example.com", "password123")
        me2 = self.client.get(
            "/api/user/me",
            headers={"Authorization": f"Bearer {token2}"}
        )
        self.assertEqual(me2.get_json()["last_name"], "Updated")

        delete = self.client.delete("/api/user/delete", headers=headers)
        self.assertEqual(delete.status_code, 200)
        self.assertTrue(delete.get_json()["success"])

    def test_item_read_supports_query_params_and_upload_flow(self):
        admin_token = self.login("admin@email.com", "admin")
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        me = self.client.get("/api/user/me", headers=admin_headers)
        self.assertEqual(me.status_code, 200)
        self.assertTrue(me.get_json()["admin"])

        upload = self.client.post(
            "/api/admin/upload",
            headers=admin_headers,
            data={"file": (io.BytesIO(b"fake-jpg-bytes"), "shirt.jpg")},
            content_type="multipart/form-data"
        )
        self.assertEqual(upload.status_code, 200)
        upload_data = upload.get_json()
        self.assertTrue(upload_data["success"])
        self.assertTrue(upload_data["filename"].endswith(".jpg"))
        photo_path = f"/api/static/uploads/{upload_data['filename']}"

        img_res = self.client.get(photo_path)
        self.assertEqual(img_res.status_code, 200)
        self.assertEqual(img_res.data, b"fake-jpg-bytes")
        img_res.close()

        create = self.client.post(
            "/api/admin/item/create",
            headers=admin_headers,
            json={
                "name": "Maraton Majica",
                "price": 19.99,
                "photo_path": photo_path
            }
        )
        self.assertEqual(create.status_code, 201)

        items = self.client.get("/api/item/list").get_json()["items"]
        self.assertEqual(len(items), 1)
        item_id = items[0]["item_id"]

        # Query-param GET (how axios itemApi.read sends it)
        read_query = self.client.get(f"/api/item/read?item_id={item_id}")
        self.assertEqual(read_query.status_code, 200)
        self.assertEqual(read_query.get_json(), {
            "name": "Maraton Majica",
            "price": 19.99,
            "photo_path": photo_path
        })

        # Invalid query-param values return 400 instead of 500
        self.assertEqual(self.client.get("/api/item/read?item_id=abc").status_code, 400)
        self.assertEqual(self.client.get("/api/item/read?item_id=0").status_code, 400)
        self.assertEqual(self.client.get("/api/item/read").status_code, 400)

        # Backwards-compatible JSON body GET
        read_json = self.client.get("/api/item/read", json={"item_id": item_id})
        self.assertEqual(read_json.status_code, 200)

    def test_basket_and_checkout_flow(self):
        self.client.post(
            "/api/user/register",
            json={
                "first_name": "Buyer",
                "last_name": "One",
                "email": "buyer@example.com",
                "password": "password123"
            }
        )
        user_token = self.login("buyer@example.com", "password123")
        user_headers = {"Authorization": f"Bearer {user_token}"}

        admin_token = self.login("admin@email.com", "admin")
        self.client.post(
            "/api/admin/item/create",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": "Cap", "price": 19.99, "photo_path": "/api/static/uploads/cap.png"}
        )
        item_id = self.client.get("/api/item/list").get_json()["items"][0]["item_id"]

        self.assertEqual(
            self.client.post("/api/basket/add", headers=user_headers, json={"item_id": item_id}).status_code,
            201
        )
        self.assertEqual(
            self.client.post("/api/basket/add", headers=user_headers, json={"item_id": item_id}).status_code,
            201
        )

        basket = self.client.get("/api/basket/read", headers=user_headers).get_json()
        self.assertEqual(basket["item_count"], 2)
        self.assertEqual(basket["total_price"], 39.98)

        with patch.object(
            main.stripe_service.config,
            "STRIPE_SECRET_KEY",
            "sk_test_placeholder",
            create=True
        ), patch("stripe_service.stripe.checkout.Session.create") as create_session:
            create_session.return_value = SimpleNamespace(url="https://checkout.stripe.com/c/pay/test")
            checkout = self.client.post(
                "/api/payment/create-checkout-session",
                headers={**user_headers, "Origin": "http://localhost:5173"},
                json={
                    "success_url": "http://localhost:5173/?payment=success",
                    "cancel_url": "http://localhost:5173/?payment=cancelled"
                }
            )
            self.assertEqual(checkout.status_code, 200)
            self.assertEqual(
                checkout.get_json(),
                {"success": True, "checkout_url": "https://checkout.stripe.com/c/pay/test"}
            )

        self.assertEqual(
            self.client.delete("/api/basket/remove", headers=user_headers, json={"item_id": item_id}).status_code,
            200
        )
        self.assertEqual(
            self.client.delete("/api/basket/remove", headers=user_headers, json={"item_id": item_id}).status_code,
            200
        )
        empty_basket = self.client.get("/api/basket/read", headers=user_headers).get_json()
        self.assertEqual(empty_basket["item_count"], 0)
        self.assertEqual(empty_basket["total_price"], 0)


if __name__ == "__main__":
    unittest.main()
