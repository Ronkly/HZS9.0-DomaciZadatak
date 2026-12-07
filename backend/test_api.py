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

        database.DATABASE_PATH = self.db_path
        database.db.init(
            self.db_path,
            pragmas={"foreign_keys": 1, "journal_mode": "wal"}
        )
        database.initialize_database()
        main.app.static_folder = self.static_dir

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

    def test_password_change_validates_current_password_and_updates_login(self):
        registration = self.client.post(
            "/api/user/register",
            json={
                "first_name": "Password",
                "last_name": "Test",
                "email": "password@example.com",
                "password": "password123"
            }
        )
        self.assertEqual(registration.status_code, 200)
        token = self.login("password@example.com", "password123")
        headers = {"Authorization": f"Bearer {token}"}

        unauthorized = self.client.put(
            "/api/user/passedit",
            json={"old_password": "password123", "new_password": "newpassword123"}
        )
        self.assertEqual(unauthorized.status_code, 401)

        wrong_password = self.client.put(
            "/api/user/passedit",
            headers=headers,
            json={"old_password": "wrongpassword", "new_password": "newpassword123"}
        )
        self.assertEqual(wrong_password.status_code, 400)

        short_password = self.client.put(
            "/api/user/passedit",
            headers=headers,
            json={"old_password": "password123", "new_password": "short"}
        )
        self.assertEqual(short_password.status_code, 400)

        changed = self.client.put(
            "/api/user/passedit",
            headers=headers,
            json={"old_password": "password123", "new_password": "newpassword123"}
        )
        self.assertEqual(changed.status_code, 200)
        self.assertTrue(changed.get_json()["success"])

        old_login = self.client.post(
            "/api/user/login",
            json={"email": "password@example.com", "password": "password123"}
        )
        self.assertEqual(old_login.status_code, 401)
        self.login("password@example.com", "newpassword123")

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

        # JSON body GET (backend contract)
        read_json = self.client.get("/api/item/read", json={"item_id": item_id})
        self.assertEqual(read_json.status_code, 200)
        self.assertEqual(read_json.get_json(), {
            "name": "Maraton Majica",
            "price": 19.99,
            "photo_path": photo_path
        })

        # Invalid/missing JSON body returns 400 instead of 500
        self.assertEqual(self.client.get("/api/item/read", json={"item_id": "abc"}).status_code, 400)
        self.assertEqual(self.client.get("/api/item/read", json={"item_id": 0}).status_code, 400)
        self.assertEqual(self.client.get("/api/item/read").status_code, 400)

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
            main.config,
            "FRONTEND_URL",
            "https://shop.example/checkout",
            create=True
        ):
            invalid_frontend_url = self.client.post(
                "/api/payment/create-checkout-session",
                headers=user_headers
            )
            self.assertEqual(invalid_frontend_url.status_code, 503)

        with patch.object(
            main.stripe_service.config,
            "STRIPE_SECRET_KEY",
            "sk_test_placeholder",
            create=True
        ), patch.object(
            main.config,
            "FRONTEND_URL",
            "http://localhost:5173",
            create=True
        ), patch("stripe_service.stripe.checkout.Session.create") as create_session:
            create_session.return_value = SimpleNamespace(url="https://checkout.stripe.com/c/pay/test")
            checkout = self.client.post(
                "/api/payment/create-checkout-session",
                headers=user_headers
            )
            self.assertEqual(checkout.status_code, 200)
            self.assertEqual(
                checkout.get_json(),
                {"success": True, "checkout_url": "https://checkout.stripe.com/c/pay/test"}
            )
            self.assertEqual(
                create_session.call_args.kwargs["success_url"],
                "http://localhost:5173/?payment=success&session_id={CHECKOUT_SESSION_ID}"
            )
            self.assertEqual(
                create_session.call_args.kwargs["cancel_url"],
                "http://localhost:5173/?payment=cancelled"
            )

        checkout_session = SimpleNamespace(
            mode="payment",
            payment_status="unpaid",
            client_reference_id=create_session.call_args.kwargs["client_reference_id"],
            metadata=create_session.call_args.kwargs["metadata"]
        )
        with patch.object(
            main.stripe_service.config,
            "STRIPE_SECRET_KEY",
            "sk_test_placeholder",
            create=True
        ), patch(
            "stripe_service.stripe.checkout.Session.retrieve",
            return_value=checkout_session
        ):
            checkout_session.client_reference_id = "another-user"
            checkout_session.metadata = {"user_id": "another-user"}
            not_owned = self.client.post(
                "/api/payment/verify-checkout-session",
                headers=user_headers,
                json={"session_id": "cs_test_checkout"}
            )
            self.assertEqual(not_owned.status_code, 403)

            checkout_session.client_reference_id = create_session.call_args.kwargs[
                "client_reference_id"
            ]
            checkout_session.metadata = main.stripe_service.stripe.StripeObject.construct_from(
                create_session.call_args.kwargs["metadata"],
                None
            )
            pending = self.client.post(
                "/api/payment/verify-checkout-session",
                headers=user_headers,
                json={"session_id": "cs_test_checkout"}
            )
            self.assertEqual(pending.status_code, 200)
            self.assertFalse(pending.get_json()["basket_cleared"])

            pending_basket = self.client.get(
                "/api/basket/read",
                headers=user_headers
            ).get_json()
            self.assertEqual(pending_basket["item_count"], 2)

            checkout_session.payment_status = "paid"
            paid = self.client.post(
                "/api/payment/verify-checkout-session",
                headers=user_headers,
                json={"session_id": "cs_test_checkout"}
            )
            self.assertEqual(paid.status_code, 200)
            self.assertTrue(paid.get_json()["basket_cleared"])

            cleared_basket = self.client.get(
                "/api/basket/read",
                headers=user_headers
            ).get_json()
            self.assertEqual(cleared_basket["item_count"], 0)

            repeated_verification = self.client.post(
                "/api/payment/verify-checkout-session",
                headers=user_headers,
                json={"session_id": "cs_test_checkout"}
            )
            self.assertTrue(repeated_verification.get_json()["basket_cleared"])

            self.client.post(
                "/api/basket/add",
                headers=user_headers,
                json={"item_id": item_id}
            )
            after_new_item = self.client.post(
                "/api/payment/verify-checkout-session",
                headers=user_headers,
                json={"session_id": "cs_test_checkout"}
            )
            self.assertFalse(after_new_item.get_json()["basket_cleared"])

        empty_basket = self.client.get("/api/basket/read", headers=user_headers).get_json()
        self.assertEqual(empty_basket["item_count"], 1)
        self.assertEqual(empty_basket["total_price"], 19.99)


if __name__ == "__main__":
    unittest.main()
